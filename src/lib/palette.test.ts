import { describe, expect, it } from 'vitest';
import { build, defaultParam, isCurrent, search, tabs, type Button } from './palette';

const tab = (name: string) => tabs.find((t) => t.name === name)!;
const section = (t: string, s: string) => tab(t).sections.find((x) => x.name === s)!;
const all = tabs.flatMap((t) => t.sections.flatMap((s) => s.buttons));
const byId = (id: string): Button => {
  const b = all.find((x) => x.id === id);
  if (!b) throw new Error(`no button ${id}`);
  return b;
};
const plainCodes = (t: string, s: string) =>
  section(t, s).buttons.map((b) => (b.kind === 'plain' ? b.code : `<${b.id}>`));
const ok = (b: Button, p = '') => {
  const r = build(b, p);
  if (!r.ok) throw new Error(r.error);
  return r.text;
};
const err = (b: Button, p = '') => {
  const r = build(b, p);
  return r.ok ? '' : r.error;
};

describe('palette structure', () => {
  it('has the Configurator tabs in order', () => {
    expect(tabs.map((t) => t.name)).toEqual(['ANSI', 'ISO/JIS', 'Quantum', 'Lighting', 'App, Media and Mouse']);
  });
  it('gives every button a unique id and a tooltip that starts with its code', () => {
    const ids = all.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const b of all) {
      if (b.kind === 'plain') expect(b.title.startsWith(`${b.code} — `), b.id).toBe(true);
      else expect(b.title, b.id).toContain(' — ');
    }
  });
  it('only uses identifier-like plain codes (or OSM(MOD_*) calls)', () => {
    for (const b of all) {
      if (b.kind === 'plain') expect(b.code, b.id).toMatch(/^([A-Z][A-Z0-9_]*|OSM\(MOD_[A-Z]+\))$/);
    }
  });
  it('does not repeat a code inside the same tab', () => {
    for (const t of tabs) {
      const codes = t.sections.flatMap((s) => s.buttons.filter((b) => b.kind === 'plain').map((b) => (b as { code: string }).code));
      expect(new Set(codes).size, t.name).toBe(codes.length);
    }
  });
});

describe('ANSI tab', () => {
  it('keeps the old Basic keys, split in sections', () => {
    const names = tab('ANSI').sections.map((s) => s.name);
    expect(names).toEqual(
      expect.arrayContaining(['Basic', 'Function', 'Navigation', 'Modifiers', 'Numpad', 'Shifted symbols']),
    );
    const basic = plainCodes('ANSI', 'Basic');
    for (const c of ['KC_A', 'KC_Z', 'KC_1', 'KC_0', 'KC_ESC', 'KC_ENT', 'KC_BSPC', 'KC_GRV', 'KC_SLSH']) {
      expect(basic).toContain(c);
    }
    expect(plainCodes('ANSI', 'Function')).toEqual(expect.arrayContaining(['KC_F1', 'KC_F12', 'KC_F24']));
    expect(plainCodes('ANSI', 'Modifiers')).toEqual([
      'KC_LCTL', 'KC_LSFT', 'KC_LALT', 'KC_LGUI', 'KC_RCTL', 'KC_RSFT', 'KC_RALT', 'KC_RGUI',
    ]);
  });
  it('does not carry KC_NO / KC_TRNS (they live in the Quantum top row)', () => {
    const codes = tab('ANSI').sections.flatMap((s) => s.buttons.map((b) => b.id));
    expect(codes).not.toContain('KC_NO');
    expect(codes).not.toContain('KC_TRNS');
  });
});

describe('ISO/JIS tab', () => {
  it('has the non-US keys, international and language keys', () => {
    const codes = tab('ISO/JIS').sections.flatMap((s) => s.buttons.map((b) => b.id));
    expect(codes).toEqual(
      expect.arrayContaining([
        'KC_NUHS', 'KC_NUBS',
        ...Array.from({ length: 9 }, (_, i) => `KC_INT${i + 1}`),
        ...Array.from({ length: 9 }, (_, i) => `KC_LNG${i + 1}`),
      ]),
    );
  });
});

