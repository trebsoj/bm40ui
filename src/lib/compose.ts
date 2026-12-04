// Checks on, and reading of, keycode text typed into the palette parameters.
import { splitCall } from './labels';
import { modFn, tapFn } from './keycodes';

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

/** Error text for a layer number, or ''. */
export function checkLayer(text: string): string {
  return /^\d+$/.test(text.trim()) ? '' : 'The layer must be a non-negative number.';
}

/**
 * The key inside a wrapper: LCTL(LSFT(KC_C)) -> KC_C, LCTL_T(KC_A) -> KC_A, LT(3,KC_W) -> KC_W.
 * Undefined when the text is not such a wrapper.
 */
export function innerKey(text: string): string | undefined {
  const call = splitCall(text);
  if (!call) return undefined;
  if (call.name === 'LT' && call.args.length === 2) return call.args[1];
  if (tapFn(call.name) && call.args.length === 1) return call.args[0];
  if (!modFn(call.name) || call.args.length !== 1) return undefined;
  let inner = call.args[0];
  for (;;) {
    const c = splitCall(inner);
    if (!c || c.args.length !== 1 || !modFn(c.name)) return inner;
    inner = c.args[0];
  }
}
