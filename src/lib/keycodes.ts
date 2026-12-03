// Keycode catalog for the palette, autocomplete and "press a key" capture.

export interface Keycode {
  code: string; // QMK name, e.g. KC_A
  label: string; // short text drawn on the key
  title?: string; // longer description for tooltips and search
}

export interface Category {
  name: string;
  keys: Keycode[];
}

const k = (code: string, label: string, title?: string): Keycode => ({ code, label, title });

const letters: Keycode[] = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((c) => k(`KC_${c}`, c));
const digits: Keycode[] = [..."1234567890"].map((c) => k(`KC_${c}`, c));
const fkeys: Keycode[] = Array.from({ length: 24 }, (_, i) => k(`KC_F${i + 1}`, `F${i + 1}`));

export const categories: Category[] = [
  {
    name: 'Basic',
    keys: [
      ...letters,
      ...digits,
      k('KC_ESC', 'Esc'),
      k('KC_TAB', 'Tab'),
      k('KC_ENT', 'Enter', 'Enter'),
      k('KC_SPC', 'Space'),
      k('KC_BSPC', 'Bksp', 'Backspace'),
      k('KC_DEL', 'Del', 'Delete'),
      k('KC_MINS', '-', 'Minus'),
      k('KC_EQL', '=', 'Equal'),
      k('KC_LBRC', '[', 'Left bracket'),
      k('KC_RBRC', ']', 'Right bracket'),
      k('KC_BSLS', '\\', 'Backslash'),
      k('KC_SCLN', ';', 'Semicolon'),
      k('KC_QUOT', "'", 'Quote'),
      k('KC_GRV', '`', 'Grave'),
      k('KC_COMM', ',', 'Comma'),
      k('KC_DOT', '.', 'Dot'),
      k('KC_SLSH', '/', 'Slash'),
      k('KC_CAPS', 'Caps', 'Caps Lock'),
      k('KC_PSCR', 'PrtSc', 'Print Screen'),
      k('KC_NO', '', 'No key (disabled)'),
      k('KC_TRNS', '▽', 'Transparent (falls through to the layer below)'),
    ],
  },
  { name: 'Function', keys: fkeys },
  {
    name: 'Navigation',
    keys: [
      k('KC_UP', '↑'),
      k('KC_DOWN', '↓'),
      k('KC_LEFT', '←'),
      k('KC_RGHT', '→', 'Right'),
      k('KC_HOME', 'Home'),
      k('KC_END', 'End'),
      k('KC_PGUP', 'PgUp'),
      k('KC_PGDN', 'PgDn'),
      k('KC_INS', 'Ins', 'Insert'),
    ],
  },
  {
    name: 'Modifiers',
    keys: [
      k('KC_LCTL', 'L Ctrl'),
      k('KC_LSFT', 'L Shift'),
      k('KC_LALT', 'L Alt'),
      k('KC_LGUI', 'L GUI'),
      k('KC_RCTL', 'R Ctrl'),
      k('KC_RSFT', 'R Shift'),
      k('KC_RALT', 'R Alt', 'Right Alt / AltGr'),
      k('KC_RGUI', 'R GUI'),
    ],
  },
  {
    name: 'Numpad',
    keys: [
      ...[..."1234567890"].map((c) => k(`KC_P${c}`, `P${c}`, `Keypad ${c}`)),
      k('KC_NUM', 'Num', 'Num Lock'),
      k('KC_PPLS', 'P+'),
      k('KC_PMNS', 'P-'),
      k('KC_PAST', 'P*'),
      k('KC_PSLS', 'P/'),
      k('KC_PDOT', 'P.'),
      k('KC_PCMM', 'P,'),
      k('KC_PEQL', 'P='),
    ],
  },
  {
    name: 'Shifted',
    keys: [
      k('KC_TILD', '~'),
      k('KC_EXLM', '!'),
      k('KC_AT', '@'),
      k('KC_HASH', '#'),
      k('KC_DLR', '$'),
      k('KC_PERC', '%'),
      k('KC_CIRC', '^'),
      k('KC_AMPR', '&'),
      k('KC_ASTR', '*'),
      k('KC_LPRN', '('),
      k('KC_RPRN', ')'),
      k('KC_UNDS', '_'),
      k('KC_PLUS', '+'),
      k('KC_LCBR', '{'),
      k('KC_RCBR', '}'),
      k('KC_PIPE', '|'),
      k('KC_COLN', ':'),
      k('KC_DQUO', '"'),
      k('KC_LT', '<'),
      k('KC_GT', '>'),
      k('KC_QUES', '?'),
    ],
  },
  {
    name: 'Media & Mouse',
    keys: [
      k('KC_MUTE', 'Mute'),
      k('KC_VOLU', 'Vol+'),
      k('KC_VOLD', 'Vol-'),
      k('KC_MPLY', '▶❙❙', 'Play/Pause'),
      k('KC_MSTP', '■', 'Media stop'),
      k('KC_MNXT', '⏭', 'Next track'),
      k('KC_MPRV', '⏮', 'Previous track'),
      k('KC_BRIU', 'Bri+', 'Brightness up'),
      k('KC_BRID', 'Bri-', 'Brightness down'),
      k('KC_MS_U', 'M↑', 'Mouse up'),
      k('KC_MS_D', 'M↓', 'Mouse down'),
      k('KC_MS_L', 'M←', 'Mouse left'),
      k('KC_MS_R', 'M→', 'Mouse right'),
      k('KC_WH_U', 'W↑', 'Wheel up'),
      k('KC_WH_D', 'W↓', 'Wheel down'),
      k('KC_WH_L', 'W←', 'Wheel left'),
      k('KC_WH_R', 'W→', 'Wheel right'),
    ],
  },
  {
    name: 'Lighting & Boot',
    keys: [
      k('RGB_TOG', 'RGB'),
      k('RGB_MOD', 'RGB+'),
      k('RGB_RMOD', 'RGB-'),
      k('RGB_HUI', 'Hue+'),
      k('RGB_HUD', 'Hue-'),
      k('RGB_SAI', 'Sat+'),
      k('RGB_SAD', 'Sat-'),
      k('RGB_VAI', 'Val+'),
      k('RGB_VAD', 'Val-'),
      k('BL_TOGG', 'BL'),
      k('QK_BOOT', 'Boot', 'Enter the bootloader'),
      k('DB_TOGG', 'Debug'),
    ],
  },
];

