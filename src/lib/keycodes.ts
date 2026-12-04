// Keycode catalog (QMK docs: https://docs.qmk.fm/keycodes) shared by the palette, the key labels,
// autocomplete and the "press a key" capture. Plain keys only; parameterised ones are in palette.ts.

export interface Keycode {
  code: string; // QMK name used when applying the key, e.g. KC_A
  label: string; // short text drawn on the palette button
  title?: string; // longer description for tooltips and search
  short?: string; // text for the virtual keyboard when `label` is too long to fit a keycap
  aliases?: string[]; // other valid spellings (full names, deprecated names) for lookup and highlight
}

export interface KeySection {
  name: string;
  keys: Keycode[];
  warning?: string;
}

const k = (code: string, label: string, title?: string, aliases?: string[]): Keycode => ({
  code,
  label,
  title,
  aliases,
});
const many = (codes: string[][]): Keycode[] => codes.map(([c, l, t, ...a]) => k(c, l, t || undefined, a));

// ---------------------------------------------------------------------------------------- ANSI

const letters: Keycode[] = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((c) => k(`KC_${c}`, c));
const digits: Keycode[] = [..."1234567890"].map((c) => k(`KC_${c}`, c));
const fkeys: Keycode[] = Array.from({ length: 24 }, (_, i) => k(`KC_F${i + 1}`, `F${i + 1}`));

