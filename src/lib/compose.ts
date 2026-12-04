// Checks on keycode text typed into the palette parameters (TD, Any) or used as an inner key.

/** Paren balance / top-level commas of a one-line expression: error text or ''. */
function structure(text: string, allowTopComma: boolean): string {
  let depth = 0;
  for (const c of text) {
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth < 0) return 'Unbalanced parentheses.';
    } else if (c === ',' && depth === 0 && !allowTopComma) return 'The parameter must be a single keycode (no top-level comma).';
  }
  return depth === 0 ? '' : 'Unbalanced parentheses.';
}

/** Error text for a free expression (the `Any` box), or ''. The backend validates the rest. */
export function checkExpression(text: string): string {
  const t = text.trim();
  if (!t) return 'The keycode is empty.';
  if (/[\r\n]/.test(t)) return 'The keycode must be on one line.';
  return structure(t, true);
}

/** Error text for a keycode used as an argument of another keycode, e.g. LT(1,<here>), or ''. */
export function checkKeycodeArg(text: string): string {
  const t = text.trim();
  if (!t) return 'The keycode parameter is empty.';
  if (/[\r\n]/.test(t)) return 'The keycode must be on one line.';
  return structure(t, false);
}
