import { describe, expect, it } from 'vitest';
import { classify, pushCapped, stripAnsi } from './qmkStatus';

describe('classify', () => {
  it('code 0 is ok for both modes', () => {
    expect(classify('compile', 0, [])).toEqual({ kind: 'ok', text: 'Compiled OK' });
    expect(classify('flash', 0, [])).toEqual({ kind: 'ok', text: 'Flashed OK' });
  });

  it('any other code is a failure showing the exit code', () => {
    expect(classify('compile', 2, [])).toEqual({ kind: 'failed', text: 'Failed (exit 2)' });
    expect(classify('flash', 1, ['Success'])).toEqual({ kind: 'failed', text: 'Failed (exit 1)' });
    expect(classify('compile', -1, [])).toEqual({ kind: 'failed', text: 'Failed (exit -1)' });
  });

  it('flash with exit 254 and a Success line is the known dfu reset quirk', () => {
    expect(classify('flash', 254, ['Erasing flash...  Success', 'Validating...  Success'])).toEqual({
      kind: 'quirk',
      text: 'Flashed (exit 254 is the known dfu reset quirk)',
    });
  });

  it('the quirk needs flash mode, code 254 and a Success line', () => {
    expect(classify('flash', 254, ['nothing here']).kind).toBe('failed');
    expect(classify('compile', 254, ['Success']).kind).toBe('failed');
    expect(classify('flash', 253, ['Success']).kind).toBe('failed');
  });
});

describe('pushCapped', () => {
  it('appends in place and keeps only the newest lines', () => {
    const a = ['a', 'b'];
    pushCapped(a, 'c', 3);
    expect(a).toEqual(['a', 'b', 'c']);
    pushCapped(a, 'd', 3);
    expect(a).toEqual(['b', 'c', 'd']);
  });
});

describe('stripAnsi', () => {
  it('removes colour/bold escape sequences from make output', () => {
    expect(stripAnsi('Making \x1b[1mkprepublic/bm40hsrgb/rev1\x1b[0m with keymap')).toBe('Making kprepublic/bm40hsrgb/rev1 with keymap');
    expect(stripAnsi('size ok                 \x1b[32;01m[OK]\x1b[0m')).toBe('size ok                 [OK]');
  });
  it('leaves plain text alone', () => {
    expect(stripAnsi('plain [OK] text')).toBe('plain [OK] text');
  });
});
