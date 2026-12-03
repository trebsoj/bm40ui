/** Prefix of the backend error returned when neither BM40UI_KEYMAP_DIR nor the saved config names a keymap directory. */
export const KEYMAP_DIR_UNSET = 'keymap-dir-unset';

export const isKeymapDirUnset = (error: string): boolean => error.startsWith(KEYMAP_DIR_UNSET);