describe('Quantum tab', () => {
  it('has the top row first, untitled', () => {
    const first = tab('Quantum').sections[0];
    expect(first.name).toBe('');
    expect(first.buttons.map((b) => (b.kind === 'plain' ? b.code : b.id))).toEqual([
      'KC_NO', 'KC_TRNS', 'QK_BOOT', 'QK_REBOOT', 'DB_TOGG', 'EE_CLR', 'ANY',
    ]);
    expect(first.buttons[0].label).toBe('N/A');
    expect(first.buttons[1].label).toBe('▽');
    expect(first.buttons[6].label).toBe('Any');
  });
  it('has layer functions and LT 0..15', () => {
    const s = section('Quantum', 'Layer and Layer Tap functions');
    expect(s.warning).toBeTruthy();
    expect(s.buttons.slice(0, 7).map((b) => b.id)).toEqual(['MO', 'TG', 'TO', 'TT', 'DF', 'PDF', 'OSL']);
    expect(s.buttons.slice(7).map((b) => b.label)).toEqual(Array.from({ length: 16 }, (_, i) => `LT ${i}`));
  });
  it('has the modifier combos and their Mod-Tap variants', () => {
    const s = section('Quantum', 'Mod key combinations and Mod-Tap keys');
    const ids = s.buttons.map((b) => b.id);
    const left = ['LCTL', 'LSFT', 'LALT', 'LGUI', 'LCS', 'LCA', 'LCG', 'LSA', 'LSG', 'LAG', 'LCSG', 'LCAG', 'LSAG'];
    const right = left.map((c) => c.replace(/^L/, 'R'));
    const wrappers = [...left, ...right, 'MEH', 'HYPR'];
    expect(ids.slice(0, wrappers.length)).toEqual(wrappers);
    expect(ids.slice(wrappers.length, wrappers.length * 2)).toEqual(wrappers.map((w) => `${w}_T`));
    expect(byId('LCTL').label).toBe('LCtl');
    expect(byId('LCTL_T').label).toBe('LCtl_T');
    expect(byId('LCS').label).toBe('LCS');
    expect(byId('MEH').label).toBe('Meh');
    expect(byId('HYPR_T').label).toBe('Hyper_T');
  });
  it('has One-Shot mods that are plain (not parameterised)', () => {
    const s = section('Quantum', 'One-Shot Mod keys');
    expect(s.warning).toBeTruthy();
    const codes = s.buttons.filter((b) => b.kind === 'plain').map((b) => (b as { code: string }).code);
    expect(codes).toEqual(
      expect.arrayContaining([
        'OSM(MOD_LCTL)', 'OSM(MOD_LSFT)', 'OSM(MOD_LALT)', 'OSM(MOD_LGUI)',
        'OSM(MOD_RCTL)', 'OSM(MOD_RSFT)', 'OSM(MOD_RALT)', 'OSM(MOD_RGUI)', 'OSM(MOD_MEH)', 'OSM(MOD_HYPR)',
      ]),
    );
    expect(s.buttons.every((b) => b.kind === 'plain')).toBe(true);
  });
  it('has the special action keys with the current QMK names', () => {
    expect(plainCodes('Quantum', 'Special action keys')).toEqual([
      'QK_GESC', 'SC_LSPO', 'SC_RSPC', 'SC_LCPO', 'SC_RCPC', 'SC_LAPO', 'SC_RAPC', 'SC_SENT',
      'CW_TOGG', 'QK_REP', 'QK_AREP',
    ]);
  });
});

