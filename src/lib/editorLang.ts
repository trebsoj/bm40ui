/** Which syntax highlighting a project file gets in the code editor. */
export type LangKind = 'cpp' | 'shell' | 'plain';

export function langKind(name: string): LangKind {
  const lower = name.toLowerCase();
  if (lower.endsWith('.mk') || lower === 'makefile') return 'shell';
  if (/\.(c|h|cc|cpp|hpp|cxx|hh)$/.test(lower)) return 'cpp';
  return 'plain';
}
