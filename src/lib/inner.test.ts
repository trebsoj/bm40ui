import { describe, expect, it } from 'vitest';
import {
  applyKeycode, applyWrapper, innerLabel, isHighlighted, layerNumbers, parseWrapper, resolveTarget,
  withInner, wrapperView,
} from './inner';
import { tabs, type Button } from './palette';

const all = tabs.flatMap((t) => t.sections.flatMap((s) => s.buttons));
const byId = (id: string): Button => {
  const b = all.find((x) => x.id === id);
  if (!b) throw new Error(`no button ${id}`);
  return b;
};
const lt = (n: number) => byId(`LT${n}`) as Button & { fn: string; layer: number };
const wrap = (id: string) => byId(id) as Button & { fn: string };

describe('parseWrapper', () => {
  it('reads layer functions', () => {
    for (const fn of ['MO', 'TG', 'TO', 'TT', 'DF', 'PDF', 'OSL']) {
      expect(parseWrapper(`${fn}(2)`)).toEqual({ fn, kind: 'layer', inner: '2' });
    }
    expect(parseWrapper(' MO( 12 ) ')).toEqual({ fn: 'MO', kind: 'layer', inner: '12' });
    expect(parseWrapper('MO(_NAV)')).toEqual({ fn: 'MO', kind: 'layer', inner: '_NAV' });
  });
  it('reads LT with its key as inner', () => {
    expect(parseWrapper('LT(3,KC_A)')).toEqual({ fn: 'LT', kind: 'key', inner: 'KC_A' });
    expect(parseWrapper('LT( 2 , KC_NO )')).toEqual({ fn: 'LT', kind: 'key', inner: 'KC_NO' });
  });
  it('reads modifier combos, Meh/Hyper and their aliases', () => {
    expect(parseWrapper('LSA(KC_T)')).toEqual({ fn: 'LSA', kind: 'key', inner: 'KC_T' });
    expect(parseWrapper('LCTL(KC_NO)')).toEqual({ fn: 'LCTL', kind: 'key', inner: 'KC_NO' });
    expect(parseWrapper('MEH(KC_X)')).toEqual({ fn: 'MEH', kind: 'key', inner: 'KC_X' });
    expect(parseWrapper('HYPR(KC_X)')).toEqual({ fn: 'HYPR', kind: 'key', inner: 'KC_X' });
    expect(parseWrapper('C(KC_C)')).toEqual({ fn: 'LCTL', kind: 'key', inner: 'KC_C' });
  });
  it('reads Mod-Tap keys and their aliases', () => {
    expect(parseWrapper('LCTL_T(KC_A)')).toEqual({ fn: 'LCTL_T', kind: 'key', inner: 'KC_A' });
    expect(parseWrapper('CTL_T(KC_A)')).toEqual({ fn: 'LCTL_T', kind: 'key', inner: 'KC_A' });
    expect(parseWrapper('HYPR_T(KC_SPC)')).toEqual({ fn: 'HYPR_T', kind: 'key', inner: 'KC_SPC' });
  });
  it('is null for plain keys, OSM, TD, unknown calls and malformed text', () => {
    expect(parseWrapper('KC_A')).toBeNull();
    expect(parseWrapper('KC_NO')).toBeNull();
    expect(parseWrapper('OSM(MOD_LSFT)')).toBeNull();
    expect(parseWrapper('TD(TD_X)')).toBeNull();
    expect(parseWrapper('MY_MACRO(1)')).toBeNull();
    expect(parseWrapper('MO(')).toBeNull();
    expect(parseWrapper('MO()')).toBeNull();
    expect(parseWrapper('MO(1,2)')).toBeNull();
    expect(parseWrapper('LT(3)')).toBeNull();
    expect(parseWrapper('LT(,KC_A)')).toBeNull();
    expect(parseWrapper('LCTL(KC_A,KC_B)')).toBeNull();
    expect(parseWrapper('LCTL()')).toBeNull();
    expect(parseWrapper('')).toBeNull();
  });
  it('treats nested wrappers as opaque keys', () => {
    expect(parseWrapper('LSFT(LCTL(KC_A))')).toBeNull();
    expect(parseWrapper('LCTL_T(LT(1,KC_A))')).toBeNull();
    expect(parseWrapper('LT(1,LCTL(KC_A))')).toBeNull();
  });
});

