import { splitCall } from './labels';

export type Kind = 'basic' | 'lt' | 'modtap' | 'chord' | 'layerfn' | 'td' | 'raw';

export interface Draft {
  kind: Kind;
  base: string; // tap / inner keycode, e.g. KC_A
  layer: number;
  layerFn: string; // MO, TG, TO, TT, OSL, DF
  mod: string; // LCTL, ... for mod-tap
  mods: string[]; // wrappers for a chord, outermost first
  td: string;
  raw: string;
}

export const layerFns = ['MO', 'TG', 'TO', 'TT', 'OSL', 'DF'];
export const mods = ['LCTL', 'LSFT', 'LALT', 'LGUI', 'RCTL', 'RSFT', 'RALT', 'RGUI'];

export function emptyDraft(): Draft {
  return { kind: 'basic', base: 'KC_A', layer: 0, layerFn: 'MO', mod: 'LCTL', mods: [], td: '', raw: '' };
}

export function compose(d: Draft): string {
  switch (d.kind) {
    case 'basic':
      return d.base;
    case 'lt':
      return `LT(${d.layer},${d.base})`;
    case 'modtap':
      return `${d.mod}_T(${d.base})`;
    case 'chord':
      return d.mods.reduceRight((inner, m) => `${m}(${inner})`, d.base);
    case 'layerfn':
      return `${d.layerFn}(${d.layer})`;
    case 'td':
      return `TD(${d.td})`;
    case 'raw':
      return d.raw.trim();
  }
}

/** Reads an existing keycode into a draft so the composer can edit it. */
export function draftFrom(text: string): Draft {
  const t = text.trim();
  const d = { ...emptyDraft(), raw: t };
  const call = splitCall(t);
  if (!call) return { ...d, kind: 'basic', base: t };
  const { name, args } = call;
  const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : undefined);

  if (name === 'LT' && args.length === 2 && num(args[0]) !== undefined) {
    return { ...d, kind: 'lt', layer: num(args[0])!, base: args[1] };
  }
  const tap = /^([LR](?:CTL|SFT|ALT|GUI))_T$/.exec(name);
  if (tap && args.length === 1) return { ...d, kind: 'modtap', mod: tap[1], base: args[0] };
  if (layerFns.includes(name) && args.length === 1 && num(args[0]) !== undefined) {
    return { ...d, kind: 'layerfn', layerFn: name, layer: num(args[0])! };
  }
  if (name === 'TD' && args.length === 1) return { ...d, kind: 'td', td: args[0] };
  if (mods.includes(name)) {
    const wrappers: string[] = [];
    let inner = t;
    for (;;) {
      const c = splitCall(inner);
      if (!c || c.args.length !== 1 || !mods.includes(c.name)) break;
      wrappers.push(c.name);
      inner = c.args[0];
    }
    return { ...d, kind: 'chord', mods: wrappers, base: inner };
  }
  return { ...d, kind: 'raw' };
}