export const ansiSections: KeySection[] = [
  {
    name: 'Basic',
    keys: [
      ...letters,
      ...digits,
      ...many([
        ['KC_ESC', 'Esc', 'Escape', 'KC_ESCAPE'],
        ['KC_TAB', 'Tab', ''],
        ['KC_ENT', 'Enter', 'Return (Enter)', 'KC_ENTER'],
        ['KC_SPC', 'Space', 'Spacebar', 'KC_SPACE'],
        ['KC_BSPC', 'Bksp', 'Delete (Backspace)', 'KC_BACKSPACE'],
        ['KC_MINS', '-', '- and _', 'KC_MINUS'],
        ['KC_EQL', '=', '= and +', 'KC_EQUAL'],
        ['KC_LBRC', '[', '[ and {', 'KC_LEFT_BRACKET'],
        ['KC_RBRC', ']', '] and }', 'KC_RIGHT_BRACKET'],
        ['KC_BSLS', '\\', '\\ and |', 'KC_BACKSLASH'],
        ['KC_SCLN', ';', '; and :', 'KC_SEMICOLON'],
        ['KC_QUOT', "'", "' and \"", 'KC_QUOTE'],
        ['KC_GRV', '`', '` and ~', 'KC_GRAVE'],
        ['KC_COMM', ',', ', and <', 'KC_COMMA'],
        ['KC_DOT', '.', '. and >'],
        ['KC_SLSH', '/', '/ and ?', 'KC_SLASH'],
      ]),
    ],
  },
  { name: 'Function', keys: fkeys },
  {
    name: 'Navigation',
    keys: many([
      ['KC_UP', '↑', 'Up arrow'],
      ['KC_DOWN', '↓', 'Down arrow'],
      ['KC_LEFT', '←', 'Left arrow'],
      ['KC_RGHT', '→', 'Right arrow', 'KC_RIGHT'],
      ['KC_HOME', 'Home', ''],
      ['KC_END', 'End', ''],
      ['KC_PGUP', 'PgUp', 'Page Up', 'KC_PAGE_UP'],
      ['KC_PGDN', 'PgDn', 'Page Down', 'KC_PAGE_DOWN'],
      ['KC_INS', 'Ins', 'Insert', 'KC_INSERT'],
      ['KC_DEL', 'Del', 'Forward Delete', 'KC_DELETE'],
      ['KC_PSCR', 'PrtSc', 'Print Screen', 'KC_PRINT_SCREEN'],
      ['KC_PAUS', 'Pause', 'Pause, Brightness Up (macOS)', 'KC_PAUSE', 'KC_BRK', 'KC_BRMU'],
      ['KC_APP', 'App', 'Application (Windows context menu key)', 'KC_APPLICATION'],
    ]),
  },
  {
    name: 'Editing',
    keys: many([
      ['KC_UNDO', 'Undo', ''],
      ['KC_CUT', 'Cut', ''],
      ['KC_COPY', 'Copy', ''],
      ['KC_PSTE', 'Paste', '', 'KC_PASTE'],
      ['KC_FIND', 'Find', ''],
    ]),
  },
  {
    name: 'Lock keys',
    keys: many([
      ['KC_CAPS', 'Caps', 'Caps Lock', 'KC_CAPS_LOCK'],
      ['KC_NUM', 'Num', 'Keypad Num Lock and Clear', 'KC_NUM_LOCK'],
      ['KC_SCRL', 'ScrLk', 'Scroll Lock, Brightness Down (macOS)', 'KC_SCROLL_LOCK', 'KC_BRMD'],
      ['KC_LCAP', 'LCaps', 'Locking Caps Lock', 'KC_LOCKING_CAPS_LOCK'],
      ['KC_LNUM', 'LNum', 'Locking Num Lock', 'KC_LOCKING_NUM_LOCK'],
      ['KC_LSCR', 'LScrl', 'Locking Scroll Lock', 'KC_LOCKING_SCROLL_LOCK'],
    ]),
  },
  {
    name: 'Modifiers',
    keys: many([
      ['KC_LCTL', 'L Ctrl', 'Left Control', 'KC_LEFT_CTRL'],
      ['KC_LSFT', 'L Shift', 'Left Shift', 'KC_LEFT_SHIFT'],
      ['KC_LALT', 'L Alt', 'Left Alt (Option)', 'KC_LEFT_ALT', 'KC_LOPT'],
      ['KC_LGUI', 'L GUI', 'Left GUI (Windows/Command/Super key)', 'KC_LEFT_GUI', 'KC_LCMD', 'KC_LWIN'],
      ['KC_RCTL', 'R Ctrl', 'Right Control', 'KC_RIGHT_CTRL'],
      ['KC_RSFT', 'R Shift', 'Right Shift', 'KC_RIGHT_SHIFT'],
      ['KC_RALT', 'R Alt', 'Right Alt (Option/AltGr)', 'KC_RIGHT_ALT', 'KC_ROPT', 'KC_ALGR'],
      ['KC_RGUI', 'R GUI', 'Right GUI (Windows/Command/Super key)', 'KC_RIGHT_GUI', 'KC_RCMD', 'KC_RWIN'],
    ]),
  },
  {
    name: 'Numpad',
    keys: [
      ...[..."1234567890"].map((c) => k(`KC_P${c}`, `P${c}`, `Keypad ${c}`, [`KC_KP_${c}`])),
      ...many([
        ['KC_PPLS', 'P+', 'Keypad +', 'KC_KP_PLUS'],
        ['KC_PMNS', 'P-', 'Keypad -', 'KC_KP_MINUS'],
        ['KC_PAST', 'P*', 'Keypad *', 'KC_KP_ASTERISK'],
        ['KC_PSLS', 'P/', 'Keypad /', 'KC_KP_SLASH'],
        ['KC_PDOT', 'P.', 'Keypad . and Delete', 'KC_KP_DOT'],
        ['KC_PCMM', 'P,', 'Keypad ,', 'KC_KP_COMMA'],
        ['KC_PEQL', 'P=', 'Keypad =', 'KC_KP_EQUAL'],
        ['KC_PENT', 'PEnt', 'Keypad Enter', 'KC_KP_ENTER'],
      ]),
    ],
  },
  {
    name: 'Shifted symbols',
    keys: many([
      ['KC_TILD', '~', 'Tilde', 'KC_TILDE'],
      ['KC_EXLM', '!', 'Exclamation mark', 'KC_EXCLAIM'],
      ['KC_AT', '@', ''],
      ['KC_HASH', '#', ''],
      ['KC_DLR', '$', 'Dollar', 'KC_DOLLAR'],
      ['KC_PERC', '%', 'Percent', 'KC_PERCENT'],
      ['KC_CIRC', '^', 'Circumflex', 'KC_CIRCUMFLEX'],
      ['KC_AMPR', '&', 'Ampersand', 'KC_AMPERSAND'],
      ['KC_ASTR', '*', 'Asterisk', 'KC_ASTERISK'],
      ['KC_LPRN', '(', 'Left parenthesis', 'KC_LEFT_PAREN'],
      ['KC_RPRN', ')', 'Right parenthesis', 'KC_RIGHT_PAREN'],
      ['KC_UNDS', '_', 'Underscore', 'KC_UNDERSCORE'],
      ['KC_PLUS', '+', 'Plus'],
      ['KC_LCBR', '{', 'Left curly brace', 'KC_LEFT_CURLY_BRACE'],
      ['KC_RCBR', '}', 'Right curly brace', 'KC_RIGHT_CURLY_BRACE'],
      ['KC_PIPE', '|', 'Pipe'],
      ['KC_COLN', ':', 'Colon', 'KC_COLON'],
      ['KC_DQUO', '"', 'Double quote', 'KC_DOUBLE_QUOTE', 'KC_DQT'],
      ['KC_LT', '<', 'Left angle bracket', 'KC_LEFT_ANGLE_BRACKET', 'KC_LABK'],
      ['KC_GT', '>', 'Right angle bracket', 'KC_RIGHT_ANGLE_BRACKET', 'KC_RABK'],
      ['KC_QUES', '?', 'Question mark', 'KC_QUESTION'],
    ]),
  },
];

