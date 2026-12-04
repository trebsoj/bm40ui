# bm40ui

Desktop app (Tauri 2: Rust backend + SvelteKit/Svelte 5 UI) to manage the QMK keymap of a
BM40 RGB keyboard, like the QMK Configurator but on your local firmware repo.

- **keymap.c** tab: visual keyboard with a layer selector (0-15); edit a key by typing a
  keycode (`KEY:` box), pressing the physical key (`⌨ Press a key`), or picking it from a
  QMK-Configurator-like picker with the tabs *ANSI*, *ISO/JIS*, *Quantum*, *Lighting* and
  *App, Media and Mouse* plus a search box. Clicking a button applies it to the selected key;
  keys that wrap another key or a layer (`MO`/`TG`/`TO`/`TT`/`DF`/`PDF`/`OSL`, `LT n`, modifier
  combos such as `LSA`, Mod-Tap such as `LCtl_T`) have a `...` box and, once applied, show a small
  inner box on the key: click it (green outline) and then pick the inner key (or a layer 0-15)
  in the picker; click the outer part of the key to change the function. `TD` and `Any` use the
  text typed under them. The button matching the key's current keycode (or its inner key) is
  highlighted. A Code view edits the raw file. Edits only touch keycode tokens, so comments,
  formatting, combos and tap dances are preserved.
- **rules.mk** and **config.h** tabs: text editors.
- **Compile** / **Flash** buttons with a live output panel (see below).

## Requirements

Rust (stable), Node.js + npm, and on Linux the Tauri system libraries (`webkit2gtk-4.1`,
plus the usual `base-devel`, `gtk3`, `librsvg`, ... see the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)). To compile/flash you also
need a working QMK toolchain for the firmware repo (`make`, `avr-gcc`, `dfu-programmer`).

## Run

```sh
npm install
npm run tauri dev      # development
npm run tauri build    # release bundle
```

## Keymap location

The app edits one QMK keymap directory, `<qmk root>/keyboards/<keyboard>/keymaps/<name>`.
Nothing is hardcoded; it is resolved in this order:

1. `BM40UI_KEYMAP_DIR` environment variable (handy for `npm run tauri dev`):

   ```sh
   BM40UI_KEYMAP_DIR=/path/to/qmk_firmware/keyboards/planck/rev6/keymaps/mine npm run tauri dev
   ```

2. `keymapDir` in `config.json` in the project root (git-ignored; copy `config.json.example`
   and edit the path: `cp config.json.example config.json`). If the checkout no longer exists, the OS app
   config directory is used instead (`~/.config/com.trebsoj.bm40ui/` on Linux).
3. Otherwise the app asks you to choose the folder on first run and saves it to that file.

## Compile and Flash

Both save any unsaved file first (make reads the files from disk), then run, from the QMK
root and target derived from the keymap directory (shown above the output):

| Button  | Runs                                       |
| ------- | ------------------------------------------ |
| Compile | `make -C <qmk root> <keyboard>:<name>`       |
| Flash   | `make -C <qmk root> <keyboard>:<name>:flash` |

(the same as the `qmkc` and `qmkf` shell aliases). **Flash really flashes the keyboard**: it
asks for confirmation, and the keyboard must be in DFU/bootloader mode. Cancel kills the
running job. After a successful `dfu-programmer` flash, make may exit with 254 even though
the output printed `Success`; the app reports that as a flash with a known quirk, not a failure.

## Tests

```sh
npm run check                      # svelte-check
npx vitest run                     # frontend unit tests
cd src-tauri && cargo test --lib   # Rust unit tests
# optional: really compile the configured firmware (never flashes)
cd src-tauri && cargo test --lib real_compile -- --ignored --nocapture
```

## License

[MIT](LICENSE)
