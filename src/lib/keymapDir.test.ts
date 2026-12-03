import { describe, expect, it } from 'vitest';
import { isKeymapDirUnset } from './keymapDir';

describe('isKeymapDirUnset', () => {
  it('recognises the backend "not configured" error', () => {
    expect(isKeymapDirUnset('keymap-dir-unset: set BM40UI_KEYMAP_DIR or choose the keymap folder')).toBe(true);
  });

  it('does not treat other errors as a missing configuration', () => {
    for (const e of ['', '/x/config.json: expected value', 'no layers', 'not a QMK keymap directory']) {
      expect(isKeymapDirUnset(e)).toBe(false);
    }
  });
});
