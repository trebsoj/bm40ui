// Wrapper keys (MO(1), LSA(KC_T), LT(2,KC_A), LCTL_T(KC_A) ...) have an outer part (the function)
// and one inner argument (a key, or a layer number). Like QMK Configurator, the picker assigns the
// wrapper to the selected key and the inner part is then chosen on the key itself. This file has
// the pure logic of that: reading and rewriting wrappers, and what the picker applies per target.
import { checkKeycodeArg } from './compose';
import { layerFns, modFn, tapFn } from './keycodes';
import { describeKey, splitCall } from './labels';
import { isCurrent, type Button } from './palette';

/** What the picker edits on the selected key: the whole keycode or the inner argument. */
export type Target = 'outer' | 'inner';

export interface Wrapper {
  fn: string; // canonical name: MO, LT, LCTL, LCTL_T (aliases like C(...) are resolved)
  kind: 'key' | 'layer'; // what the inner argument is
  inner: string; // the inner argument as written (trimmed)
}

/** Layers a layer button row offers. */
export const layerNumbers: number[] = Array.from({ length: 16 }, (_, i) => i);

/** An argument that is a single plain identifier (KC_A, KC_NO, 3, _NAV), not a call. */
const isAtom = (s: string) => /^[A-Za-z0-9_]+$/.test(s);

/**
 * Reads one simple wrapper: layer function, LT, modifier combo (Meh/Hyper included) or Mod-Tap whose
 * argument is a single plain value. Nested wrappers, OSM, TD and anything else give null.
 */
export function parseWrapper(text: string): Wrapper | null {
  const call = splitCall(text);
  if (!call) return null;
  const { name, args } = call;
  if (layerFns.includes(name) && args.length === 1 && isAtom(args[0])) {
    return { fn: name, kind: 'layer', inner: args[0] };
  }
  if (name === 'LT' && args.length === 2 && isAtom(args[0]) && isAtom(args[1])) {
    return { fn: 'LT', kind: 'key', inner: args[1] };
  }
  if (args.length !== 1 || !isAtom(args[0])) return null;
  const mod = modFn(name);
  if (mod) return { fn: mod.fn, kind: 'key', inner: args[0] };
  const tap = tapFn(name);
  if (tap) return { fn: `${tap.fn}_T`, kind: 'key', inner: args[0] };
  return null;
}

/** The wrapper with its inner argument replaced (name and LT layer kept), or null. */
export function withInner(text: string, innerCode: string): string | null {
  if (!parseWrapper(text)) return null;
  const inner = innerCode.trim();
  if (checkKeycodeArg(inner)) return null;
  const call = splitCall(text)!;
  return call.name === 'LT' ? `LT(${call.args[0]},${inner})` : `${call.name}(${inner})`;
}

/** The part of a wrapper button needed to apply it (a WrapButton fits). */
export interface WrapperHead {
  fn: string;
  layer?: number; // LT n
}

/**
 * The keycode a wrapper button gives the selected key: it keeps the key's current inner value when
 * that fits (a key stays a key, a layer stays a layer), else starts with KC_NO / layer 0.
 */
export function applyWrapper(head: WrapperHead, current: string): string {
  const layerFn = layerFns.includes(head.fn);
  const cur = parseWrapper(current);
  const fits = cur !== null && cur.kind === (layerFn ? 'layer' : 'key');
  const inner = fits ? cur.inner : layerFn ? '0' : 'KC_NO';
  return head.fn === 'LT' ? `LT(${head.layer ?? 0},${inner})` : `${head.fn}(${inner})`;
}

/** The target in effect: inner only while the key is (still) a wrapper. */
export function resolveTarget(target: Target, current: string): Target {
  return target === 'inner' && parseWrapper(current) ? 'inner' : 'outer';
}

/**
 * The keycode to apply when `text` is chosen in the picker (or typed) on the selected key: with the
 * inner target of a key wrapper a plain key only replaces the inner key; anything else replaces
 * the whole keycode. `inner` tells which one happened.
 */
export function applyKeycode(current: string, target: Target, text: string): { text: string; inner: boolean } {
  const t = text.trim();
  const w = parseWrapper(current);
  if (target === 'inner' && w?.kind === 'key' && isAtom(t)) {
    const out = withInner(current, t);
    if (out) return { text: out, inner: true };
  }
  return { text: t, inner: false };
}

/** What the inner box of a key shows: N/A for KC_NO, the key label, or the layer as it is. */
export function innerLabel(inner: string, kind: 'key' | 'layer'): string {
  if (kind === 'layer') return inner;
  const main = describeKey(inner).main;
  return main === '' ? 'N/A' : main;
}

export interface WrapperView {
  top: string; // small function name drawn above the inner box
  inner: string;
  kind: 'key' | 'layer';
}

/** How the virtual keyboard draws a wrapper key, or null for keys without an inner box. */
export function wrapperView(text: string): WrapperView | null {
  const w = parseWrapper(text);
  if (!w) return null;
  let top = w.fn;
  if (w.fn === 'LT') top = `LT ${splitCall(text)!.args[0]}`;
  else if (w.fn.endsWith('_T')) top = `${tapFn(w.fn)?.label}_T`;
  else if (modFn(w.fn)) top = modFn(w.fn)!.label;
  return { top, inner: innerLabel(w.inner, w.kind), kind: w.kind };
}

/** Whether a picker button is the one to highlight for the selected key and edit target. */
export function isHighlighted(b: Button, current: string, target: Target): boolean {
  const w = parseWrapper(current);
  if (target === 'inner' && w?.kind === 'key') return b.kind === 'plain' && isCurrent(b, w.inner);
  return isCurrent(b, current);
}