// ------------------------------------------------------------------------------------ ISO / JIS

export const isoSections: KeySection[] = [
  {
    name: 'ISO',
    keys: many([
      ['KC_NUHS', 'ISO #', 'Non-US # and ~', 'KC_NONUS_HASH'],
      ['KC_NUBS', 'ISO \\', 'Non-US \\ and |', 'KC_NONUS_BACKSLASH'],
    ]),
  },
  {
    name: 'International (JIS)',
    keys: many([
      ['KC_INT1', 'Int1', 'JIS \\ and _', 'KC_INTERNATIONAL_1'],
      ['KC_INT2', 'Int2', 'JIS Katakana/Hiragana', 'KC_INTERNATIONAL_2'],
      ['KC_INT3', 'Int3', 'JIS ¥ and |', 'KC_INTERNATIONAL_3'],
      ['KC_INT4', 'Int4', 'JIS Henkan', 'KC_INTERNATIONAL_4'],
      ['KC_INT5', 'Int5', 'JIS Muhenkan', 'KC_INTERNATIONAL_5'],
      ['KC_INT6', 'Int6', 'JIS Numpad ,', 'KC_INTERNATIONAL_6'],
      ['KC_INT7', 'Int7', 'International 7', 'KC_INTERNATIONAL_7'],
      ['KC_INT8', 'Int8', 'International 8', 'KC_INTERNATIONAL_8'],
      ['KC_INT9', 'Int9', 'International 9', 'KC_INTERNATIONAL_9'],
    ]),
  },
  {
    name: 'Language',
    keys: many([
      ['KC_LNG1', 'Lng1', 'Hangul/English', 'KC_LANGUAGE_1'],
      ['KC_LNG2', 'Lng2', 'Hanja', 'KC_LANGUAGE_2'],
      ['KC_LNG3', 'Lng3', 'JIS Katakana', 'KC_LANGUAGE_3'],
      ['KC_LNG4', 'Lng4', 'JIS Hiragana', 'KC_LANGUAGE_4'],
      ['KC_LNG5', 'Lng5', 'JIS Zenkaku/Hankaku', 'KC_LANGUAGE_5'],
      ['KC_LNG6', 'Lng6', 'Language 6', 'KC_LANGUAGE_6'],
      ['KC_LNG7', 'Lng7', 'Language 7', 'KC_LANGUAGE_7'],
      ['KC_LNG8', 'Lng8', 'Language 8', 'KC_LANGUAGE_8'],
      ['KC_LNG9', 'Lng9', 'Language 9', 'KC_LANGUAGE_9'],
    ]),
  },
];

