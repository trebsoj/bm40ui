import { layerFns, lookup, modFn, tapFn } from './keycodes';

export interface Call {
  name: string;
  args: string[];
}

export interface KeyView {
  main: string;
  sub?: string;
  kind: 'basic' | 'trans' | 'none' | 'layer' | 'layertap' | 'modtap' | 'chord' | 'tapdance' | 'other';
  targetLayer?: number;
}

/** Splits `NAME(a,b(c))` into its name and top-level arguments, or null if it is not a call. */
export function splitCall(text: string): Call | null {
  const t = text.trim();
  const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*\(/.exec(t);
  if (!m || !t.endsWith(')')) return null;
  const inner = t.slice(m[0].length, -1);
  const args: string[] = [];
  let depth = 0;
  let cur = '';
  for (const c of inner) {
    if (c === '(') depth++;
    if (c === ')') {
      depth--;
      if (depth < 0) return null;
    }
    if (c === ',' && depth === 0) {
      args.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (depth !== 0) return null;
  if (cur.trim() !== '' || args.length > 0) args.push(cur.trim());
  return { name: m[1], args };
}

const osmMods: Record<string, string> = {
  MOD_LCTL: 'Ctrl', MOD_LSFT: 'Shift', MOD_LALT: 'Alt', MOD_LGUI: 'GUI',
  MOD_RCTL: 'R Ctrl', MOD_RSFT: 'R Shift', MOD_RALT: 'R Alt', MOD_RGUI: 'R GUI',
  MOD_MEH: 'Ctrl+Shift+Alt', MOD_HYPR: 'Hyper',
};

/** `MOD_LCTL | MOD_LSFT` -> 'Ctrl+Shift', or undefined if any part is not a known MOD_* name. */
function osmNames(arg: string): string | undefined {
  const parts = arg.split('|').map((p) => osmMods[p.trim()]);
  return parts.length > 0 && parts.every(Boolean) ? parts.join('+') : undefined;
}

function layerNumber(s: string): number | undefined {
  return /^\d+$/.test(s) ? Number(s) : undefined;
}

export function describeKey(text: string): KeyView {
  const t = text.trim();
  if (t === 'KC_TRNS' || t === '_______') return { main: '▽', kind: 'trans' };
  if (t === 'KC_NO' || t === 'XXXXXXX') return { main: '', kind: 'none' };

  const call = splitCall(t);
  if (!call) {
    const known = lookup(t);
    if (known) return { main: known.short ?? known.label, kind: 'basic' };
    if (t.startsWith('KC_')) return { main: t.slice(3), kind: 'basic' };
    return { main: t, kind: 'other' };
  }

  const { name, args } = call;
  if (layerFns.includes(name) && args.length === 1) {
    return { main: name, sub: args[0], kind: 'layer', targetLayer: layerNumber(args[0]) };
  }
  if (name === 'LT' && args.length === 2) {
    return {
      main: describeKey(args[1]).main,
      sub: `L${args[0]}`,
      kind: 'layertap',
      targetLayer: layerNumber(args[0]),
    };
  }
  if (name === 'TD' && args.length === 1) {
    return { main: 'TD', sub: args[0].replace(/^TD_/, ''), kind: 'tapdance' };
  }
  const tap = tapFn(name);
  if (tap && args.length === 1) {
    return { main: describeKey(args[0]).main, sub: tap.mods.join('+'), kind: 'modtap' };
  }
  if (name === 'OSM' && args.length === 1) {
    const names = osmNames(args[0]);
    if (names) return { main: names, sub: 'OS', kind: 'modtap' };
  }
  if (modFn(name) && args.length === 1) {
    const mods: string[] = [];
    let inner = t;
    for (;;) {
      const c = splitCall(inner);
      const m = c && c.args.length === 1 ? modFn(c.name) : undefined;
      if (!c || !m) break;
      mods.push(...m.mods);
      inner = c.args[0];
    }
    return { main: [...mods, describeKey(inner).main].join('+'), kind: 'chord' };
  }
  return { main: t, kind: 'other' };
}
