// QMK-Configurator-like keycode picker: tabs of titled sections of buttons, how a button turns
// into keycode text, which button matches the selected key, and the search filter.
import { checkExpression, checkKeycodeArg, checkLayer, innerKey } from './compose';
import {
  ansiSections, appSections, isoSections, layerFns, lightingSections, modFn, modFns, oneShotMods,
  plainMods, quantumTop, specialActions, tapFn, type Keycode, type KeySection,
} from './keycodes';
import { splitCall } from './labels';

/** Applies `code` as it is. */
export interface PlainButton {
  kind: 'plain';
  id: string; // = code
  code: string;
  label: string;
  title: string; // tooltip: code and description
  aliases: string[];
}

/** Applies a keycode built from the button's function and the parameter typed under it. */
export interface ParamButton {
  kind: 'param';
  id: string;
  family: 'layer' | 'lt' | 'mod' | 'modtap' | 'td' | 'any';
  fn: string; // MO, LT, LCTL, LCTL_T, TD ('' for Any)
  layer?: number; // LT n: the fixed layer
  input: 'layer' | 'keycode' | 'text'; // kind of parameter box shown under the label
  hint: string; // placeholder of the parameter box
  label: string;
  title: string;
}

export type Button = PlainButton | ParamButton;

export interface Section {
  name: string; // '' = untitled
  buttons: Button[];
  warning?: string; // one-line caveat shown as a warning icon
}

export interface Tab {
  id: string;
  name: string;
  sections: Section[];
}

export type Built = { ok: true; text: string } | { ok: false; error: string };

// ------------------------------------------------------------------------------------- building

const plain = (key: Keycode): PlainButton => ({
  kind: 'plain',
  id: key.code,
  code: key.code,
  label: key.label,
  title: `${key.code} — ${key.title ?? key.label}`,
  aliases: key.aliases ?? [],
});

const fromSections = (sections: KeySection[]): Section[] =>
  sections.map((s) => ({ name: s.name, warning: s.warning, buttons: s.keys.map(plain) }));

const layerFnInfo: Record<string, string> = {
  MO: 'Momentarily turn on layer when pressed',
  TG: 'Toggle layer on or off',
  TO: 'Turn on layer and turn off all other layers, except the default layer',
  TT: 'Acts like MO when held; tapped repeatedly it toggles layer on',
  DF: 'Set the base (default) layer until the keyboard loses power',
  PDF: 'Set the base (default) layer in EEPROM',
  OSL: 'Switch to layer for one keypress',
};

const layerButtons: ParamButton[] = layerFns.map((fn) => ({
  kind: 'param',
  id: fn,
  family: 'layer',
  fn,
  input: 'layer',
  hint: 'layer',
  label: fn,
  title: `${fn}(layer) — ${layerFnInfo[fn]}`,
}));

const ltButtons: ParamButton[] = Array.from({ length: 16 }, (_, n) => ({
  kind: 'param',
  id: `LT${n}`,
  family: 'lt',
  fn: 'LT',
  layer: n,
  input: 'keycode',
  hint: 'kc',
  label: `LT ${n}`,
  title: `LT(${n}, kc) — Turn on layer ${n} when held, kc when tapped`,
}));

const wrapperButtons: ParamButton[] = modFns.map((m) => ({
  kind: 'param',
  id: m.fn,
  family: 'mod',
  fn: m.fn,
  input: 'keycode',
  hint: 'kc',
  label: m.label,
  title: `${m.fn}(kc) — Hold ${m.held} and press kc`,
}));

const modTapButtons: ParamButton[] = modFns.map((m) => ({
  kind: 'param',
  id: `${m.fn}_T`,
  family: 'modtap',
  fn: `${m.fn}_T`,
  input: 'keycode',
  hint: 'kc',
  label: `${m.label}_T`,
  title: `${m.fn}_T(kc) — ${m.held} when held, kc when tapped`,
}));

const tdButton: ParamButton = {
  kind: 'param',
  id: 'TD',
  family: 'td',
  fn: 'TD',
  input: 'text',
  hint: 'name',
  label: 'TD',
  title: 'TD(name) — Tap dance: the action defined for name in your keymap',
};

const anyButton: ParamButton = {
  kind: 'param',
  id: 'ANY',
  family: 'any',
  fn: '',
  input: 'text',
  hint: '...',
  label: 'Any',
  title: 'Any — Apply the text you type under the button as it is',
};

const layerWarning =
  'MO, TT and LT only work if this key is KC_TRNS on the layers above the target layer. LT: layers 0-15 and a basic keycode only.';
const modWarning =
  'Mod-Tap: the key must be a basic keycode (no LCTL() or KC_TILD), and one right-hand modifier makes all its modifiers right-hand.';