// -------------------------------------------------------------------------------------- Quantum

/** Top row of the Quantum tab (the parameterised "Any" button is added by palette.ts). */
export const quantumTop: Keycode[] = [
  k('KC_NO', 'N/A', 'No key (ignore this key)', ['XXXXXXX']),
  k('KC_TRNS', '▽', 'Transparent (use the next lowest non-transparent key)', ['KC_TRANSPARENT', '_______']),
  k('QK_BOOT', 'Boot', 'Put the keyboard into bootloader mode for flashing', ['QK_BOOTLOADER']),
  k('QK_REBOOT', 'Reboot', 'Reset the keyboard (does not load the bootloader)', ['QK_RBT']),
  k('DB_TOGG', 'Debug', 'Toggle debug mode', ['QK_DEBUG_TOGGLE']),
  { ...k('EE_CLR', 'Clear EEPROM', "Reinitialize the keyboard's EEPROM (persistent memory)", ['QK_CLEAR_EEPROM']), short: 'Clr EE' },
];

const modFull: Record<string, string> = {
  LCTL: 'Left Control', LSFT: 'Left Shift', LALT: 'Left Alt', LGUI: 'Left GUI',
  RCTL: 'Right Control', RSFT: 'Right Shift', RALT: 'Right Alt', RGUI: 'Right GUI',
};
const osmMods: [string, string][] = [
  ['LCTL', 'LCtl'], ['LSFT', 'LSft'], ['LALT', 'LAlt'], ['LGUI', 'LGUI'],
  ['RCTL', 'RCtl'], ['RSFT', 'RSft'], ['RALT', 'RAlt'], ['RGUI', 'RGUI'],
];

export const oneShotMods: Keycode[] = [
  ...osmMods.map(([m, l]) =>
    k(`OSM(MOD_${m})`, `OSM ${l}`, `Hold ${modFull[m]} for one keypress`, [`OS_${m}`]),
  ),
  k('OSM(MOD_MEH)', 'OSM Meh', 'Hold Left Control, Left Shift and Left Alt for one keypress', ['OS_MEH']),
  k('OSM(MOD_HYPR)', 'OSM Hyper', 'Hold Left Control, Left Shift, Left Alt and Left GUI for one keypress', ['OS_HYPR']),
  k('OS_TOGG', 'OS Toggle', 'Toggle One Shot keys status', ['QK_ONE_SHOT_TOGGLE']),
  k('OS_ON', 'OS On', 'Turn One Shot keys on', ['QK_ONE_SHOT_ON']),
  k('OS_OFF', 'OS Off', 'Turn One Shot keys off', ['QK_ONE_SHOT_OFF']),
];

export const specialActions: Keycode[] = [
  { ...k('QK_GESC', '`/~ Esc', 'Escape when pressed, ` when Shift or GUI are held', ['QK_GRAVE_ESCAPE']), short: 'GEsc' },
  k('SC_LSPO', 'LS/(', 'Left Shift when held, ( when tapped', ['QK_SPACE_CADET_LEFT_SHIFT_PARENTHESIS_OPEN', 'KC_LSPO']),
  k('SC_RSPC', 'RS/)', 'Right Shift when held, ) when tapped', ['QK_SPACE_CADET_RIGHT_SHIFT_PARENTHESIS_CLOSE', 'KC_RSPC']),
  k('SC_LCPO', 'LC/(', 'Left Control when held, ( when tapped', ['QK_SPACE_CADET_LEFT_CTRL_PARENTHESIS_OPEN', 'KC_LCPO']),
  k('SC_RCPC', 'RC/)', 'Right Control when held, ) when tapped', ['QK_SPACE_CADET_RIGHT_CTRL_PARENTHESIS_CLOSE', 'KC_RCPC']),
  k('SC_LAPO', 'LA/(', 'Left Alt when held, ( when tapped', ['QK_SPACE_CADET_LEFT_ALT_PARENTHESIS_OPEN', 'KC_LAPO']),
  k('SC_RAPC', 'RA/)', 'Right Alt when held, ) when tapped', ['QK_SPACE_CADET_RIGHT_ALT_PARENTHESIS_CLOSE', 'KC_RAPC']),
  k('SC_SENT', 'RS/Enter', 'Right Shift when held, Enter when tapped', ['QK_SPACE_CADET_RIGHT_SHIFT_ENTER', 'KC_SFTENT']),
  { ...k('CW_TOGG', 'Toggle CW', 'Toggle Caps Word', ['QK_CAPS_WORD_TOGGLE']), short: 'CW' },
  k('QK_REP', 'Repeat', 'Repeat the last pressed key', ['QK_REPEAT_KEY']),
  { ...k('QK_AREP', 'Alt Repeat', 'Perform the alternate of the last key', ['QK_ALT_REPEAT_KEY']), short: 'ARep' },
];

