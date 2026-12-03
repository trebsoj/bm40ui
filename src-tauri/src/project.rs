//! File access for the keymap directory: whitelisted reads/writes and the
//! physical key geometry from `keyboard.json`.

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

/// The only files the UI may read or write.
pub const FILES: [&str; 3] = ["keymap.c", "rules.mk", "config.h"];

/// Environment variable that overrides the configured keymap directory.
pub const ENV_VAR: &str = "BM40UI_KEYMAP_DIR";

/// Error prefix the UI matches on to offer the folder picker instead of a plain error.
pub const UNSET: &str = "keymap-dir-unset";

const CONFIG_FILE: &str = "config.json";

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct KeyGeom {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

#[derive(Serialize, Deserialize, Default)]
struct Config {
    #[serde(rename = "keymapDir")]
    keymap_dir: Option<String>,
}

/// Keymap directory: `BM40UI_KEYMAP_DIR` if set and non-empty, else `keymapDir` from
/// `<config_dir>/config.json`, else the `UNSET` error (the UI then offers a folder picker).
pub fn resolve_keymap_dir(env: Option<&str>, config_dir: &Path) -> Result<PathBuf, String> {
    if let Some(d) = env.filter(|d| !d.is_empty()) {
        return Ok(PathBuf::from(d));
    }
    let unset = || format!("{UNSET}: set {ENV_VAR} or choose the keymap folder");
    let file = config_dir.join(CONFIG_FILE);
    let text = match fs::read_to_string(&file) {
        Ok(t) => t,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Err(unset()),
        Err(e) => return Err(format!("{}: {e}", file.display())),
    };
    let cfg: Config = serde_json::from_str(&text).map_err(|e| format!("{}: {e}", file.display()))?;
    cfg.keymap_dir.filter(|d| !d.is_empty()).map(PathBuf::from).ok_or_else(unset)
}

/// Persists the keymap directory (must look like `<root>/keyboards/<kb>/keymaps/<name>`).
pub fn save_keymap_dir(config_dir: &Path, dir: &Path) -> Result<(), String> {
    crate::qmk::root_and_target(dir)?;
    let keymap_dir = dir.to_str().ok_or("the path is not valid UTF-8")?.to_string();
    let json = serde_json::to_string_pretty(&Config { keymap_dir: Some(keymap_dir) }).map_err(|e| e.to_string())?;
    fs::create_dir_all(config_dir).map_err(|e| format!("{}: {e}", config_dir.display()))?;
    let (file, tmp) = (config_dir.join(CONFIG_FILE), config_dir.join(format!(".{CONFIG_FILE}.tmp")));
    fs::write(&tmp, json + "\n").map_err(|e| format!("{}: {e}", tmp.display()))?;
    fs::rename(&tmp, &file).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("{}: {e}", file.display())
    })
}

/// The project root (parent of `src-tauri/`) when it exists on this machine, else `fallback`.
fn config_dir_for(project_root: Option<&Path>, fallback: PathBuf) -> PathBuf {
    match project_root {
        Some(root) if root.is_dir() => root.to_path_buf(),
        _ => fallback,
    }
}

/// `config.json` lives in the project root (git-ignored); an app moved away from its
/// checkout falls back to the OS app config directory.
fn config_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let fallback = app.path().app_config_dir().map_err(|e| e.to_string())?;
    Ok(config_dir_for(Path::new(env!("CARGO_MANIFEST_DIR")).parent(), fallback))
}

pub fn keymap_dir(app: &AppHandle) -> Result<PathBuf, String> {
    resolve_keymap_dir(std::env::var(ENV_VAR).ok().as_deref(), &config_dir(app)?)
}

pub fn set_keymap_dir(app: &AppHandle, dir: &Path) -> Result<(), String> {
    save_keymap_dir(&config_dir(app)?, dir)
}

fn checked_path(dir: &Path, name: &str) -> Result<PathBuf, String> {
    if FILES.contains(&name) {
        Ok(dir.join(name))
    } else {
        Err(format!("file not allowed: {name}"))
    }
}

pub fn read_file(dir: &Path, name: &str) -> Result<String, String> {
    let p = checked_path(dir, name)?;
    fs::read_to_string(&p).map_err(|e| format!("{}: {e}", p.display()))
}

/// Writes via a temporary file in the same directory, then renames over the target.
pub fn write_file(dir: &Path, name: &str, content: &str) -> Result<(), String> {
    let p = checked_path(dir, name)?;
    let tmp = dir.join(format!(".{name}.bm40ui.tmp"));
    fs::write(&tmp, content).map_err(|e| format!("{}: {e}", tmp.display()))?;
    fs::rename(&tmp, &p).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("{}: {e}", p.display())
    })
}

/// Geometry of `layout_name` from the `keyboard.json` two directories above the keymap
/// (`.../rev1/keymaps/<name>` -> `.../rev1/keyboard.json`).
pub fn layout_geometry(keyboard_json: &str, layout_name: &str) -> Result<Vec<KeyGeom>, String> {
    let v: serde_json::Value = serde_json::from_str(keyboard_json).map_err(|e| e.to_string())?;
    let keys = v["layouts"][layout_name]["layout"]
        .as_array()
        .ok_or_else(|| format!("layout {layout_name} not found in keyboard.json"))?;
    Ok(keys
        .iter()
        .map(|k| KeyGeom {
            x: k["x"].as_f64().unwrap_or(0.0),
            y: k["y"].as_f64().unwrap_or(0.0),
            w: k["w"].as_f64().unwrap_or(1.0),
            h: k["h"].as_f64().unwrap_or(1.0),
        })
        .collect())
}

