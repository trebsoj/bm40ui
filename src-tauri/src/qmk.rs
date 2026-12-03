//! Compile / flash the keymap by running the same `make` commands as the user's
//! `qmkc` and `qmkf` aliases, streaming their output line by line.

use crate::project;
use serde::Serialize;
use std::io::{BufRead, BufReader, Read};
use std::path::{Component, Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    Compile,
    Flash,
}

impl Mode {
    pub fn parse(s: &str) -> Result<Mode, String> {
        match s {
            "compile" => Ok(Mode::Compile),
            "flash" => Ok(Mode::Flash),
            other => Err(format!("unknown mode: {other:?} (expected \"compile\" or \"flash\")")),
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Mode::Compile => "compile",
            Mode::Flash => "flash",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Stream {
    Stdout,
    Stderr,
}

impl Stream {
    fn as_str(self) -> &'static str {
        match self {
            Stream::Stdout => "stdout",
            Stream::Stderr => "stderr",
        }
    }
}

/// `<root>/keyboards/<kb path>/keymaps/<name>` -> (`<root>`, `<kb path>:<name>`).
pub fn root_and_target(keymap_dir: &Path) -> Result<(PathBuf, String), String> {
    let err = || format!("not a QMK keymap directory (expected <root>/keyboards/<keyboard>/keymaps/<name>): {}", keymap_dir.display());
    let parts: Vec<&std::ffi::OsStr> = keymap_dir
        .components()
        .filter_map(|c| match c {
            Component::Normal(s) => Some(s),
            _ => None,
        })
        .collect();
    // The last `keymaps` component must be the second to last one: `.../keymaps/<name>`.
    let j = parts.len().checked_sub(2).ok_or_else(err)?;
    if parts[j] != "keymaps" {
        return Err(err());
    }
    let i = parts[..j].iter().rposition(|p| *p == "keyboards").ok_or_else(err)?;
    let kb: Vec<String> = parts[i + 1..j].iter().map(|p| p.to_string_lossy().into_owned()).collect();
    if kb.is_empty() {
        return Err(err());
    }
    let name = parts[j + 1].to_string_lossy();
    // Keep the path prefix (root, drive, `.`/`..`) in front of the `keyboards` component.
    let mut root = PathBuf::new();
    let mut seen = 0;
    for c in keymap_dir.components() {
        if matches!(c, Component::Normal(_)) {
            if seen == i {
                break;
            }
            seen += 1;
        }
        root.push(c.as_os_str());
    }
    if root.as_os_str().is_empty() {
        root.push(".");
    }
    Ok((root, format!("{}:{name}", kb.join("/"))))
}

/// argv of `make -C <root> <target>` (compile) or `make -C <root> <target>:flash`.
pub fn make_argv(mode: Mode, root: &Path, target: &str) -> Vec<String> {
    let target = match mode {
        Mode::Compile => target.to_string(),
        Mode::Flash => format!("{target}:flash"),
    };
    vec!["make".into(), "-C".into(), root.display().to_string(), target]
}

/// Human readable command line (what the user would type in a shell).
pub fn command_line(argv: &[String]) -> String {
    argv.join(" ")
}

fn pump(stream: Stream, src: impl Read, on_line: &(impl Fn(Stream, String) + Sync)) {
    let mut r = BufReader::new(src);
    let mut buf = Vec::new();
    loop {
        buf.clear();
        match r.read_until(b'\n', &mut buf) {
            Ok(0) | Err(_) => return,
            Ok(_) => {
                while matches!(buf.last(), Some(b'\n' | b'\r')) {
                    buf.pop();
                }
                on_line(stream, String::from_utf8_lossy(&buf).into_owned());
            }
        }
    }
}

/// Runs `cmd`, reading stdout and stderr concurrently; `on_spawn` gets the child pid right
/// after spawning. Returns the exit code (`-1` when killed by a signal).
pub fn run_streaming_with(
    mut cmd: Command,
    on_spawn: impl FnOnce(u32),
    on_line: impl Fn(Stream, String) + Send + Sync,
) -> Result<i32, String> {
    cmd.stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut child = cmd.spawn().map_err(|e| format!("cannot run {:?}: {e}", cmd.get_program()))?;
    on_spawn(child.id());
    let out = child.stdout.take().ok_or("no stdout pipe")?;
    let err = child.stderr.take().ok_or("no stderr pipe")?;
    std::thread::scope(|s| {
        s.spawn(|| pump(Stream::Stdout, out, &on_line));
        s.spawn(|| pump(Stream::Stderr, err, &on_line));
    });
    let status = child.wait().map_err(|e| e.to_string())?;
    Ok(status.code().unwrap_or(-1))
}

#[cfg_attr(not(test), allow(dead_code))]
pub fn run_streaming(cmd: Command, on_line: impl Fn(Stream, String) + Send + Sync) -> Result<i32, String> {
    run_streaming_with(cmd, |_| {}, on_line)
}

// ---- Tauri glue -------------------------------------------------------------------------

/// The single running job (if any): its process group leader pid, and whether Cancel was pressed
/// before the pid was known.
#[derive(Default)]
pub struct QmkState {
    job: Mutex<Option<Job>>,
}

#[derive(Default)]
struct Job {
    pid: Option<u32>,
    cancelled: bool,
}

impl QmkState {
    fn lock(&self) -> std::sync::MutexGuard<'_, Option<Job>> {
        self.job.lock().unwrap_or_else(|e| e.into_inner())
    }
}

#[derive(Clone, Serialize)]
struct OutputEvent {
    line: String,
    stream: &'static str,
}

#[derive(Clone, Serialize)]
struct DoneEvent {
    code: i32,
    mode: &'static str,
}

fn argv_for(app: &AppHandle, mode: Mode) -> Result<Vec<String>, String> {
    let (root, target) = root_and_target(&project::keymap_dir(app)?)?;
    Ok(make_argv(mode, &root, &target))
}

/// SIGTERM to the whole process group (make plus the compiler/programmer it started).
fn kill_group(pid: u32) {
    let _ = Command::new("kill").args(["-TERM", "--", &format!("-{pid}")]).status();
}

#[tauri::command]
pub fn qmk_command(app: AppHandle, mode: String) -> Result<String, String> {
    Ok(command_line(&argv_for(&app, Mode::parse(&mode)?)?))
}

/// Starts the job in the background and returns at once; output arrives as `qmk-output`
/// events and the end as `qmk-done`.
#[tauri::command]
pub fn qmk_run(app: AppHandle, state: State<'_, QmkState>, mode: String) -> Result<(), String> {
    use std::os::unix::process::CommandExt;
    let mode = Mode::parse(&mode)?;
    let argv = argv_for(&app, mode)?;
    {
        let mut job = state.lock();
        if job.is_some() {
            return Err("a compile/flash job is already running".into());
        }
        *job = Some(Job::default());
    }
    let mut cmd = Command::new(&argv[0]);
    cmd.args(&argv[1..]).stdin(Stdio::null()).process_group(0);
    std::thread::spawn(move || {
        let emit_line = |stream: Stream, line: String| {
            let _ = app.emit("qmk-output", OutputEvent { line, stream: stream.as_str() });
        };
        let on_spawn = |pid: u32| {
            let st = app.state::<QmkState>();
            let mut job = st.lock();
            if let Some(j) = job.as_mut() {
                j.pid = Some(pid);
                if j.cancelled {
                    kill_group(pid);
                }
            }
        };
        let code = run_streaming_with(cmd, on_spawn, &emit_line).unwrap_or_else(|e| {
            emit_line(Stream::Stderr, e);
            -1
        });
        *app.state::<QmkState>().lock() = None;
        let _ = app.emit("qmk-done", DoneEvent { code, mode: mode.as_str() });
    });
    Ok(())
}

#[tauri::command]
pub fn qmk_cancel(state: State<'_, QmkState>) -> Result<(), String> {
    let mut job = state.lock();
    let j = job.as_mut().ok_or("nothing is running")?;
    j.cancelled = true;
    if let Some(pid) = j.pid {
        kill_group(pid);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Mutex;

    const KM: &str = "/work/qmk_firmware/keyboards/vendor/board/rev1/keymaps/mine";

    #[test]
    fn derives_root_and_target_from_the_keymap_dir() {
        let (root, target) = root_and_target(Path::new(KM)).unwrap();
        assert_eq!(root, PathBuf::from("/work/qmk_firmware"));
        assert_eq!(target, "vendor/board/rev1:mine");
    }

    #[test]
    fn derivation_is_generic_and_tolerates_a_trailing_slash() {
        let (root, target) = root_and_target(Path::new("/x/keyboards/keyboards/a/keymaps/m/")).unwrap();
        assert_eq!(root, PathBuf::from("/x/keyboards"));
        assert_eq!(target, "a:m");
        let (root, target) = root_and_target(Path::new("/q/keyboards/planck/rev6/keymaps/default")).unwrap();
        assert_eq!((root, target.as_str()), (PathBuf::from("/q"), "planck/rev6:default"));
    }

    #[test]
    fn rejects_paths_that_are_not_a_qmk_keymap_dir() {
        for bad in [
            "/tmp/some/dir",
            "/x/keyboards/foo",
            "/x/keymaps/foo",
            "/x/keyboards/keymaps/foo",
            "/x/keyboards/a/keymaps",
            "/x/keyboards/a/keymaps/m/sub",
            "",
        ] {
            assert!(root_and_target(Path::new(bad)).is_err(), "{bad:?}");
        }
    }

    #[test]
    fn argv_matches_the_qmkc_and_qmkf_aliases() {
        let (root, target) = root_and_target(Path::new(KM)).unwrap();
        assert_eq!(
            command_line(&make_argv(Mode::Compile, &root, &target)),
            "make -C /work/qmk_firmware vendor/board/rev1:mine"
        );
        assert_eq!(
            command_line(&make_argv(Mode::Flash, &root, &target)),
            "make -C /work/qmk_firmware vendor/board/rev1:mine:flash"
        );
        assert_eq!(make_argv(Mode::Compile, &root, &target)[0], "make");
    }

    #[test]
    fn mode_parses_only_compile_and_flash() {
        assert_eq!(Mode::parse("compile").unwrap(), Mode::Compile);
        assert_eq!(Mode::parse("flash").unwrap(), Mode::Flash);
        assert!(Mode::parse("format").is_err());
        assert!(Mode::parse("").is_err());
        assert_eq!(Mode::Flash.as_str(), "flash");
        assert_eq!(Mode::Compile.as_str(), "compile");
    }

    fn sh(script: &str) -> Command {
        let mut c = Command::new("sh");
        c.args(["-c", script]);
        c
    }

    #[test]
    fn streams_both_pipes_and_returns_the_exit_code() {
        let got = Mutex::new(Vec::new());
        let code = run_streaming(sh("echo out; echo err 1>&2; exit 3"), |s, l| got.lock().unwrap().push((s, l))).unwrap();
        assert_eq!(code, 3);
        let got = got.into_inner().unwrap();
        assert_eq!(got.len(), 2, "{got:?}");
        assert!(got.contains(&(Stream::Stdout, "out".to_string())));
        assert!(got.contains(&(Stream::Stderr, "err".to_string())));
    }

    #[test]
    fn successful_command_returns_zero_with_lines_in_order() {
        let got = Mutex::new(Vec::new());
        let code = run_streaming(sh("echo a; echo b; echo c"), |s, l| got.lock().unwrap().push((s, l))).unwrap();
        assert_eq!(code, 0);
        let lines: Vec<String> = got.into_inner().unwrap().into_iter().map(|(_, l)| l).collect();
        assert_eq!(lines, ["a", "b", "c"]);
    }

    #[test]
    fn large_output_on_both_pipes_does_not_deadlock() {
        let n = Mutex::new(0usize);
        let code = run_streaming(
            sh("i=0; while [ $i -lt 20000 ]; do echo out$i; echo err$i 1>&2; i=$((i+1)); done"),
            |_, _| *n.lock().unwrap() += 1,
        )
        .unwrap();
        assert_eq!((code, n.into_inner().unwrap()), (0, 40000));
    }

    #[test]
    fn killed_process_returns_minus_one_and_spawn_failure_is_an_error() {
        let pid = Mutex::new(0u32);
        let code = run_streaming_with(sh("kill -9 $$"), |p| *pid.lock().unwrap() = p, |_, _| {}).unwrap();
        assert_eq!(code, -1);
        assert!(*pid.lock().unwrap() > 0);
        assert!(run_streaming(Command::new("/nonexistent/bm40ui-nope"), |_, _| {}).is_err());
    }

    /// Real compile of a firmware checkout (never flash). Run with:
    /// `BM40UI_KEYMAP_DIR=<keymap dir> cargo test --lib real_compile -- --ignored --nocapture`
    #[test]
    #[ignore]
    fn real_compile_of_the_configured_keymap() {
        let (root, target) = root_and_target(&PathBuf::from(std::env::var(project::ENV_VAR).expect("set BM40UI_KEYMAP_DIR"))).unwrap();
        let argv = make_argv(Mode::Compile, &root, &target);
        println!("$ {}", command_line(&argv));
        let mut cmd = Command::new(&argv[0]);
        cmd.args(&argv[1..]);
        let tail = Mutex::new(Vec::<String>::new());
        let code = run_streaming(cmd, |s, l| {
            let mut t = tail.lock().unwrap();
            t.push(format!("{s:?}: {l}"));
            let n = t.len().saturating_sub(15);
            t.drain(..n);
        })
        .unwrap();
        println!("{}\nexit code: {code}", tail.lock().unwrap().join("\n"));
        assert_eq!(code, 0);
    }
}