describe('Lighting and App/Media/Mouse tabs', () => {
  it('lighting: underglow, RGB matrix and backlight keys', () => {
    expect(plainCodes('Lighting', 'RGB underglow')).toEqual([
      'UG_TOGG', 'UG_NEXT', 'UG_PREV', 'UG_HUEU', 'UG_HUED', 'UG_SATU', 'UG_SATD',
      'UG_VALU', 'UG_VALD', 'UG_SPDU', 'UG_SPDD',
    ]);
    expect(plainCodes('Lighting', 'RGB matrix')).toEqual(
      expect.arrayContaining(['RM_TOGG', 'RM_NEXT', 'RM_VALU', 'RM_SPDD']),
    );
    expect(plainCodes('Lighting', 'Backlight')).toEqual([
      'BL_TOGG', 'BL_STEP', 'BL_ON', 'BL_OFF', 'BL_UP', 'BL_DOWN', 'BL_BRTG',
    ]);
  });
  it('app/media/mouse: media, applications and mouse keys', () => {
    const ids = tab('App, Media and Mouse').sections.flatMap((s) => s.buttons.map((b) => b.id));
    expect(ids).toEqual(
      expect.arrayContaining([
        'KC_MPLY', 'KC_MNXT', 'KC_VOLU', 'KC_VOLD', 'KC_MUTE', 'KC_WBAK',
        'KC_CALC', 'KC_MYCM', 'KC_MAIL', 'MS_UP', 'MS_BTN1', 'MS_WHLU', 'MS_ACL0',
      ]),
    );
  });
});

describe('build', () => {
  it('applies plain buttons as they are', () => {
    expect(ok(byId('KC_A'))).toBe('KC_A');
    expect(ok(byId('OSM(MOD_LCTL)'))).toBe('OSM(MOD_LCTL)');
  });
  it('builds layer functions from a layer number', () => {
    expect(ok(byId('MO'), '3')).toBe('MO(3)');
    expect(ok(byId('TG'), ' 12 ')).toBe('TG(12)');
    expect(ok(byId('PDF'), '0')).toBe('PDF(0)');
    expect(ok(byId('OSL'), '2')).toBe('OSL(2)');
    expect(err(byId('MO'), '')).toMatch(/layer/i);
    expect(err(byId('MO'), 'x')).toMatch(/layer/i);
    expect(err(byId('MO'), '-1')).toMatch(/layer/i);
  });
  it('builds LT n with a keycode parameter', () => {
    const lt = all.find((b) => b.kind === 'param' && b.label === 'LT 3')!;
    expect(ok(lt, 'KC_A')).toBe('LT(3,KC_A)');
    expect(ok(all.find((b) => b.label === 'LT 15')!, ' KC_SPC ')).toBe('LT(15,KC_SPC)');
  });
  it('builds modifier combos and Mod-Tap keys', () => {
    expect(ok(byId('LCTL'), 'KC_C')).toBe('LCTL(KC_C)');
    expect(ok(byId('LCSG'), 'KC_D')).toBe('LCSG(KC_D)');
    expect(ok(byId('LCTL_T'), 'KC_A')).toBe('LCTL_T(KC_A)');
    expect(ok(byId('RSAG_T'), 'KC_ESC')).toBe('RSAG_T(KC_ESC)');
    expect(ok(byId('MEH'), 'KC_X')).toBe('MEH(KC_X)');
    expect(ok(byId('HYPR_T'), 'KC_X')).toBe('HYPR_T(KC_X)');
    expect(ok(byId('LCTL'), 'LSFT(KC_C)')).toBe('LCTL(LSFT(KC_C))');
  });
  it('rejects empty, unbalanced or multi-argument keycode parameters', () => {
    expect(err(byId('LCTL'), '')).toMatch(/empty|keycode/i);
    expect(err(byId('LCTL'), '   ')).toMatch(/empty|keycode/i);
    expect(err(byId('LCTL'), 'LSFT(KC_C')).toMatch(/parenthes/i);
    expect(err(byId('LCTL'), 'KC_C)')).toMatch(/parenthes/i);
    expect(err(byId('LCTL_T'), 'KC_A,KC_B')).toMatch(/single/i);
    expect(err(all.find((b) => b.label === 'LT 1')!, '')).toMatch(/empty|keycode/i);
    expect(ok(byId('LCTL_T'), 'LT(1,KC_A)')).toBe('LCTL_T(LT(1,KC_A))');
  });
  it('builds TD(name) and Any verbatim', () => {
    expect(ok(byId('TD'), 'TD_WIN_FULL')).toBe('TD(TD_WIN_FULL)');
    expect(err(byId('TD'), '')).toMatch(/empty|name/i);
    expect(ok(byId('ANY'), ' MY_MACRO(1) ')).toBe('MY_MACRO(1)');
    expect(ok(byId('ANY'), 'LCTL(LSFT(KC_C))')).toBe('LCTL(LSFT(KC_C))');
    expect(err(byId('ANY'), '')).toMatch(/empty|keycode/i);
    expect(err(byId('ANY'), 'MO(1')).toMatch(/parenthes/i);
    expect(err(byId('ANY'), 'MO(1))')).toMatch(/parenthes/i);
  });
});