pub fn keyboard_json_path(dir: &Path) -> PathBuf {
    dir.join("..").join("..").join("keyboard.json")
}

#[cfg(test)]
mod tests {
    use super::*;

    const KB: &str = include_str!("../tests/fixtures/keyboard.json");

    fn tmpdir(tag: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("bm40ui-test-{tag}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn geometry_has_47_keys_and_a_2u_space() {
        let g = layout_geometry(KB, "LAYOUT_planck_mit").unwrap();
        assert_eq!(g.len(), 47);
        assert_eq!(g[0], KeyGeom { x: 0.0, y: 0.0, w: 1.0, h: 1.0 });
        assert_eq!(g[41], KeyGeom { x: 5.0, y: 3.0, w: 2.0, h: 1.0 });
        assert_eq!(g[42].x, 7.0);
        assert!(layout_geometry(KB, "NOPE").is_err());
    }

    #[test]
    fn write_then_read_round_trips_and_leaves_no_temp_file() {
        let d = tmpdir("rw");
        write_file(&d, "rules.mk", "A = yes\n").unwrap();
        assert_eq!(read_file(&d, "rules.mk").unwrap(), "A = yes\n");
        write_file(&d, "rules.mk", "A = no\n").unwrap();
        assert_eq!(read_file(&d, "rules.mk").unwrap(), "A = no\n");
        let names: Vec<_> = fs::read_dir(&d).unwrap().map(|e| e.unwrap().file_name()).collect();
        assert_eq!(names, ["rules.mk"]);
    }

    #[test]
    fn rejects_files_outside_the_whitelist() {
        let d = tmpdir("deny");
        for bad in ["../keyboard.json", "/etc/passwd", "readme.md", "keymap.c/../x", ""] {
            assert!(read_file(&d, bad).is_err(), "read {bad:?}");
            assert!(write_file(&d, bad, "x").is_err(), "write {bad:?}");
        }
    }

    #[test]
    fn read_reports_missing_file() {
        assert!(read_file(&tmpdir("miss"), "config.h").is_err());
    }

    const KM: &str = "/q/keyboards/planck/rev6/keymaps/mine";

    #[test]
    fn env_var_wins_over_the_config_file() {
        let c = tmpdir("env-wins");
        save_keymap_dir(&c, Path::new(KM)).unwrap();
        let got = resolve_keymap_dir(Some("/e/keyboards/k/keymaps/m"), &c).unwrap();
        assert_eq!(got, PathBuf::from("/e/keyboards/k/keymaps/m"));
    }

    #[test]
    fn config_file_is_used_without_env_var() {
        let c = tmpdir("cfg");
        save_keymap_dir(&c, Path::new(KM)).unwrap();
        assert_eq!(resolve_keymap_dir(None, &c).unwrap(), PathBuf::from(KM));
        assert_eq!(resolve_keymap_dir(Some(""), &c).unwrap(), PathBuf::from(KM), "empty env counts as unset");
    }

    #[test]
    fn nothing_configured_is_the_unset_error() {
        let e = resolve_keymap_dir(None, &tmpdir("unset")).unwrap_err();
        assert!(e.starts_with(UNSET), "{e}");
        assert!(e.contains(ENV_VAR), "{e}");
    }

    #[test]
    fn a_corrupt_config_file_is_reported_not_treated_as_unset() {
        let c = tmpdir("corrupt");
        fs::write(c.join("config.json"), "{ not json").unwrap();
        let e = resolve_keymap_dir(None, &c).unwrap_err();
        assert!(!e.starts_with(UNSET), "{e}");
        assert!(e.contains("config.json"), "{e}");
    }

    #[test]
    fn save_rejects_a_directory_that_is_not_a_keymap_dir_and_writes_nothing() {
        let c = tmpdir("badsave");
        for bad in ["/tmp/some/dir", "/x/keyboards/foo", ""] {
            assert!(save_keymap_dir(&c, Path::new(bad)).is_err(), "{bad:?}");
        }
        assert!(!c.join("config.json").exists());
        assert!(resolve_keymap_dir(None, &c).unwrap_err().starts_with(UNSET));
    }

    #[test]
    fn save_creates_the_config_dir_and_leaves_no_temp_file() {
        let c = tmpdir("create").join("nested");
        save_keymap_dir(&c, Path::new(KM)).unwrap();
        let names: Vec<_> = fs::read_dir(&c).unwrap().map(|e| e.unwrap().file_name()).collect();
        assert_eq!(names, ["config.json"]);
    }

    #[test]
    fn config_lives_in_the_project_root_when_it_exists_else_in_the_fallback() {
        let root = tmpdir("root");
        let fallback = PathBuf::from("/fallback/config");
        assert_eq!(config_dir_for(Some(&root), fallback.clone()), root);
        assert_eq!(config_dir_for(Some(&root.join("gone")), fallback.clone()), fallback);
        assert_eq!(config_dir_for(None, fallback.clone()), fallback);
    }
}