// -------------------------------------------------------------------------------------- Lighting

const ug = (n: string, label: string, title: string, long: string, legacy?: string) =>
  k(`UG_${n}`, label, title, [`QK_UNDERGLOW_${long}`, ...(legacy ? [legacy] : [])]);
const rm = (n: string, label: string, title: string, long: string) =>
  k(`RM_${n}`, label, title, [`QK_RGB_MATRIX_${long}`]);
const bl = (n: string, label: string, title: string, long: string) =>
  k(`BL_${n}`, label, title, [`QK_BACKLIGHT_${long}`]);

export const lightingSections: KeySection[] = [
  {
    name: 'RGB underglow',
    keys: [
      ug('TOGG', 'RGB', 'Toggle RGB lighting on or off', 'TOGGLE', 'RGB_TOG'),
      ug('NEXT', 'RGB+', 'Cycle through modes (reverse direction when Shift is held)', 'MODE_NEXT', 'RGB_MOD'),
      ug('PREV', 'RGB-', 'Cycle through modes in reverse (forward when Shift is held)', 'MODE_PREVIOUS', 'RGB_RMOD'),
      ug('HUEU', 'Hue+', 'Increase hue (decrease when Shift is held)', 'HUE_UP', 'RGB_HUI'),
      ug('HUED', 'Hue-', 'Decrease hue (increase when Shift is held)', 'HUE_DOWN', 'RGB_HUD'),
      ug('SATU', 'Sat+', 'Increase saturation (decrease when Shift is held)', 'SATURATION_UP', 'RGB_SAI'),
      ug('SATD', 'Sat-', 'Decrease saturation (increase when Shift is held)', 'SATURATION_DOWN', 'RGB_SAD'),
      ug('VALU', 'Val+', 'Increase value/brightness (decrease when Shift is held)', 'VALUE_UP', 'RGB_VAI'),
      ug('VALD', 'Val-', 'Decrease value/brightness (increase when Shift is held)', 'VALUE_DOWN', 'RGB_VAD'),
      ug('SPDU', 'Spd+', 'Increase effect speed (decrease when Shift is held)', 'SPEED_UP', 'RGB_SPI'),
      ug('SPDD', 'Spd-', 'Decrease effect speed (increase when Shift is held)', 'SPEED_DOWN', 'RGB_SPD'),
    ],
  },
  {
    name: 'RGB matrix',
    keys: [
      rm('ON', 'RM On', 'Turn on RGB Matrix', 'ON'),
      rm('OFF', 'RM Off', 'Turn off RGB Matrix', 'OFF'),
      rm('TOGG', 'RM Tog', 'Toggle RGB Matrix on or off', 'TOGGLE'),
      rm('NEXT', 'RM+', 'Cycle through animations', 'MODE_NEXT'),
      rm('PREV', 'RM-', 'Cycle through animations in reverse', 'MODE_PREVIOUS'),
      rm('HUEU', 'RM Hue+', 'Cycle through hue', 'HUE_UP'),
      rm('HUED', 'RM Hue-', 'Cycle through hue in reverse', 'HUE_DOWN'),
      rm('SATU', 'RM Sat+', 'Increase the saturation', 'SATURATION_UP'),
      rm('SATD', 'RM Sat-', 'Decrease the saturation', 'SATURATION_DOWN'),
      rm('VALU', 'RM Val+', 'Increase the brightness level', 'VALUE_UP'),
      rm('VALD', 'RM Val-', 'Decrease the brightness level', 'VALUE_DOWN'),
      rm('SPDU', 'RM Spd+', 'Increase the animation speed', 'SPEED_UP'),
      rm('SPDD', 'RM Spd-', 'Decrease the animation speed', 'SPEED_DOWN'),
    ],
  },
  {
    name: 'Backlight',
    keys: [
      bl('TOGG', 'BL', 'Turn the backlight on or off', 'TOGGLE'),
      bl('STEP', 'BL Step', 'Cycle through backlight levels', 'STEP'),
      bl('ON', 'BL On', 'Set the backlight to max brightness', 'ON'),
      bl('OFF', 'BL Off', 'Turn the backlight off', 'OFF'),
      bl('UP', 'BL+', 'Increase the backlight level', 'UP'),
      bl('DOWN', 'BL-', 'Decrease the backlight level', 'DOWN'),
      bl('BRTG', 'BL Breath', 'Toggle backlight breathing', 'TOGGLE_BREATHING'),
    ],
  },
];

