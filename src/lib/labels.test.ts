import { describe, expect, it } from 'vitest';
import { describeKey, splitCall } from './labels';

describe('splitCall', () => {
  it('splits a call into name and top-level args', () => {
    expect(splitCall('LT(12,KC_Z)')).toEqual({ name: 'LT', args: ['12', 'KC_Z'] });
    expect(splitCall('LCTL(LSFT(KC_C))')).toEqual({ name: 'LCTL', args: ['LSFT(KC_C)'] });
    expect(splitCall(' MO( 2 ) ')).toEqual({ name: 'MO', args: ['2'] });
  });
  it('returns null for plain identifiers and malformed text', () => {
    expect(splitCall('KC_A')).toBeNull();
    expect(splitCall('LT(1,KC_A')).toBeNull();
  });
});

describe('describeKey', () => {
  it('plain keys use the catalog label', () => {
    expect(describeKey('KC_Q')).toMatchObject({ main: 'Q', kind: 'basic' });
    expect(describeKey('KC_BSPC')).toMatchObject({ main: 'Bksp', kind: 'basic' });
    expect(describeKey('KC_UNKNOWN_THING')).toMatchObject({ main: 'UNKNOWN_THING', kind: 'basic' });
  });
  it('transparent and none', () => {
    expect(describeKey('KC_TRNS')).toMatchObject({ kind: 'trans' });
    expect(describeKey('KC_NO')).toMatchObject({ main: '', kind: 'none' });
  });
  it('momentary layer keys carry their target layer', () => {
    expect(describeKey('MO(4)')).toMatchObject({ main: 'MO', sub: '4', kind: 'layer', targetLayer: 4 });
    expect(describeKey('TG(3)')).toMatchObject({ main: 'TG', sub: '3', kind: 'layer', targetLayer: 3 });
  });
  it('layer-tap shows the tap key and the hold layer', () => {
    expect(describeKey('LT(11,KC_W)')).toMatchObject({ main: 'W', sub: 'L11', kind: 'layertap', targetLayer: 11 });
  });
  it('mod-tap shows the tap key and the hold modifier', () => {
    expect(describeKey('LCTL_T(KC_GRV)')).toMatchObject({ main: '`', sub: 'Ctrl', kind: 'modtap' });
    expect(describeKey('RALT_T(KC_L)')).toMatchObject({ main: 'L', sub: 'R Alt', kind: 'modtap' });
  });
  it('modifier wrappers show a chord', () => {
    expect(describeKey('LCTL(KC_C)')).toMatchObject({ main: 'Ctrl+C', kind: 'chord' });
    expect(describeKey('LCTL(LSFT(KC_TAB))')).toMatchObject({ main: 'Ctrl+Shift+Tab', kind: 'chord' });
    expect(describeKey('LCA(KC_DEL)')).toMatchObject({ main: 'Ctrl+Alt+Del', kind: 'chord' });
    expect(describeKey('HYPR(KC_P1)')).toMatchObject({ main: 'Hyper+P1', kind: 'chord' });
  });
  it('every modifier wrapper, alias and Mod-Tap variant is described', () => {
    expect(describeKey('LCS(KC_A)')).toMatchObject({ main: 'Ctrl+Shift+A', kind: 'chord' });
    expect(describeKey('RCSG(KC_A)')).toMatchObject({ main: 'R Ctrl+R Shift+R GUI+A', kind: 'chord' });
    expect(describeKey('C(KC_C)')).toMatchObject({ main: 'Ctrl+C', kind: 'chord' });
    expect(describeKey('MEH(KC_X)')).toMatchObject({ main: 'Ctrl+Shift+Alt+X', kind: 'chord' });
    expect(describeKey('LCA_T(KC_ESC)')).toMatchObject({ main: 'Esc', sub: 'Ctrl+Alt', kind: 'modtap' });
    expect(describeKey('HYPR_T(KC_SPC)')).toMatchObject({ main: 'Space', sub: 'Hyper', kind: 'modtap' });
    expect(describeKey('CTL_T(KC_A)')).toMatchObject({ main: 'A', sub: 'Ctrl', kind: 'modtap' });
  });
  it('PDF is a layer key and OSM shows its modifiers', () => {
    expect(describeKey('PDF(2)')).toMatchObject({ main: 'PDF', sub: '2', kind: 'layer', targetLayer: 2 });
    expect(describeKey('OSM(MOD_LCTL)')).toMatchObject({ main: 'Ctrl', sub: 'OS', kind: 'modtap' });
    expect(describeKey('OSM(MOD_LCTL | MOD_LSFT)')).toMatchObject({ main: 'Ctrl+Shift', sub: 'OS' });
    expect(describeKey('OSM(MOD_HYPR)')).toMatchObject({ main: 'Hyper', sub: 'OS' });
    expect(describeKey('OSM(whatever)')).toMatchObject({ main: 'OSM(whatever)', kind: 'other' });
  });
  it('aliases and short labels come from the catalog', () => {
    expect(describeKey('KC_ENTER')).toMatchObject({ main: 'Enter', kind: 'basic' });
    expect(describeKey('RGB_TOG')).toMatchObject({ main: 'RGB', kind: 'basic' });
    expect(describeKey('KC_MS_U')).toMatchObject({ main: 'M↑', kind: 'basic' });
    expect(describeKey('EE_CLR').main.length).toBeLessThanOrEqual(6);
  });
  it('tap dance shows its name', () => {
    expect(describeKey('TD(TD_PSCR_CAPS)')).toMatchObject({ main: 'TD', sub: 'PSCR_CAPS', kind: 'tapdance' });
  });
  it('anything else falls back to the raw text', () => {
    expect(describeKey('QK_BOOT')).toMatchObject({ main: 'Boot', kind: 'basic' });
    expect(describeKey('MY_MACRO(1)')).toMatchObject({ main: 'MY_MACRO(1)', kind: 'other' });
  });
});
