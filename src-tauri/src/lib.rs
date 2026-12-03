mod keymap;
mod project;
mod qmk;

#[derive(serde::Serialize)]
struct Loaded {
    source: String,
    keymap: keymap::Keymap,
    geometry: Vec<project::KeyGeom>,
}

#[tauri::command]
fn load_keymap(app: tauri::AppHandle) -> Result<Loaded, String> {
    let dir = project::keymap_dir(&app)?;
    let source = project::read_file(&dir, "keymap.c")?;
    let km = keymap::parse(&source)?;
    let layout = km.layers.first().map(|l| l.layout.clone()).ok_or("no layers")?;
    let kb = std::fs::read_to_string(project::keyboard_json_path(&dir)).map_err(|e| e.to_string())?;
    Ok(Loaded { geometry: project::layout_geometry(&kb, &layout)?, source, keymap: km })
}

/// Pure edit: returns the new source and its parse, nothing is written to disk.
#[tauri::command]
fn edit_key(source: String, layer: usize, key: usize, text: String) -> Result<(String, keymap::Keymap), String> {
    let out = keymap::set_key(&source, layer, key, &text)?;
    let km = keymap::parse(&out)?;
    Ok((out, km))
}

#[tauri::command]
fn parse_keymap(source: String) -> Result<keymap::Keymap, String> {
    keymap::parse(&source)
}

#[tauri::command]
fn read_file(app: tauri::AppHandle, name: String) -> Result<String, String> {
    project::read_file(&project::keymap_dir(&app)?, &name)
}

#[tauri::command]
fn write_file(app: tauri::AppHandle, name: String, content: String) -> Result<(), String> {
    project::write_file(&project::keymap_dir(&app)?, &name, &content)
}

/// Remembers the keymap directory chosen in the UI (used when `BM40UI_KEYMAP_DIR` is not set).
#[tauri::command]
fn set_keymap_dir(app: tauri::AppHandle, path: String) -> Result<(), String> {
    project::set_keymap_dir(&app, std::path::Path::new(&path))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(qmk::QmkState::default())
        .invoke_handler(tauri::generate_handler![
            load_keymap,
            edit_key,
            parse_keymap,
            read_file,
            write_file,
            set_keymap_dir,
            qmk::qmk_command,
            qmk::qmk_run,
            qmk::qmk_cancel
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
