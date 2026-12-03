//! Reads and patches the `keymaps[]` array of a QMK `keymap.c`.
//!
//! The file is hand-written C, so it is never regenerated: `parse` records the
//! byte span of every keycode token and `set_key` replaces exactly one span,
//! leaving comments, alignment, combos and tap dance untouched.

use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct KeySlot {
    pub text: String,
    pub start: usize,
    pub end: usize,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Layer {
    /// Text between the brackets, e.g. `0` or `_BASE`.
    pub label: String,
    /// Layout macro name, e.g. `LAYOUT_planck_mit`.
    pub layout: String,
    pub keys: Vec<KeySlot>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Keymap {
    pub layers: Vec<Layer>,
}

/// Marks which bytes are real code: `false` inside comments, string and char
/// literals, and preprocessor lines.
fn code_mask(b: &[u8]) -> Vec<bool> {
    let mut m = vec![true; b.len()];
    let mut i = 0;
    let mut line_start = true;
    while i < b.len() {
        let c = b[i];
        if c == b'/' && b.get(i + 1) == Some(&b'/') {
            while i < b.len() && b[i] != b'\n' {
                m[i] = false;
                i += 1;
            }
            continue;
        }
        if c == b'/' && b.get(i + 1) == Some(&b'*') {
            m[i] = false;
            m[i + 1] = false;
            i += 2;
            while i < b.len() {
                m[i] = false;
                if b[i] == b'*' && b.get(i + 1) == Some(&b'/') {
                    m[i + 1] = false;
                    i += 2;
                    break;
                }
                i += 1;
            }
            continue;
        }
        if c == b'"' || c == b'\'' {
            m[i] = false;
            i += 1;
            while i < b.len() && b[i] != c && b[i] != b'\n' {
                if b[i] == b'\\' && i + 1 < b.len() {
                    m[i] = false;
                    i += 1;
                }
                m[i] = false;
                i += 1;
            }
            if i < b.len() && b[i] == c {
                m[i] = false;
                i += 1;
            }
            line_start = false;
            continue;
        }
        if c == b'#' && line_start {
            // Preprocessor line, honouring backslash continuations.
            while i < b.len() {
                let eol = b[i] == b'\n';
                let continued = i > 0 && b[i - 1] == b'\\';
                m[i] = false;
                i += 1;
                if eol && !continued {
                    break;
                }
            }
            line_start = true;
            continue;
        }
        if c == b'\n' {
            line_start = true;
        } else if !c.is_ascii_whitespace() {
            line_start = false;
        }
        i += 1;
    }
    m
}

fn is_ident(c: u8) -> bool {
    c.is_ascii_alphanumeric() || c == b'_'
}

/// Index of the first code byte at or after `i` that is not whitespace.
fn skip_ws(b: &[u8], m: &[bool], mut i: usize) -> usize {
    while i < b.len() && (!m[i] || b[i].is_ascii_whitespace()) {
        i += 1;
    }
    i
}

fn find_keymaps_body(b: &[u8], m: &[bool]) -> Option<usize> {
    let name = b"keymaps";
    let mut i = 0;
    while i + name.len() <= b.len() {
        if &b[i..i + name.len()] == name
            && m[i]
            && (i == 0 || !is_ident(b[i - 1]))
            && !b.get(i + name.len()).is_some_and(|c| is_ident(*c))
        {
            let j = skip_ws(b, m, i + name.len());
            if b.get(j) == Some(&b'[') {
                // Skip the declarator up to `=` then expect `{`.
                let mut k = j;
                while k < b.len() && !(m[k] && b[k] == b'=') && !(m[k] && b[k] == b';') {
                    k += 1;
                }
                if b.get(k) == Some(&b'=') {
                    let k = skip_ws(b, m, k + 1);
                    if b.get(k) == Some(&b'{') {
                        return Some(k + 1);
                    }
                }
            }
        }
        i += 1;
    }
    None
}

pub fn parse(src: &str) -> Result<Keymap, String> {
    let b = src.as_bytes();
    let m = code_mask(b);
    let mut i = find_keymaps_body(b, &m).ok_or("keymaps[] array not found")?;
    let mut layers = Vec::new();
    loop {
        i = skip_ws(b, &m, i);
        match b.get(i) {
            None => return Err("unterminated keymaps[] array".into()),
            Some(b'}') => break,
            Some(b',') => i += 1,
            Some(b'[') => {
                let close = (i..b.len())
                    .find(|&k| m[k] && b[k] == b']')
                    .ok_or("unterminated layer label")?;
                let label = src[i + 1..close].trim().to_string();
                let eq = skip_ws(b, &m, close + 1);
                if b.get(eq) != Some(&b'=') {
                    return Err(format!("expected `=` after layer [{label}]"));
                }
                let name_start = skip_ws(b, &m, eq + 1);
                let mut name_end = name_start;
                while name_end < b.len() && is_ident(b[name_end]) {
                    name_end += 1;
                }
                let layout = src[name_start..name_end].to_string();
                let open = skip_ws(b, &m, name_end);
                if layout.is_empty() || b.get(open) != Some(&b'(') {
                    return Err(format!("expected LAYOUT(...) in layer [{label}]"));
                }
                let (keys, after) = parse_args(src, &m, open + 1)
                    .ok_or_else(|| format!("unterminated LAYOUT in layer [{label}]"))?;
                layers.push(Layer { label, layout, keys });
                i = after;
            }
            Some(_) => return Err(format!("unexpected text in keymaps[] at byte {i}")),
        }
    }
    Ok(Keymap { layers })
}

/// Splits the arguments of a LAYOUT(...) call at top-level commas.
/// `i` is just after the opening parenthesis; returns the slots and the index after `)`.
fn parse_args(src: &str, m: &[bool], mut i: usize) -> Option<(Vec<KeySlot>, usize)> {
    let b = src.as_bytes();
    let mut keys = Vec::new();
    let mut depth = 1usize;
    let mut tok: Option<(usize, usize)> = None;
    let flush = |tok: &mut Option<(usize, usize)>, keys: &mut Vec<KeySlot>| {
        if let Some((s, mut e)) = tok.take() {
            while !src.is_char_boundary(e) {
                e += 1;
            }
            keys.push(KeySlot { text: src[s..e].to_string(), start: s, end: e });
        }
    };
    while i < b.len() {
        let c = b[i];
        if m[i] {
            match c {
                b'(' => depth += 1,
                b')' => {
                    depth -= 1;
                    if depth == 0 {
                        flush(&mut tok, &mut keys);
                        return Some((keys, i + 1));
                    }
                }
                b',' if depth == 1 => {
                    flush(&mut tok, &mut keys);
                    i += 1;
                    continue;
                }
                _ => {}
            }
            if !c.is_ascii_whitespace() {
                tok = Some((tok.map_or(i, |t| t.0), i + 1));
            }
        }
        i += 1;
    }
    None
}

/// A replacement keycode must be a single balanced expression on one line.
fn validate_keycode(text: &str) -> Result<(), String> {
    if text.is_empty() {
        return Err("keycode is empty".into());
    }
    if text.contains('\n') || text.contains('\r') {
        return Err("keycode must be on one line".into());
    }
    if text.contains("//") || text.contains("/*") || text.contains("*/") {
        return Err("keycode must not contain comments".into());
    }
    let mut depth = 0i32;
    for c in text.chars() {
        match c {
            '(' => depth += 1,
            ')' => {
                depth -= 1;
                if depth < 0 {
                    return Err("unbalanced parentheses".into());
                }
            }
            ',' if depth == 0 => return Err("keycode must be a single expression".into()),
            _ => {}
        }
    }
    if depth != 0 {
        return Err("unbalanced parentheses".into());
    }
    Ok(())
}

pub fn set_key(src: &str, layer: usize, key: usize, new_text: &str) -> Result<String, String> {
    let new_text = new_text.trim();
    validate_keycode(new_text)?;
    let km = parse(src)?;
    let l = km.layers.get(layer).ok_or_else(|| format!("layer {layer} out of range"))?;
    let slot = l.keys.get(key).ok_or_else(|| format!("key {key} out of range"))?;
    let mut out = String::with_capacity(src.len() + new_text.len());
    out.push_str(&src[..slot.start]);
    out.push_str(new_text);
    out.push_str(&src[slot.end..]);
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    const REAL: &str = include_str!("../tests/fixtures/keymap.c");

    const SAMPLE: &str = r#"
#include QMK_KEYBOARD_H
// keymaps[][] mentioned in a comment must be ignored
const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
[0] = LAYOUT_x(
    KC_A, /* inline */ LT(1,KC_B),
    // KC_X,
    KC_C
),
/* second */
[_NAV] = LAYOUT_x(
    MO(0), KC_TRNS, TD(TD_X)
)
};
"#;

    fn texts(l: &Layer) -> Vec<&str> {
        l.keys.iter().map(|k| k.text.as_str()).collect()
    }

    #[test]
    fn parses_real_keymap_layers_and_keys() {
        let km = parse(REAL).unwrap();
        assert_eq!(km.layers.len(), 16);
        assert!(km.layers.iter().all(|l| l.keys.len() == 47));
        assert!(km.layers.iter().all(|l| l.layout == "LAYOUT_planck_mit"));
        assert_eq!(km.layers[1].label, "1");
        let l0 = texts(&km.layers[0]);
        assert_eq!(&l0[..3], ["KC_ESC", "KC_Q", "LT(11,KC_W)"]);
        assert_eq!(l0[36], "LCTL_T(KC_GRV)");
        assert_eq!(l0[46], "LT(10,KC_QUOT)");
    }

    #[test]
    fn spans_point_at_the_token_text() {
        let km = parse(REAL).unwrap();
        for k in km.layers.iter().flat_map(|l| &l.keys) {
            assert_eq!(&REAL[k.start..k.end], k.text);
        }
    }

    #[test]
    fn ignores_comments_and_keeps_commas_inside_parens() {
        let km = parse(SAMPLE).unwrap();
        assert_eq!(km.layers.len(), 2);
        assert_eq!(texts(&km.layers[0]), ["KC_A", "LT(1,KC_B)", "KC_C"]);
        assert_eq!(km.layers[1].label, "_NAV");
        assert_eq!(texts(&km.layers[1]), ["MO(0)", "KC_TRNS", "TD(TD_X)"]);
    }

    #[test]
    fn set_key_changes_only_the_token() {
        let km = parse(REAL).unwrap();
        let slot = &km.layers[0].keys[1];
        let out = set_key(REAL, 0, 1, "KC_W").unwrap();
        assert_eq!(
            out,
            format!("{}KC_W{}", &REAL[..slot.start], &REAL[slot.end..])
        );
        let km2 = parse(&out).unwrap();
        assert_eq!(km2.layers[0].keys[1].text, "KC_W");
        for (i, l) in km.layers.iter().enumerate() {
            for (j, k) in l.keys.iter().enumerate() {
                if (i, j) != (0, 1) {
                    assert_eq!(km2.layers[i].keys[j].text, k.text);
                }
            }
        }
    }

    #[test]
    fn set_key_with_same_text_is_identity() {
        assert_eq!(set_key(REAL, 0, 2, "LT(11,KC_W)").unwrap(), REAL);
    }

    #[test]
    fn set_key_can_write_a_longer_composite_keycode() {
        let out = set_key(SAMPLE, 0, 2, "LCTL_T(KC_GRV)").unwrap();
        assert_eq!(
            texts(&parse(&out).unwrap().layers[0]),
            ["KC_A", "LT(1,KC_B)", "LCTL_T(KC_GRV)"]
        );
        assert!(out.contains("/* inline */") && out.contains("// KC_X,"));
    }

    #[test]
    fn set_key_rejects_text_that_would_break_the_array() {
        for bad in ["", "  ", "KC_A, KC_B", "LT(1,KC_A", "KC_A)", "KC_A // x", "/* x */", "KC_A\nKC_B"] {
            assert!(set_key(SAMPLE, 0, 0, bad).is_err(), "accepted {bad:?}");
        }
    }

    #[test]
    fn set_key_rejects_out_of_range_indexes() {
        assert!(set_key(SAMPLE, 2, 0, "KC_A").is_err());
        assert!(set_key(SAMPLE, 0, 3, "KC_A").is_err());
    }

    #[test]
    fn parse_fails_without_a_keymaps_array() {
        assert!(parse("int main(void) { return 0; }").is_err());
    }
}
