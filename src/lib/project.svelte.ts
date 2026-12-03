import { editKey, loadKeymap, parseKeymap, pickKeymapDir, readFile, setKeymapDir, writeFile, type KeyGeom, type Keymap } from './api';
import { isKeymapDirUnset } from './keymapDir';

export const FILES = ['keymap.c', 'rules.mk', 'config.h'] as const;
export type FileName = (typeof FILES)[number];

/** Shared editor state: the text of every file, what is on disk, and the parsed keymap. */
class Project {
  saved = $state<Record<string, string>>({});
  text = $state<Record<string, string>>({});
  keymap = $state<Keymap | null>(null);
  geometry = $state<KeyGeom[]>([]);
  loaded = $state(false);
  error = $state('');
  /** No keymap directory configured yet: the UI offers a folder picker. */
  needsSetup = $state(false);
  /** Why keymap.c currently cannot be parsed ('' when it can); `keymap` then keeps the last good parse. */
  parseError = $state('');
  private parseSeq = 0;

  dirty(name: string): boolean {
    return this.saved[name] !== this.text[name];
  }

  anyDirty(): boolean {
    return FILES.some((f) => this.dirty(f));
  }

  async load(): Promise<void> {
    try {
      const k = await loadKeymap();
      this.keymap = k.keymap;
      this.geometry = k.geometry;
      this.saved['keymap.c'] = this.text['keymap.c'] = k.source;
      for (const f of FILES.filter((f) => f !== 'keymap.c')) {
        this.saved[f] = this.text[f] = await readFile(f);
      }
      this.loaded = true;
      this.needsSetup = false;
      this.error = '';
    } catch (e) {
      this.needsSetup = isKeymapDirUnset(String(e));
      this.error = this.needsSetup ? '' : String(e);
    }
  }

  /** Lets the user pick the keymap directory, remembers it and loads it. */
  async chooseDir(): Promise<void> {
    try {
      const dir = await pickKeymapDir();
      if (!dir) return;
      await setKeymapDir(dir);
      await this.load();
    } catch (e) {
      this.needsSetup = false;
      this.error = String(e);
    }
  }

  /** Sets the text of a file; keymap.c is re-parsed, keeping the last good keymap if it no longer parses. */
  async setText(name: string, value: string): Promise<void> {
    this.text[name] = value;
    if (name !== 'keymap.c') return;
    const seq = ++this.parseSeq;
    try {
      const keymap = await parseKeymap(value);
      if (seq !== this.parseSeq) return;
      this.keymap = keymap;
      this.parseError = '';
    } catch (e) {
      if (seq !== this.parseSeq) return;
      this.parseError = String(e);
    }
  }

  /** Replaces one keycode in keymap.c. Returns an error message, or '' on success. */
  async applyKey(layer: number, key: number, keycode: string): Promise<string> {
    try {
      const [source, keymap] = await editKey(this.text['keymap.c'], layer, key, keycode);
      this.parseSeq++;
      this.text['keymap.c'] = source;
      this.keymap = keymap;
      this.parseError = '';
      return '';
    } catch (e) {
      return String(e);
    }
  }

  async save(name: string): Promise<string> {
    try {
      await writeFile(name, this.text[name]);
      this.saved[name] = this.text[name];
      return '';
    } catch (e) {
      return String(e);
    }
  }

  async saveAll(): Promise<string> {
    for (const f of FILES.filter((f) => this.dirty(f))) {
      const err = await this.save(f);
      if (err) return err;
    }
    return '';
  }
}

export const project = new Project();
