import { describe, expect, it } from 'vitest';
import { langKind } from './editorLang';

describe('langKind', () => {
  it('uses C++ for C sources and headers', () => {
    expect(langKind('keymap.c')).toBe('cpp');
    expect(langKind('config.h')).toBe('cpp');
  });

  it('uses the shell/makefile mode for rules.mk', () => {
    expect(langKind('rules.mk')).toBe('shell');
    expect(langKind('Makefile')).toBe('shell');
  });

  it('falls back to plain text', () => {
    expect(langKind('readme.md')).toBe('plain');
    expect(langKind('')).toBe('plain');
  });
});