// ------------------------------------------------------------------------ App, Media and Mouse

export const appSections: KeySection[] = [
  {
    name: 'Media',
    keys: many([
      ['KC_MUTE', 'Mute', 'Mute', 'KC_AUDIO_MUTE'],
      ['KC_VOLU', 'Vol+', 'Volume Up', 'KC_AUDIO_VOL_UP'],
      ['KC_VOLD', 'Vol-', 'Volume Down', 'KC_AUDIO_VOL_DOWN'],
      ['KC_MPLY', '▶❙❙', 'Play/Pause Track', 'KC_MEDIA_PLAY_PAUSE'],
      ['KC_MSTP', '■', 'Stop Track', 'KC_MEDIA_STOP'],
      ['KC_MNXT', '⏭', 'Next Track', 'KC_MEDIA_NEXT_TRACK'],
      ['KC_MPRV', '⏮', 'Previous Track', 'KC_MEDIA_PREV_TRACK'],
      ['KC_MFFD', 'FF', 'Fast Forward', 'KC_MEDIA_FAST_FORWARD'],
      ['KC_MRWD', 'Rew', 'Rewind', 'KC_MEDIA_REWIND'],
      ['KC_MSEL', 'Player', 'Launch Media Player', 'KC_MEDIA_SELECT'],
      ['KC_EJCT', 'Eject', 'Eject', 'KC_MEDIA_EJECT'],
      ['KC_BRIU', 'Bri+', 'Brightness Up', 'KC_BRIGHTNESS_UP'],
      ['KC_BRID', 'Bri-', 'Brightness Down', 'KC_BRIGHTNESS_DOWN'],
    ]),
  },
  {
    name: 'Applications and browser',
    keys: many([
      ['KC_MAIL', 'Mail', 'Launch Mail'],
      ['KC_CALC', 'Calc', 'Launch Calculator', 'KC_CALCULATOR'],
      ['KC_MYCM', 'MyPC', 'Launch My Computer', 'KC_MY_COMPUTER'],
      ['KC_WSCH', 'Search', 'Browser Search', 'KC_WWW_SEARCH'],
      ['KC_WHOM', 'Home', 'Browser Home', 'KC_WWW_HOME'],
      ['KC_WBAK', 'Back', 'Browser Back', 'KC_WWW_BACK'],
      ['KC_WFWD', 'Fwd', 'Browser Forward', 'KC_WWW_FORWARD'],
      ['KC_WSTP', 'Stop', 'Browser Stop', 'KC_WWW_STOP'],
      ['KC_WREF', 'Refresh', 'Browser Refresh', 'KC_WWW_REFRESH'],
      ['KC_WFAV', 'Favs', 'Browser Favorites', 'KC_WWW_FAVORITES'],
      ['KC_CPNL', 'Ctl Panel', 'Open Control Panel', 'KC_CONTROL_PANEL'],
      ['KC_ASST', 'Assist', 'Launch Assistant', 'KC_ASSISTANT'],
      ['KC_MCTL', 'Mission', 'Open Mission Control', 'KC_MISSION_CONTROL'],
      ['KC_LPAD', 'Launchpad', 'Open Launchpad', 'KC_LAUNCHPAD'],
    ]),
  },
  {
    name: 'System',
    keys: many([
      ['KC_PWR', 'Power', 'System Power Down', 'KC_SYSTEM_POWER'],
      ['KC_SLEP', 'Sleep', 'System Sleep', 'KC_SYSTEM_SLEEP'],
      ['KC_WAKE', 'Wake', 'System Wake', 'KC_SYSTEM_WAKE'],
    ]),
  },
  {
    name: 'Mouse keys',
    keys: [
      ...many([
        ['MS_UP', 'M↑', 'Mouse cursor up', 'QK_MOUSE_CURSOR_UP', 'KC_MS_UP', 'KC_MS_U'],
        ['MS_DOWN', 'M↓', 'Mouse cursor down', 'QK_MOUSE_CURSOR_DOWN', 'KC_MS_DOWN', 'KC_MS_D'],
        ['MS_LEFT', 'M←', 'Mouse cursor left', 'QK_MOUSE_CURSOR_LEFT', 'KC_MS_LEFT', 'KC_MS_L'],
        ['MS_RGHT', 'M→', 'Mouse cursor right', 'QK_MOUSE_CURSOR_RIGHT', 'KC_MS_RIGHT', 'KC_MS_R'],
      ]),
      ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
        k(`MS_BTN${n}`, `Btn${n}`, `Mouse button ${n}`, [`QK_MOUSE_BUTTON_${n}`, `KC_MS_BTN${n}`, `KC_BTN${n}`]),
      ),
      ...many([
        ['MS_WHLU', 'W↑', 'Mouse wheel up', 'QK_MOUSE_WHEEL_UP', 'KC_MS_WH_UP', 'KC_WH_U'],
        ['MS_WHLD', 'W↓', 'Mouse wheel down', 'QK_MOUSE_WHEEL_DOWN', 'KC_MS_WH_DOWN', 'KC_WH_D'],
        ['MS_WHLL', 'W←', 'Mouse wheel left', 'QK_MOUSE_WHEEL_LEFT', 'KC_MS_WH_LEFT', 'KC_WH_L'],
        ['MS_WHLR', 'W→', 'Mouse wheel right', 'QK_MOUSE_WHEEL_RIGHT', 'KC_MS_WH_RIGHT', 'KC_WH_R'],
      ]),
      ...[0, 1, 2].map((n) =>
        k(`MS_ACL${n}`, `Acl${n}`, `Set mouse acceleration to ${n}`, [`QK_MOUSE_ACCELERATION_${n}`, `KC_MS_ACCEL${n}`, `KC_ACL${n}`]),
      ),
    ],
  },
];