describe('isCurrent (highlight)', () => {
  it('matches a plain button by code or alias', () => {
    expect(isCurrent(byId('KC_ENT'), 'KC_ENT')).toBe(true);
    expect(isCurrent(byId('KC_ENT'), ' KC_ENT ')).toBe(true);
    expect(isCurrent(byId('KC_ENT'), 'KC_ENTER')).toBe(true);
    expect(isCurrent(byId('KC_ENT'), 'KC_A')).toBe(false);
    expect(isCurrent(byId('UG_TOGG'), 'RGB_TOG')).toBe(true);
    expect(isCurrent(byId('UG_TOGG'), 'QK_UNDERGLOW_TOGGLE')).toBe(true);
    expect(isCurrent(byId('MS_UP'), 'KC_MS_U')).toBe(true);
    expect(isCurrent(byId('SC_LSPO'), 'KC_LSPO')).toBe(true);
    expect(isCurrent(byId('QK_BOOT'), 'QK_BOOT')).toBe(true);
    expect(isCurrent(byId('KC_NO'), 'XXXXXXX')).toBe(true);
    expect(isCurrent(byId('KC_TRNS'), '_______')).toBe(true);
  });
  it('matches layer functions by name whatever the layer', () => {
    expect(isCurrent(byId('MO'), 'MO(4)')).toBe(true);
    expect(isCurrent(byId('TG'), 'MO(4)')).toBe(false);
    expect(isCurrent(byId('OSL'), 'OSL(1)')).toBe(true);
    expect(isCurrent(byId('MO'), 'KC_A')).toBe(false);
  });
  it('matches only the LT n button with the same layer', () => {
    const lt3 = all.find((b) => b.label === 'LT 3')!;
    const lt4 = all.find((b) => b.label === 'LT 4')!;
    expect(isCurrent(lt3, 'LT(3,KC_A)')).toBe(true);
    expect(isCurrent(lt3, 'LT( 3 , KC_A )')).toBe(true);
    expect(isCurrent(lt4, 'LT(3,KC_A)')).toBe(false);
    expect(isCurrent(lt3, 'MO(3)')).toBe(false);
  });
  it('matches modifier wrappers and Mod-Tap by outermost function, including aliases', () => {
    expect(isCurrent(byId('LCTL'), 'LCTL(KC_C)')).toBe(true);
    expect(isCurrent(byId('LCTL'), 'C(KC_C)')).toBe(true);
    expect(isCurrent(byId('LCTL'), 'LCTL(LSFT(KC_C))')).toBe(true);
    expect(isCurrent(byId('LSFT'), 'LCTL(LSFT(KC_C))')).toBe(false);
    expect(isCurrent(byId('LCTL'), 'LCTL_T(KC_C)')).toBe(false);
    expect(isCurrent(byId('LCTL_T'), 'LCTL_T(KC_C)')).toBe(true);
    expect(isCurrent(byId('LCTL_T'), 'CTL_T(KC_C)')).toBe(true);
    expect(isCurrent(byId('RALT_T'), 'ALGR_T(KC_C)')).toBe(true);
    expect(isCurrent(byId('LCA'), 'LCA(KC_DEL)')).toBe(true);
    expect(isCurrent(byId('TD'), 'TD(TD_X)')).toBe(true);
    expect(isCurrent(byId('ANY'), 'KC_A')).toBe(false);
  });
});