describe('withInner', () => {
  it('replaces the key inside a key wrapper', () => {
    expect(withInner('LSA(KC_NO)', 'KC_T')).toBe('LSA(KC_T)');
    expect(withInner('LCTL_T(KC_A)', 'KC_B')).toBe('LCTL_T(KC_B)');
    expect(withInner('MEH(KC_X)', ' KC_Y ')).toBe('MEH(KC_Y)');
  });
  it('keeps the wrapper name as written', () => {
    expect(withInner('C(KC_C)', 'KC_V')).toBe('C(KC_V)');
    expect(withInner('CTL_T(KC_C)', 'KC_V')).toBe('CTL_T(KC_V)');
  });
  it('keeps the LT layer and its compact formatting', () => {
    expect(withInner('LT(2,KC_NO)', 'KC_T')).toBe('LT(2,KC_T)');
    expect(withInner('LT( 3 , KC_A )', 'KC_B')).toBe('LT(3,KC_B)');
  });
  it('replaces the layer of a layer function', () => {
    expect(withInner('MO(0)', '3')).toBe('MO(3)');
    expect(withInner('PDF(1)', '15')).toBe('PDF(15)');
  });
  it('is null when the text is not a wrapper or the inner text is unusable', () => {
    expect(withInner('KC_A', 'KC_B')).toBeNull();
    expect(withInner('LSFT(LCTL(KC_A))', 'KC_B')).toBeNull();
    expect(withInner('LSA(KC_NO)', '')).toBeNull();
    expect(withInner('LSA(KC_NO)', 'KC_A,KC_B')).toBeNull();
    expect(withInner('LSA(KC_NO)', 'LSFT(KC_A')).toBeNull();
    expect(withInner('MO(0)', '')).toBeNull();
  });
});

describe('applyWrapper', () => {
  it('uses KC_NO for key wrappers and 0 for layer functions on a non-wrapper key', () => {
    expect(applyWrapper(wrap('LSA'), 'KC_A')).toBe('LSA(KC_NO)');
    expect(applyWrapper(wrap('LCTL_T'), 'KC_TRNS')).toBe('LCTL_T(KC_NO)');
    expect(applyWrapper(wrap('MEH'), 'KC_NO')).toBe('MEH(KC_NO)');
    expect(applyWrapper(lt(4), 'KC_A')).toBe('LT(4,KC_NO)');
    expect(applyWrapper(wrap('MO'), 'KC_A')).toBe('MO(0)');
    expect(applyWrapper(wrap('PDF'), 'MY_MACRO(1)')).toBe('PDF(0)');
  });
  it('keeps the inner key when switching between key wrappers', () => {
    expect(applyWrapper(wrap('LCTL'), 'LSA(KC_T)')).toBe('LCTL(KC_T)');
    expect(applyWrapper(wrap('LCTL_T'), 'LSA(KC_T)')).toBe('LCTL_T(KC_T)');
    expect(applyWrapper(wrap('LSA'), 'LCTL_T(KC_Q)')).toBe('LSA(KC_Q)');
    expect(applyWrapper(lt(2), 'LSA(KC_T)')).toBe('LT(2,KC_T)');
    expect(applyWrapper(wrap('HYPR'), 'LT(3,KC_W)')).toBe('HYPR(KC_W)');
    expect(applyWrapper(lt(5), 'LT(3,KC_W)')).toBe('LT(5,KC_W)');
  });
  it('keeps the layer when switching between layer functions', () => {
    expect(applyWrapper(wrap('TG'), 'MO(4)')).toBe('TG(4)');
    expect(applyWrapper(wrap('OSL'), 'PDF(7)')).toBe('OSL(7)');
  });
  it('uses the default when the inner value does not fit the new wrapper', () => {
    expect(applyWrapper(wrap('MO'), 'LSA(KC_T)')).toBe('MO(0)');
    expect(applyWrapper(wrap('LSA'), 'MO(3)')).toBe('LSA(KC_NO)');
    expect(applyWrapper(lt(1), 'TG(2)')).toBe('LT(1,KC_NO)');
  });
  it('treats nested wrappers and OSM as plain keys', () => {
    expect(applyWrapper(wrap('LCTL'), 'LSFT(LCTL(KC_A))')).toBe('LCTL(KC_NO)');
    expect(applyWrapper(wrap('LCTL'), 'OSM(MOD_LSFT)')).toBe('LCTL(KC_NO)');
  });
});

describe('layerNumbers', () => {
  it('is 0..15', () => {
    expect(layerNumbers).toEqual(Array.from({ length: 16 }, (_, i) => i));
  });
});

describe('resolveTarget', () => {
  it('stays inner only while the key is a wrapper', () => {
    expect(resolveTarget('inner', 'LSA(KC_T)')).toBe('inner');
    expect(resolveTarget('inner', 'MO(1)')).toBe('inner');
    expect(resolveTarget('inner', 'KC_A')).toBe('outer');
    expect(resolveTarget('inner', 'LSFT(LCTL(KC_A))')).toBe('outer');
    expect(resolveTarget('outer', 'LSA(KC_T)')).toBe('outer');
  });
});