// ------------------------------------------------------------------------------ modifier tables

export interface ModFn {
  fn: string; // canonical wrapper name, e.g. LCTL; the Mod-Tap form is `${fn}_T`
  label: string; // palette label, e.g. LCtl
  mods: string[]; // names drawn on the virtual keyboard
  held: string; // for tooltips, e.g. "Left Control and Left Shift"
  aliases: string[]; // other wrapper names (C, S, A, G, ...)
  tapAliases: string[]; // other Mod-Tap names (CTL_T, ...)
}

const single: Record<string, { fn: string; short: string; shown: string; name: string }> = {
  C: { fn: 'CTL', short: 'Ctl', shown: 'Ctrl', name: 'Control' },
  S: { fn: 'SFT', short: 'Sft', shown: 'Shift', name: 'Shift' },
  A: { fn: 'ALT', short: 'Alt', shown: 'Alt', name: 'Alt' },
  G: { fn: 'GUI', short: 'GUI', shown: 'GUI', name: 'GUI' },
};
const comboLetters = ['C', 'S', 'A', 'G', 'CS', 'CA', 'CG', 'SA', 'SG', 'AG', 'CSG', 'CAG', 'SAG'];
const wrapperAliases: Record<string, string[]> = {
  LCTL: ['C'], LSFT: ['S'], LALT: ['A', 'LOPT'], LGUI: ['G', 'LCMD', 'LWIN'],
  RALT: ['ROPT', 'ALGR'], RGUI: ['RCMD', 'RWIN'],
};
const tapAliasesOf: Record<string, string[]> = {
  LCTL: ['CTL_T'], LSFT: ['SFT_T'], LALT: ['ALT_T', 'LOPT_T', 'OPT_T'],
  LGUI: ['GUI_T', 'LCMD_T', 'LWIN_T', 'CMD_T', 'WIN_T'], RALT: ['ROPT_T', 'ALGR_T'], RGUI: ['RCMD_T', 'RWIN_T'],
};
const joinHeld = (parts: string[]) =>
  parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;