/** Wrappers that take one argument that is itself a keycode, e.g. LCTL(KC_C). */
export const modWrappers = ['LCTL', 'LSFT', 'LALT', 'LGUI', 'RCTL', 'RSFT', 'RALT', 'RGUI', 'LCA', 'MEH', 'HYPR'];
/** Mod-tap: MT-style keys written as LCTL_T(KC_A). */
export const modTaps = ['LCTL_T', 'LSFT_T', 'LALT_T', 'LGUI_T', 'RCTL_T', 'RSFT_T', 'RALT_T', 'RGUI_T'];

const byCode = new Map<string, Keycode>();
for (const c of categories) for (const key of c.keys) byCode.set(key.code, key);

export function lookup(code: string): Keycode | undefined {
  return byCode.get(code);
}

/** Physical key (KeyboardEvent.code) to QMK keycode, for the "press a key" mode. */
const physical: Record<string, string> = {
  Escape: 'KC_ESC', Tab: 'KC_TAB', Enter: 'KC_ENT', Space: 'KC_SPC', Backspace: 'KC_BSPC',
  Delete: 'KC_DEL', Minus: 'KC_MINS', Equal: 'KC_EQL', BracketLeft: 'KC_LBRC',
  BracketRight: 'KC_RBRC', Backslash: 'KC_BSLS', Semicolon: 'KC_SCLN', Quote: 'KC_QUOT',
  Backquote: 'KC_GRV', Comma: 'KC_COMM', Period: 'KC_DOT', Slash: 'KC_SLSH',
  CapsLock: 'KC_CAPS', PrintScreen: 'KC_PSCR', ArrowUp: 'KC_UP', ArrowDown: 'KC_DOWN',
  ArrowLeft: 'KC_LEFT', ArrowRight: 'KC_RGHT', Home: 'KC_HOME', End: 'KC_END',
  PageUp: 'KC_PGUP', PageDown: 'KC_PGDN', Insert: 'KC_INS', NumLock: 'KC_NUM',
  ControlLeft: 'KC_LCTL', ShiftLeft: 'KC_LSFT', AltLeft: 'KC_LALT', MetaLeft: 'KC_LGUI',
  ControlRight: 'KC_RCTL', ShiftRight: 'KC_RSFT', AltRight: 'KC_RALT', MetaRight: 'KC_RGUI',
  NumpadAdd: 'KC_PPLS', NumpadSubtract: 'KC_PMNS', NumpadMultiply: 'KC_PAST',
  NumpadDivide: 'KC_PSLS', NumpadDecimal: 'KC_PDOT', NumpadEnter: 'KC_PENT',
};

export function keycodeFromEvent(code: string): string | undefined {
  if (physical[code]) return physical[code];
  let m = /^Key([A-Z])$/.exec(code);
  if (m) return `KC_${m[1]}`;
  m = /^Digit(\d)$/.exec(code);
  if (m) return `KC_${m[1]}`;
  m = /^F(\d{1,2})$/.exec(code);
  if (m && +m[1] >= 1 && +m[1] <= 24) return `KC_F${m[1]}`;
  m = /^Numpad(\d)$/.exec(code);
  if (m) return `KC_P${m[1]}`;
  return undefined;
}

const modOf: Record<string, string> = {
  ControlLeft: 'LCTL', ShiftLeft: 'LSFT', AltLeft: 'LALT', MetaLeft: 'LGUI',
  ControlRight: 'RCTL', ShiftRight: 'RSFT', AltRight: 'RALT', MetaRight: 'RGUI',
};

export function isModifierCode(code: string): boolean {
  return code in modOf;
}

/** Wrap a base keycode with the held modifiers, e.g. [LCTL, LSFT] + KC_C -> LCTL(LSFT(KC_C)). */
export function composeWithMods(heldModCodes: string[], base: string): string {
  return heldModCodes
    .map((c) => modOf[c])
    .filter(Boolean)
    .reduceRight((inner, mod) => `${mod}(${inner})`, base);
}
