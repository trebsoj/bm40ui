import { describe, expect, it } from 'vitest';
import { checkExpression, checkKeycodeArg, checkLayer, innerKey } from './compose';
import { composeWithMods, isModifierCode, keycodeFromEvent, lookup, modFn, tapFn } from './keycodes';

describe('checkKeycodeArg', () => {
  it('accepts a single keycode expression', () => {
    expect(checkKeycodeArg('KC_A')).toBe('');
    expect(checkKeycodeArg('LSFT(KC_C)')).toBe('');
    expect(checkKeycodeArg('LT(1,KC_A)')).toBe('');
  });
  it('rejects empty, multiline, unbalanced and multi-argument text', () => {
    expect(checkKeycodeArg('')).toMatch(/empty/i);
    expect(checkKeycodeArg('  ')).toMatch(/empty/i);
    expect(checkKeycodeArg('KC_A\nKC_B')).toMatch(/one line/i);
    expect(checkKeycodeArg('LSFT(KC_C')).toMatch(/parenthes/i);
    expect(checkKeycodeArg('KC_C)')).toMatch(/parenthes/i);
    expect(checkKeycodeArg('KC_A,KC_B')).toMatch(/single/i);
  });
});

describe('checkExpression', () => {
  it('only rejects empty, multiline and unbalanced text', () => {
    expect(checkExpression('MY_MACRO(1)')).toBe('');
    expect(checkExpression('')).toMatch(/empty/i);
    expect(checkExpression('MO(1')).toMatch(/parenthes/i);
    expect(checkExpression('a\nb')).toMatch(/one line/i);
  });
});

describe('checkLayer', () => {
  it('accepts non-negative integers', () => {
    expect(checkLayer('0')).toBe('');
    expect(checkLayer('15')).toBe('');
    expect(checkLayer('')).toMatch(/layer/i);
    expect(checkLayer('1.5')).toMatch(/layer/i);
    expect(checkLayer('-2')).toMatch(/layer/i);
  });
});

describe('innerKey', () => {
  it('reads the key out of wrappers, Mod-Tap and LT', () => {
    expect(innerKey('LCTL(KC_C)')).toBe('KC_C');
    expect(innerKey('LCTL(LSFT(KC_C))')).toBe('KC_C');
    expect(innerKey('C(S(KC_C))')).toBe('KC_C');
    expect(innerKey('MEH(KC_X)')).toBe('KC_X');
    expect(innerKey('LCTL_T(KC_GRV)')).toBe('KC_GRV');
    expect(innerKey('CTL_T(KC_GRV)')).toBe('KC_GRV');
    expect(innerKey('LT(11,KC_W)')).toBe('KC_W');
  });
  it('is undefined for anything that is not such a wrapper', () => {
    expect(innerKey('KC_A')).toBeUndefined();
    expect(innerKey('MO(2)')).toBeUndefined();
    expect(innerKey('TD(TD_X)')).toBeUndefined();
    expect(innerKey('LCTL(')).toBeUndefined();
  });
});

describe('modifier tables', () => {
  it('resolves wrapper and Mod-Tap names, aliases included', () => {
    expect(modFn('LCS')?.mods).toEqual(['Ctrl', 'Shift']);
    expect(modFn('C')?.fn).toBe('LCTL');
    expect(modFn('ALGR')?.fn).toBe('RALT');
    expect(modFn('LCTL_T')).toBeUndefined();
    expect(tapFn('LCTL_T')?.fn).toBe('LCTL');
    expect(tapFn('CMD_T')?.fn).toBe('LGUI');
    expect(tapFn('LCTL')).toBeUndefined();
    expect(modFn('HYPR')?.mods).toEqual(['Hyper']);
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
    expect(lookup('KC_BACKSPACE')?.label).toBe('Bksp');
    expect(lookup('RGB_TOG')?.code).toBe('UG_TOGG');
    expect(lookup('KC_MS_U')?.code).toBe('MS_UP');
    expect(lookup('NOT_A_KEY')).toBeUndefined();
  });
});