describe('defaultParam', () => {
  const lt1 = () => all.find((b) => b.label === 'LT 1')!;
  it('layer functions default to the current layer number, else 0', () => {
    expect(defaultParam(byId('MO'), 'KC_A')).toBe('0');
    expect(defaultParam(byId('TG'), 'MO(4)')).toBe('4');
    expect(defaultParam(byId('MO'), 'OSL(7)')).toBe('7');
    expect(defaultParam(byId('MO'), 'LT(5,KC_A)')).toBe('5');
    expect(defaultParam(byId('MO'), 'MO(x)')).toBe('0');
  });
  it('LT n defaults to the inner key of an LT, else KC_NO', () => {
    expect(defaultParam(lt1(), 'KC_A')).toBe('KC_NO');
    expect(defaultParam(lt1(), 'LT(3,KC_W)')).toBe('KC_W');
    expect(defaultParam(lt1(), 'LCTL_T(KC_Q)')).toBe('KC_Q');
  });
  it('modifier combos and Mod-Tap default to the inner key of a wrapper, else KC_NO', () => {
    expect(defaultParam(byId('LCTL'), 'KC_A')).toBe('KC_NO');
    expect(defaultParam(byId('LCTL'), 'KC_TRNS')).toBe('KC_NO');
    expect(defaultParam(byId('LSFT'), 'LCTL(KC_C)')).toBe('KC_C');
    expect(defaultParam(byId('LSFT'), 'LCTL(LSFT(KC_C))')).toBe('KC_C');
    expect(defaultParam(byId('RALT_T'), 'LGUI_T(KC_SCLN)')).toBe('KC_SCLN');
    expect(defaultParam(byId('MEH'), 'LT(2,KC_B)')).toBe('KC_B');
  });
  it('TD and Any', () => {
    expect(defaultParam(byId('TD'), 'TD(TD_A)')).toBe('TD_A');
    expect(defaultParam(byId('TD'), 'KC_A')).toBe('');
    expect(defaultParam(byId('ANY'), 'KC_A')).toBe('');
  });
});

describe('search', () => {
  const ids = (q: string) => search(q).flatMap((s) => s.buttons.map((b) => b.id));
  it('returns nothing for an empty query', () => {
    expect(search('')).toEqual([]);
    expect(search('   ')).toEqual([]);
  });
  it('finds by code, case-insensitively, across tabs', () => {
    expect(ids('kc_mply')).toEqual(['KC_MPLY']);
    expect(ids('QK_BOOT')).toContain('QK_BOOT');
    expect(ids('ug_togg')).toContain('UG_TOGG');
  });
  it('finds by label and by title', () => {
    expect(ids('Clear EEPROM')).toContain('EE_CLR');
    expect(ids('play/pause')).toContain('KC_MPLY');
    expect(ids('Browser Back')).toContain('KC_WBAK');
  });
  it('finds by legacy alias', () => {
    expect(ids('RGB_TOG')).toContain('UG_TOGG');
  });
  it('reports tab and section of each hit and keeps parameterised buttons usable', () => {
    const hits = search('LT 12');
    expect(hits[0]).toMatchObject({ tab: 'Quantum', section: 'Layer and Layer Tap functions' });
    expect(hits[0].buttons.map((b) => b.label)).toContain('LT 12');
    expect(hits.every((h) => h.buttons.length > 0)).toBe(true);
  });
  it('is empty when nothing matches', () => {
    expect(search('zzzz-no-such-key')).toEqual([]);
  });
});
