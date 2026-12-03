import { describe, expect, it } from 'vitest';
import { compose, draftFrom, type Draft } from './compose';
import { composeWithMods, isModifierCode, keycodeFromEvent, lookup } from './keycodes';

const base: Draft = { kind: 'basic', base: 'KC_A', layer: 0, layerFn: 'MO', mod: 'LCTL', mods: [], td: '', raw: '' };

describe('compose', () => {
  it('builds each keycode kind', () => {
    expect(compose({ ...base })).toBe('KC_A');
    expect(compose({ ...base, kind: 'lt', layer: 12, base: 'KC_Z' })).toBe('LT(12,KC_Z)');
    expect(compose({ ...base, kind: 'modtap', mod: 'RALT', base: 'KC_L' })).toBe('RALT_T(KC_L)');
    expect(compose({ ...base, kind: 'chord', mods: ['LCTL', 'LSFT'], base: 'KC_C' })).toBe('LCTL(LSFT(KC_C))');
    expect(compose({ ...base, kind: 'chord', mods: [], base: 'KC_C' })).toBe('KC_C');
    expect(compose({ ...base, kind: 'layerfn', layerFn: 'TG', layer: 3 })).toBe('TG(3)');
    expect(compose({ ...base, kind: 'td', td: 'TD_PSCR_CAPS' })).toBe('TD(TD_PSCR_CAPS)');
    expect(compose({ ...base, kind: 'raw', raw: ' MY(1) ' })).toBe('MY(1)');
  });
});

describe('draftFrom', () => {
  it('round-trips the keycodes used in the real keymap', () => {
    for (const t of [
      'KC_ESC', 'LT(11,KC_W)', 'LCTL_T(KC_GRV)', 'RGUI_T(KC_SCLN)', 'LCTL(KC_C)',
      'LCTL(LSFT(KC_TAB))', 'MO(4)', 'TG(3)', 'TD(TD_WIN_FULL)', 'LCA(KC_DEL)', 'HYPR(KC_P1)', 'KC_TRNS',
    ]) {
      expect(compose(draftFrom(t)), t).toBe(t);
    }
  });
  it('picks the matching kind', () => {
    expect(draftFrom('LT(11,KC_W)')).toMatchObject({ kind: 'lt', layer: 11, base: 'KC_W' });
    expect(draftFrom('LGUI_T(KC_A)')).toMatchObject({ kind: 'modtap', mod: 'LGUI', base: 'KC_A' });
    expect(draftFrom('LCTL(LSFT(KC_C))')).toMatchObject({ kind: 'chord', mods: ['LCTL', 'LSFT'], base: 'KC_C' });
    expect(draftFrom('MO(7)')).toMatchObject({ kind: 'layerfn', layerFn: 'MO', layer: 7 });
    expect(draftFrom('LCA(KC_DEL)').kind).toBe('raw');
  });
});

describe('keycodes helpers', () => {
  it('maps physical keys to QMK keycodes', () => {
    expect(keycodeFromEvent('KeyQ')).toBe('KC_Q');
    expect(keycodeFromEvent('Digit7')).toBe('KC_7');
    expect(keycodeFromEvent('F13')).toBe('KC_F13');
    expect(keycodeFromEvent('F25')).toBeUndefined();
    expect(keycodeFromEvent('Numpad3')).toBe('KC_P3');
    expect(keycodeFromEvent('ArrowRight')).toBe('KC_RGHT');
    expect(keycodeFromEvent('Backquote')).toBe('KC_GRV');
    expect(keycodeFromEvent('Nope')).toBeUndefined();
  });
  it('wraps a base keycode with the held modifiers, outermost first', () => {
    expect(composeWithMods([], 'KC_C')).toBe('KC_C');
    expect(composeWithMods(['ControlLeft'], 'KC_C')).toBe('LCTL(KC_C)');
    expect(composeWithMods(['ControlLeft', 'ShiftLeft'], 'KC_TAB')).toBe('LCTL(LSFT(KC_TAB))');
  });
  it('knows modifiers and catalog entries', () => {
    expect(isModifierCode('AltRight')).toBe(true);
    expect(isModifierCode('KeyA')).toBe(false);
    expect(lookup('KC_BSPC')?.label).toBe('Bksp');
  });
});