function sideFns(side: 'L' | 'R'): ModFn[] {
  const word = side === 'L' ? 'Left' : 'Right';
  const prefix = side === 'R' ? 'R ' : '';
  return comboLetters.map((letters) => {
    const parts = [...letters].map((c) => single[c]);
    const one = letters.length === 1;
    const fn = one ? `${side}${parts[0].fn}` : `${side}${letters}`;
    return {
      fn,
      label: one ? `${side}${parts[0].short}` : fn,
      mods: parts.map((p) => `${prefix}${p.shown}`),
      held: joinHeld(parts.map((p) => `${word} ${p.name}`)),
      aliases: wrapperAliases[fn] ?? [],
      tapAliases: tapAliasesOf[fn] ?? [],
    };
  });
}

export const modFns: ModFn[] = [
  ...sideFns('L'),
  ...sideFns('R'),
  {
    fn: 'MEH', label: 'Meh', mods: ['Ctrl', 'Shift', 'Alt'], held: 'Left Control, Left Shift and Left Alt',
    aliases: [], tapAliases: [],
  },
  {
    fn: 'HYPR', label: 'Hyper', mods: ['Hyper'], held: 'Left Control, Left Shift, Left Alt and Left GUI',
    aliases: [], tapAliases: [],
  },
];

const wrapperByName = new Map<string, ModFn>();
const tapByName = new Map<string, ModFn>();
for (const m of modFns) {
  for (const n of [m.fn, ...m.aliases]) wrapperByName.set(n, m);
  for (const n of [`${m.fn}_T`, ...m.tapAliases]) tapByName.set(n, m);
}

/** Modifier wrapper such as LCTL(kc) (aliases like C(kc) included), or undefined. */
export const modFn = (name: string): ModFn | undefined => wrapperByName.get(name);
/** Mod-Tap function such as LCTL_T(kc) (aliases like CTL_T(kc) included), or undefined. */
export const tapFn = (name: string): ModFn | undefined => tapByName.get(name);

export const layerFns = ['MO', 'TG', 'TO', 'TT', 'DF', 'PDF', 'OSL'];

// ---------------------------------------------------------------------------------------- lookup

/** Plain Meh / Hyper keys (the wrappers MEH(kc) / HYPR(kc) are parameterised). */
export const plainMods: Keycode[] = [
  { ...k('KC_MEH', 'Meh key', 'Left Control, Left Shift and Left Alt'), short: 'Meh' },
  { ...k('KC_HYPR', 'Hyper key', 'Left Control, Left Shift, Left Alt and Left GUI'), short: 'Hyper' },
];

const plainSections: KeySection[] = [
  ...ansiSections,
  ...isoSections,
  { name: '', keys: quantumTop },
  { name: '', keys: oneShotMods },
  { name: '', keys: specialActions },
  { name: '', keys: plainMods },
  ...lightingSections,
  ...appSections,
];

/** Every plain keycode known to the palette. */
export const allKeycodes: Keycode[] = plainSections.flatMap((s) => s.keys);

const byCode = new Map<string, Keycode>();
for (const key of allKeycodes) for (const c of [key.code, ...(key.aliases ?? [])]) if (!byCode.has(c)) byCode.set(c, key);

/** Finds a keycode by its name or any alias. */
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