describe('applyKeycode', () => {
  it('sets only the inner key of a key wrapper when the target is inner', () => {
    expect(applyKeycode('LSA(KC_NO)', 'inner', 'KC_T')).toEqual({ text: 'LSA(KC_T)', inner: true });
    expect(applyKeycode('LT(2,KC_NO)', 'inner', 'KC_T')).toEqual({ text: 'LT(2,KC_T)', inner: true });
    expect(applyKeycode('LCTL_T(KC_A)', 'inner', ' KC_B ')).toEqual({ text: 'LCTL_T(KC_B)', inner: true });
  });
  it('replaces the whole keycode when the target is outer', () => {
    expect(applyKeycode('LSA(KC_NO)', 'outer', 'KC_T')).toEqual({ text: 'KC_T', inner: false });
    expect(applyKeycode('KC_A', 'outer', 'KC_T')).toEqual({ text: 'KC_T', inner: false });
  });
  it('replaces the whole keycode when the text is not a plain key', () => {
    expect(applyKeycode('LSA(KC_NO)', 'inner', 'LCTL(KC_C)')).toEqual({ text: 'LCTL(KC_C)', inner: false });
    expect(applyKeycode('LSA(KC_NO)', 'inner', 'OSM(MOD_LSFT)')).toEqual({ text: 'OSM(MOD_LSFT)', inner: false });
    expect(applyKeycode('LSA(KC_NO)', 'inner', '')).toEqual({ text: '', inner: false });
  });
  it('replaces the whole keycode when the inner value is a layer', () => {
    expect(applyKeycode('MO(1)', 'inner', 'KC_T')).toEqual({ text: 'KC_T', inner: false });
  });
  it('replaces the whole keycode when the key is not a wrapper', () => {
    expect(applyKeycode('KC_A', 'inner', 'KC_T')).toEqual({ text: 'KC_T', inner: false });
  });
});

describe('innerLabel / wrapperView', () => {
  it('shows N/A for KC_NO and the usual key labels', () => {
    expect(innerLabel('KC_NO', 'key')).toBe('N/A');
    expect(innerLabel('XXXXXXX', 'key')).toBe('N/A');
    expect(innerLabel('KC_T', 'key')).toBe('T');
    expect(innerLabel('KC_TRNS', 'key')).toBe('▽');
    expect(innerLabel('KC_BSPC', 'key')).toBe('Bksp');
  });
  it('shows the layer as it is', () => {
    expect(innerLabel('3', 'layer')).toBe('3');
    expect(innerLabel('_NAV', 'layer')).toBe('_NAV');
  });
  it('describes wrappers with a small top name and the inner label', () => {
    expect(wrapperView('LSA(KC_NO)')).toEqual({ top: 'LSA', inner: 'N/A', kind: 'key' });
    expect(wrapperView('LSA(KC_T)')).toEqual({ top: 'LSA', inner: 'T', kind: 'key' });
    expect(wrapperView('C(KC_C)')).toEqual({ top: 'LCtl', inner: 'C', kind: 'key' });
    expect(wrapperView('LCTL_T(KC_A)')).toEqual({ top: 'LCtl_T', inner: 'A', kind: 'key' });
    expect(wrapperView('MEH(KC_X)')).toEqual({ top: 'Meh', inner: 'X', kind: 'key' });
    expect(wrapperView('LT(3,KC_A)')).toEqual({ top: 'LT 3', inner: 'A', kind: 'key' });
    expect(wrapperView('MO(2)')).toEqual({ top: 'MO', inner: '2', kind: 'layer' });
  });
  it('is null for plain and opaque keys', () => {
    expect(wrapperView('KC_A')).toBeNull();
    expect(wrapperView('OSM(MOD_LSFT)')).toBeNull();
    expect(wrapperView('LSFT(LCTL(KC_A))')).toBeNull();
  });
});

describe('isHighlighted', () => {
  it('with the outer target highlights as before', () => {
    expect(isHighlighted(byId('KC_T'), 'KC_T', 'outer')).toBe(true);
    expect(isHighlighted(byId('KC_T'), 'LSA(KC_T)', 'outer')).toBe(false);
    expect(isHighlighted(byId('LSA'), 'LSA(KC_T)', 'outer')).toBe(true);
    expect(isHighlighted(byId('MO'), 'MO(3)', 'outer')).toBe(true);
  });
  it('with the inner target highlights the plain button equal to the inner key', () => {
    expect(isHighlighted(byId('KC_T'), 'LSA(KC_T)', 'inner')).toBe(true);
    expect(isHighlighted(byId('KC_A'), 'LSA(KC_T)', 'inner')).toBe(false);
    expect(isHighlighted(byId('KC_NO'), 'LSA(KC_NO)', 'inner')).toBe(true);
    expect(isHighlighted(byId('KC_T'), 'LT(2,KC_T)', 'inner')).toBe(true);
  });
  it('with the inner target does not highlight wrapper buttons', () => {
    expect(isHighlighted(byId('LSA'), 'LSA(KC_T)', 'inner')).toBe(false);
  });
  it('falls back to the outer highlight when the key is not a wrapper', () => {
    expect(isHighlighted(byId('KC_A'), 'KC_A', 'inner')).toBe(true);
  });
});
