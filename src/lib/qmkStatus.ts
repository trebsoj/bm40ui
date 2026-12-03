export type Mode = 'compile' | 'flash';
export type StatusKind = 'ok' | 'failed' | 'quirk';
export interface Status { kind: StatusKind; text: string }

/**
 * Final status of a compile/flash run. dfu-programmer can make `make` exit with 254 after a
 * successful flash (the reset step fails), so flash + 254 + a `Success` line is not a failure.
 */
export function classify(mode: Mode, code: number, lines: string[]): Status {
  if (code === 0) return { kind: 'ok', text: mode === 'flash' ? 'Flashed OK' : 'Compiled OK' };
  if (mode === 'flash' && code === 254 && lines.some((l) => l.includes('Success'))) {
    return { kind: 'quirk', text: 'Flashed (exit 254 is the known dfu reset quirk)' };
  }
  return { kind: 'failed', text: `Failed (exit ${code})` };
}

/** Appends in place and drops the oldest lines beyond `cap`. */
export function pushCapped<T>(arr: T[], item: T, cap: number): void {
  arr.push(item);
  if (arr.length > cap) arr.splice(0, arr.length - cap);
}

/** Removes ANSI colour/style escape sequences (make and qmk print them even when piped). */
export function stripAnsi(s: string): string {
  return s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
}