const oneShotWarning =
  'When One Shot keys are turned off (OS_OFF) OSM acts as a normal modifier; five quick taps lock the key (ONESHOT_TAP_TOGGLE).';

export const tabs: Tab[] = [
  { id: 'ansi', name: 'ANSI', sections: fromSections(ansiSections) },
  { id: 'iso', name: 'ISO/JIS', sections: fromSections(isoSections) },
  {
    id: 'quantum',
    name: 'Quantum',
    sections: [
      { name: '', buttons: [...quantumTop.map(plain), anyButton] },
      { name: 'Layer and Layer Tap functions', warning: layerWarning, buttons: [...layerButtons, ...ltButtons] },
      {
        name: 'Mod key combinations and Mod-Tap keys',
        warning: modWarning,
        buttons: [...wrapperButtons, ...modTapButtons, ...plainMods.map(plain)],
      },
      { name: 'One-Shot Mod keys', warning: oneShotWarning, buttons: oneShotMods.map(plain) },
      { name: 'Special action keys', buttons: specialActions.map(plain) },
      { name: 'Tap Dance', buttons: [tdButton] },
    ],
  },
  { id: 'lighting', name: 'Lighting', sections: fromSections(lightingSections) },
  { id: 'app', name: 'App, Media and Mouse', sections: fromSections(appSections) },
];

/** The keycode text a button applies with the given parameter, or why it cannot. */
export function build(b: Button, param: string): Built {
  if (b.kind === 'plain') return { ok: true, text: b.code };
  const p = param.trim();
  const fail = (error: string): Built => ({ ok: false, error });
  switch (b.family) {
    case 'layer': {
      const e = checkLayer(p);
      return e ? fail(e) : { ok: true, text: `${b.fn}(${Number(p)})` };
    }
    case 'any': {
      const e = checkExpression(p);
      return e ? fail(e) : { ok: true, text: p };
    }
    case 'td': {
      if (!p) return fail('The tap dance name is empty.');
      const e = checkKeycodeArg(p);
      return e ? fail(e) : { ok: true, text: `TD(${p})` };
    }
    case 'lt': {
      const e = checkKeycodeArg(p);
      return e ? fail(e) : { ok: true, text: `LT(${b.layer},${p})` };
    }
    default: {
      const e = checkKeycodeArg(p);
      return e ? fail(e) : { ok: true, text: `${b.fn}(${p})` };
    }
  }
}

// ------------------------------------------------------------------------ highlight and defaults

/** Whether the selected key's keycode is what this button applies (the parameter may differ). */
export function isCurrent(b: Button, current: string): boolean {
  const t = current.trim();
  if (b.kind === 'plain') return t === b.code || b.aliases.includes(t);
  const call = splitCall(t);
  if (!call) return false;
  switch (b.family) {
    case 'layer':
      return call.name === b.fn && call.args.length === 1;
    case 'lt':
      return call.name === 'LT' && call.args.length === 2 && call.args[0] === String(b.layer);
    case 'mod':
      return call.args.length === 1 && modFn(call.name)?.fn === b.fn;
    case 'modtap': {
      const m = tapFn(call.name);
      return !!m && call.args.length === 1 && `${m.fn}_T` === b.fn;
    }
    case 'td':
      return call.name === 'TD' && call.args.length === 1;
    default:
      return false;
  }
}

const isLayerNumber = (s: string) => /^\d+$/.test(s);

/** The parameter a button starts with for the selected key. */
export function defaultParam(b: Button, current: string): string {
  if (b.kind === 'plain') return '';
  const call = splitCall(current);
  switch (b.family) {
    case 'layer':
      if (call && layerFns.includes(call.name) && call.args.length === 1 && isLayerNumber(call.args[0])) return call.args[0];
      if (call && call.name === 'LT' && call.args.length === 2 && isLayerNumber(call.args[0])) return call.args[0];
      return '0';
    case 'td':
      return call && call.name === 'TD' && call.args.length === 1 ? call.args[0] : '';
    case 'any':
      return '';
    default:
      return innerKey(current) ?? 'KC_NO';
  }
}

// ------------------------------------------------------------------------------------- search

export interface SearchHit {
  tab: string;
  section: string;
  buttons: Button[];
}

const haystack = (b: Button): string =>
  (b.kind === 'plain' ? `${b.code} ${b.label} ${b.title} ${b.aliases.join(' ')}` : `${b.fn} ${b.label} ${b.title}`).toLowerCase();

/** Buttons of every tab whose code, label, title or alias contains the query, grouped by section. */
export function search(query: string): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SearchHit[] = [];
  for (const t of tabs) {
    for (const s of t.sections) {
      const buttons = s.buttons.filter((b) => haystack(b).includes(q));
      if (buttons.length) hits.push({ tab: t.name, section: s.name, buttons });
    }
  }
  return hits;
}
