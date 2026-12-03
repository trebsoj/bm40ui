import { listen } from '@tauri-apps/api/event';
import { qmkCancel, qmkCommand, qmkRun } from './api';
import { project } from './project.svelte';
import { classify, pushCapped, stripAnsi, type Mode, type Status } from './qmkStatus';

export const MAX_LINES = 5000;

export interface OutLine { text: string; stream: 'stdout' | 'stderr' }

/** Compile / flash job state, fed by the `qmk-output` and `qmk-done` events of the backend. */
class Qmk {
  lines = $state<OutLine[]>([]);
  running = $state(false);
  lastCode = $state<number | null>(null);
  lastMode = $state<Mode | null>(null);
  command = $state('');
  /** Problem that kept the job from starting or being cancelled ('' when none). */
  error = $state('');
  cancelled = $state(false);
  /** The panel has something to show. */
  visible = $state(false);
  open = $state(true);
  private ready: Promise<void> | null = null;

  status: Status | null = $derived(
    this.lastCode === null || this.lastMode === null
      ? null
      : classify(this.lastMode, this.lastCode, this.lines.map((l) => l.text)),
  );

  /** Registers the event listeners (once). */
  init(): Promise<void> {
    this.ready ??= (async () => {
      await listen<{ line: string; stream: 'stdout' | 'stderr' }>('qmk-output', (e) => {
        pushCapped(this.lines, { text: stripAnsi(e.payload.line), stream: e.payload.stream }, MAX_LINES);
      });
      await listen<{ code: number; mode: Mode }>('qmk-done', (e) => {
        this.lastCode = e.payload.code;
        this.lastMode = e.payload.mode;
        this.running = false;
      });
    })();
    return this.ready;
  }

  async run(mode: Mode): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.visible = true;
    this.open = true;
    this.error = '';
    this.cancelled = false;
    try {
      await this.init();
      // make reads the files from disk, so unsaved edits must be written first.
      const err = await project.saveAll();
      if (err) throw new Error(`not started, could not save: ${err}`);
      this.lines = [];
      this.lastCode = null;
      this.lastMode = null;
      this.command = await qmkCommand(mode);
      await qmkRun(mode);
    } catch (e) {
      this.running = false;
      this.error = e instanceof Error ? e.message : String(e);
    }
  }

  async cancel(): Promise<void> {
    this.cancelled = true;
    try {
      await qmkCancel();
    } catch (e) {
      this.error = String(e);
    }
  }
}

export const qmk = new Qmk();
