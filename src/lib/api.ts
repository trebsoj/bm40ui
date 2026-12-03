import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';

export interface KeySlot { text: string; start: number; end: number }
export interface Layer { label: string; layout: string; keys: KeySlot[] }
export interface Keymap { layers: Layer[] }
export interface KeyGeom { x: number; y: number; w: number; h: number }
export interface Loaded { source: string; keymap: Keymap; geometry: KeyGeom[] }

export const loadKeymap = () => invoke<Loaded>('load_keymap');
export const editKey = (source: string, layer: number, key: number, text: string) =>
  invoke<[string, Keymap]>('edit_key', { source, layer, key, text });
export const parseKeymap = (source: string) => invoke<Keymap>('parse_keymap', { source });
export const readFile = (name: string) => invoke<string>('read_file', { name });
export const writeFile = (name: string, content: string) => invoke<void>('write_file', { name, content });

export const setKeymapDir = (path: string) => invoke<void>('set_keymap_dir', { path });
/** Folder picker; resolves to the chosen directory or null when cancelled. */
export const pickKeymapDir = async (): Promise<string | null> => {
  const dir = await open({ directory: true, title: 'Choose the QMK keymap folder' });
  return typeof dir === 'string' ? dir : null;
};

export const qmkCommand = (mode: string) => invoke<string>('qmk_command', { mode });
export const qmkRun = (mode: string) => invoke<void>('qmk_run', { mode });
export const qmkCancel = () => invoke<void>('qmk_cancel');
