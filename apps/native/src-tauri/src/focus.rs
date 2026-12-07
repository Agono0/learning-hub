//! Learning HUB — Max Focus Mode watchdog and loopback pairing server.
//!
//! Provides two-layer enforcement on Windows:
//! 1. A local HTTP loopback server (127.0.0.1:47615) paired with the Chrome MV3 extension.
//! 2. A foreground window watchdog minimizing unpermitted desktop applications.

use serde::{Deserialize, Serialize};
use std::io::Write;
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex, OnceLock};
use std::thread;

use crate::loopback_http::{
    build_lock_proof, classify, ct_eq, proof_nonce, read_request_head, write_busy, ConnGuard,
    ProofLock, Route, READ_DEADLINE,
};
// Duration feeds only the Windows watchdog cadence + heartbeat windows.
#[cfg(windows)]
use std::time::Duration;
use std::time::Instant;

// Windows-desktop lock-window machinery (fullscreen windows, keyboard hook,
// refocus guard, M2-05..M2-09). The module is compiled ONLY on Windows — the
// session commands below fall back to status-only implementations elsewhere
// (mobile / non-Windows desktop), where Max Focus runs on the web-layer gates.
#[cfg(windows)]
use crate::lock_win;

const LOOPBACK_PORT: u16 = 47615;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FocusLockPayload {
    pub ends_at: String,
    pub apps: Vec<String>,
    pub domains: Vec<String>,
    pub token: String,
    pub strict: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FocusLockStatus {
    pub active: bool,
    pub ends_at: Option<String>,
    pub last_heartbeat_at: Option<String>,
    pub watchdog_active: bool,
}

struct FocusState {
    lock: Option<FocusLockPayload>,
    last_heartbeat: Option<Instant>,
    server_running: bool,
    watchdog_running: bool,
}

static STATE: OnceLock<Arc<Mutex<FocusState>>> = OnceLock::new();

fn get_state() -> Arc<Mutex<FocusState>> {
    STATE
        .get_or_init(|| {
            Arc::new(Mutex::new(FocusState {
                lock: None,
                last_heartbeat: None,
                server_running: false,
                watchdog_running: false,
            }))
        })
        .clone()
}

// ─── Loopback HTTP Bridge (127.0.0.1:47615) ─────────────────────────────────

fn start_loopback_server(state: Arc<Mutex<FocusState>>) {
    {
        let mut s = state.lock().unwrap();
        if s.server_running {
            return;
        }
        s.server_running = true;
    }

    thread::spawn(move || {
        let listener = match TcpListener::bind(format!("127.0.0.1:{}", LOOPBACK_PORT)) {
            Ok(l) => l,
            Err(e) => {
                log::warn!("[focus-loopback] failed to bind port {}: {}", LOOPBACK_PORT, e);
                return;
            }
        };

        log::info!("[focus-loopback] listening on 127.0.0.1:{}", LOOPBACK_PORT);

        for stream in listener.incoming() {
            if let Ok(mut stream) = stream {
                // Cap concurrent connections: extra ones get a 503 and are closed.
                let Some(guard) = ConnGuard::acquire() else {
                    write_busy(&mut stream);
                    continue;
                };
                let state_clone = state.clone();
                thread::spawn(move || {
                    let _guard = guard;
                    handle_connection(&mut stream, state_clone);
                });
            }
        }
    });
}

fn handle_connection(stream: &mut TcpStream, state: Arc<Mutex<FocusState>>) {
    // Bounded read (deadline + byte cap): an idle or slow client frees its thread.
    let head = match read_request_head(stream, READ_DEADLINE) {
        Ok(h) => h,
        Err(_) => return,
    };

    // Token check in constant time; an empty expected token (no active lock) never authorizes.
    let expected_token = {
        let current = state.lock().unwrap();
        current
            .lock
            .as_ref()
            .map(|l| l.token.clone())
            .unwrap_or_default()
    };
    let route = classify(&head, &expected_token);

    match route {
        Route::Malformed => return,
        Route::Options => {
            let response = "HTTP/1.1 204 No Content\r\n\
Access-Control-Allow-Origin: *\r\n\
Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n\
Access-Control-Allow-Headers: Authorization, Content-Type\r\n\
Access-Control-Max-Age: 86400\r\n\r\n";
            let _ = stream.write_all(response.as_bytes());
            return;
        }
        Route::Unauthorized => {
            let response = "HTTP/1.1 401 Unauthorized\r\n\
Access-Control-Allow-Origin: *\r\n\
Content-Type: application/json\r\n\r\n{\"error\":\"Unauthorized\"}";
            let _ = stream.write_all(response.as_bytes());
            return;
        }
        Route::Lock | Route::Heartbeat | Route::NotFound => {}
    }

    if route == Route::Lock {
        let current = state.lock().unwrap();
        let payload = current.lock.clone();
        drop(current);

        let body = if let Some(p) = payload {
            // LOK-904: sign the lock under the pairing token, the same scheme the web
            // fallback uses, so the extension can tell this bridge from a process
            // squatting on the port. No nonce, or a lock the signer refuses, means no
            // `proof` field — the reply is then exactly what pre-proof extensions read.
            let proof = proof_nonce(&head).and_then(|nonce| {
                build_lock_proof(
                    &p.token,
                    &nonce,
                    &ProofLock {
                        active: true,
                        ends_at: Some(p.ends_at.clone()),
                        domains: p.domains.clone(),
                    },
                    now_unix_ms(),
                )
            });
            let mut reply = serde_json::json!({
                "active": true,
                "endsAt": p.ends_at,
                "domains": p.domains,
                "apps": p.apps
            });
            if let Some(proof) = proof {
                reply
                    .as_object_mut()
                    .unwrap()
                    .insert("proof".to_string(), proof);
            }
            reply.to_string()
        } else {
            serde_json::json!({
                "active": false,
                "endsAt": null,
                "domains": [],
                "apps": []
            })
            .to_string()
        };

        let response = format!(
            "HTTP/1.1 200 OK\r\n\
Access-Control-Allow-Origin: *\r\n\
Content-Type: application/json\r\n\
Content-Length: {}\r\n\r\n{}",
            body.len(),
            body
        );
        let _ = stream.write_all(response.as_bytes());
    } else if route == Route::Heartbeat {
        let mut current = state.lock().unwrap();
        current.last_heartbeat = Some(Instant::now());
        drop(current);

        let body = "{\"ok\":true}";
        let response = format!(
            "HTTP/1.1 200 OK\r\n\
Access-Control-Allow-Origin: *\r\n\
Content-Type: application/json\r\n\
Content-Length: {}\r\n\r\n{}",
            body.len(),
            body
        );
        let _ = stream.write_all(response.as_bytes());
    } else {
        let response = "HTTP/1.1 404 Not Found\r\n\
Access-Control-Allow-Origin: *\r\n\
Content-Type: application/json\r\n\r\n{\"error\":\"Not Found\"}";
        let _ = stream.write_all(response.as_bytes());
    }
}

// ─── Windows Foreground Watchdog ────────────────────────────────────────────

/// Windows processes the watchdog never touches, whatever the user allowlist says (PLAT-934):
/// the shell, the Start menu and search hosts, the input and lock surfaces, and this app.
/// Task Manager stays reachable on purpose, so a lock never traps someone with a hung app.
pub const SYSTEM_APPS: [&str; 10] = [
    "explorer.exe",
    "learning-hub.exe",
    "shellexperiencehost.exe",
    "startmenuexperiencehost.exe",
    "searchhost.exe",
    "textinputhost.exe",
    "lockapp.exe",
    "ctfmon.exe",
    "dwm.exe",
    "taskmgr.exe",
];

/// Chrome counts as allowed only while the extension heartbeat is this fresh (PLAT-934).
pub const CHROME_HEARTBEAT_SECS: u64 = 90;

/// What the watchdog does to the foreground window (PLAT-934).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WatchdogAction {
    /// Leave the window alone.
    Ignore,
    /// Minimize the window.
    Minimize,
    /// Minimize the window and ask it to close; strict sessions only.
    MinimizeAndClose,
}

/// Decide what the watchdog does to the foreground process (PLAT-934).
///
/// The evaluation order is fixed, and each step can only ever make the outcome gentler:
/// 1. an unreadable image name is ignored, because a failed read is not an offender;
/// 2. system processes are ignored before the user allowlist is consulted;
/// 3. the user allowlist matches on the executable name, case-insensitively, so an entry may be a
///    full path or a bare name;
/// 4. `chrome.exe` is allowed only while the extension heartbeat is fresh, and otherwise treated
///    like any other unlisted app;
/// 5. everything left is minimized, and closed too when the session is strict.
///
/// Pure: the caller reads the foreground window and passes the facts in, so the order above is
/// testable without a desktop.
pub fn watchdog_action(
    exe_name: &str,
    allowed_apps: &[String],
    strict: bool,
    heartbeat_age_secs: Option<u64>,
) -> WatchdogAction {
    if exe_name.is_empty() {
        return WatchdogAction::Ignore;
    }
    let exe = exe_name.to_lowercase();
    if SYSTEM_APPS.contains(&exe.as_str()) {
        return WatchdogAction::Ignore;
    }
    let allowed = allowed_apps.iter().any(|app| {
        let normalized = app.to_lowercase();
        let base = normalized.rsplit('\\').next().unwrap_or(&normalized);
        base == exe.as_str()
    });
    if allowed {
        return WatchdogAction::Ignore;
    }
    if exe == "chrome.exe"
        && matches!(heartbeat_age_secs, Some(age) if age <= CHROME_HEARTBEAT_SECS)
    {
        return WatchdogAction::Ignore;
    }
    if strict {
        WatchdogAction::MinimizeAndClose
    } else {
        WatchdogAction::Minimize
    }
}

#[cfg(windows)]
fn start_watchdog(state: Arc<Mutex<FocusState>>) {
    use windows::Win32::Foundation::{CloseHandle, HWND};
    use windows::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        GetForegroundWindow, GetWindowThreadProcessId, PostMessageW, ShowWindow, SW_MINIMIZE,
        WM_CLOSE,
    };

    {
        let mut s = state.lock().unwrap();
        if s.watchdog_running {
            return;
        }
        s.watchdog_running = true;
    }

    thread::spawn(move || loop {
        thread::sleep(Duration::from_millis(1000));

        let current = state.lock().unwrap();
        let lock_opt = current.lock.clone();
        let last_hb = current.last_heartbeat;
        drop(current);

        let lock = match lock_opt {
            Some(l) => l,
            None => continue,
        };

        unsafe {
            let hwnd: HWND = GetForegroundWindow();
            if hwnd.0.is_null() {
                continue;
            }

            let mut process_id: u32 = 0;
            GetWindowThreadProcessId(hwnd, Some(&mut process_id));
            if process_id == 0 {
                continue;
            }

            let process_handle =
                match OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, process_id) {
                    Ok(h) => h,
                    Err(_) => continue,
                };

            let mut path_buf = [0u16; 1024];
            let mut size = path_buf.len() as u32;
            let success = QueryFullProcessImageNameW(
                process_handle,
                PROCESS_NAME_WIN32,
                windows::core::PWSTR(path_buf.as_mut_ptr()),
                &mut size,
            );
            let _ = CloseHandle(process_handle);

            if success.is_err() || size == 0 {
                continue;
            }

            let full_path = String::from_utf16_lossy(&path_buf[..size as usize]);
            let exe_name = full_path
                .rsplit('\\')
                .next()
                .unwrap_or("")
                .to_lowercase();

            if exe_name.is_empty() {
                continue;
            }

            let action = watchdog_action(
                &exe_name,
                &lock.apps,
                lock.strict,
                last_hb.map(|hb| hb.elapsed().as_secs()),
            );

            if action != WatchdogAction::Ignore {
                log::info!("[watchdog] minimizing unallowed foreground window: {}", exe_name);
                let _ = ShowWindow(hwnd, SW_MINIMIZE);
                if action == WatchdogAction::MinimizeAndClose {
                    let _ = PostMessageW(Some(hwnd), WM_CLOSE, windows::Win32::Foundation::WPARAM(0), windows::Win32::Foundation::LPARAM(0));
                }
            }
        }
    });
}

#[cfg(not(windows))]
fn start_watchdog(_state: Arc<Mutex<FocusState>>) {
    // Non-Windows stub
}

// ─── Tauri Commands ─────────────────────────────────────────────────────────

#[tauri::command]
pub fn focus_lock_apply(payload: FocusLockPayload) -> Result<FocusLockStatus, String> {
    let state = get_state();
    {
        let mut s = state.lock().unwrap();
        s.lock = Some(payload.clone());
        s.last_heartbeat = Some(Instant::now());
    }

    start_loopback_server(state.clone());
    start_watchdog(state.clone());

    Ok(FocusLockStatus {
        active: true,
        ends_at: Some(payload.ends_at),
        last_heartbeat_at: None,
        watchdog_active: true,
    })
}

/// Seconds since the Unix epoch for an RFC 3339 timestamp such as "2030-01-01T00:00:00Z",
/// with an optional fraction and a "Z" or "+hh:mm" / "-hh:mm" offset. `None` when it does not
/// parse. No date crate is needed for this one comparison.
pub(crate) fn parse_rfc3339_secs(s: &str) -> Option<i64> {
    let b = s.as_bytes();
    if b.len() < 20 {
        return None;
    }
    let num = |from: usize, to: usize| -> Option<i64> {
        let part = s.get(from..to)?;
        if part.is_empty() || !part.bytes().all(|c| c.is_ascii_digit()) {
            return None;
        }
        part.parse::<i64>().ok()
    };
    if b[4] != b'-' || b[7] != b'-' || b[13] != b':' || b[16] != b':' {
        return None;
    }
    if b[10] != b'T' && b[10] != b't' && b[10] != b' ' {
        return None;
    }
    let (y, mo, d) = (num(0, 4)?, num(5, 7)?, num(8, 10)?);
    let (h, mi, sec) = (num(11, 13)?, num(14, 16)?, num(17, 19)?);
    if !(1..=12).contains(&mo) || !(1..=31).contains(&d) || h > 23 || mi > 59 || sec > 60 {
        return None;
    }
    let mut i = 19;
    if b[i] == b'.' {
        i += 1;
        let start = i;
        while i < b.len() && b[i].is_ascii_digit() {
            i += 1;
        }
        if i == start {
            return None;
        }
    }
    let offset: i64 = match *b.get(i)? {
        b'Z' | b'z' if i + 1 == b.len() => 0,
        b'+' | b'-' if b.len() == i + 6 && b[i + 3] == b':' => {
            let oh = num(i + 1, i + 3)?;
            let om = num(i + 4, i + 6)?;
            if oh > 23 || om > 59 {
                return None;
            }
            let v = oh * 3600 + om * 60;
            if b[i] == b'-' {
                -v
            } else {
                v
            }
        }
        _ => return None,
    };
    // Days since 1970-01-01 from a civil date (proleptic Gregorian, March-based years).
    let y2 = if mo <= 2 { y - 1 } else { y };
    let era = (if y2 >= 0 { y2 } else { y2 - 399 }) / 400;
    let yoe = y2 - era * 400;
    let mp = (mo + 9) % 12;
    let doy = (153 * mp + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let days = era * 146_097 + doe - 719_468;
    Some(days * 86_400 + h * 3_600 + mi * 60 + sec - offset)
}

fn now_unix_secs() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

/// Milliseconds since the Unix epoch, for proof issue/expiry stamps (LOK-904).
fn now_unix_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

/// Clear the lock when the caller may. A caller may when there is no lock (idempotent), when
/// it presents the token the lock was applied with (constant-time compare), when the lock was
/// applied without a token (nothing to prove), or when the lock has run past `ends_at`, or its
/// `ends_at` cannot be read. The last three keep a lock that cannot be authenticated from
/// trapping the user: it ends by time, and an app restart also clears this in-memory state.
pub(crate) fn release_lock_if_authorized(
    state: &Arc<Mutex<FocusState>>,
    presented: &str,
    now_secs: i64,
) -> Result<(), String> {
    let mut s = state.lock().map_err(|_| "focus state poisoned".to_string())?;
    let Some(lock) = s.lock.as_ref() else {
        return Ok(());
    };
    let expired = match parse_rfc3339_secs(&lock.ends_at) {
        Some(end) => now_secs >= end,
        None => true,
    };
    let no_token = lock.token.is_empty();
    let same = ct_eq(presented.as_bytes(), lock.token.as_bytes());
    if expired || no_token || same {
        s.lock = None;
        Ok(())
    } else {
        Err("focus lock token mismatch".to_string())
    }
}

#[tauri::command]
pub fn focus_lock_release(token: String) -> Result<(), String> {
    release_lock_if_authorized(&get_state(), &token, now_unix_secs())
}

#[tauri::command]
pub fn focus_lock_status() -> Result<FocusLockStatus, String> {
    let state = get_state();
    let s = state.lock().unwrap();
    Ok(FocusLockStatus {
        active: s.lock.is_some(),
        ends_at: s.lock.as_ref().map(|l| l.ends_at.clone()),
        last_heartbeat_at: None,
        watchdog_active: s.watchdog_running,
    })
}

// ─── Max Focus session commands (M2-23) ─────────────────────────────────────
//
// The Max Focus lifecycle wired to the lock windows + their guards: the WEB
// layer owns the session STATE MACHINE (M2-01, `packages/core/src/focus-lock/
// session.ts` — pure TS); these commands are the platform ACTUATORS — apply
// the lock windows for a session snapshot, report live status, release with a
// logged reason. Persisting across reboots is M2-24; here the snapshot lives
// in memory only.

/// Unlock reasons accepted by `focus_session_release` — mirrors the M2-01
/// `SessionUnlockReason` union (timer | pin | battery | failure | tamper).
/// Pure + testable: the command rejects anything else so friction logs can
/// never record an unknown reason.
pub fn is_session_unlock_reason(reason: &str) -> bool {
    matches!(reason, "timer" | "pin" | "battery" | "failure" | "tamper")
}

/// The session snapshot the web layer sends at apply time — mirrors
/// `MaxFocusSession` (M2-01) field-for-field so the native layer can report
/// and (M2-24) persist exactly what the machine computed.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct MaxSessionSnapshot {
    pub session_id: String,
    pub started_at_ms: u64,
    pub planned_end_ms: u64,
    pub hard_cap_at_ms: u64,
    pub mono_anchor_ms: u64,
    /// Session allowlist (ALREADY enforced/merged web-side with the emergency
    /// dialer set, M2-15 — the native layer never widens it).
    pub allowed_apps: Vec<String>,
    /// The enforcement tier (M2-08): `windows-admin` opts into the
    /// DisableTaskMgr + watchdog hardening (lock_watchdog). Defaults to None
    /// for payloads sent before the field existed (older session files).
    #[serde(default)]
    pub tier: Option<String>,
}

static MAX_SESSION: OnceLock<std::sync::Mutex<Option<MaxSessionSnapshot>>> = OnceLock::new();

fn max_session() -> &'static std::sync::Mutex<Option<MaxSessionSnapshot>> {
    MAX_SESSION.get_or_init(|| std::sync::Mutex::new(None))
}

// ─── Session persistence across APP RESTARTS (M2-33) ────────────────────────
//
// The in-memory snapshot dies with the process; a RESTART (not just a reboot —
// no BOOT_COMPLETED involved) must still restore the lock state. The snapshot
// is written atomically (tmp + rename) to `<app_data>/max-focus-session.json`
// on apply and deleted on release; `restore_persisted_max_session` re-reads
// it into memory so status/re-apply paths see the truth again. The WEB layer's
// resume decision (M2-24 `resumeMaxFocusSession`) owns WHETHER the lock
// re-applies; this file only makes the state survive.

/// Atomic write (tmp + rename in the same directory) of the session file.
pub fn write_session_file(path: &std::path::Path, snapshot: &MaxSessionSnapshot) -> Result<(), String> {
    use std::io::Write;
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)
            .map_err(|e| format!("max focus: creating session dir failed: {e}"))?;
    }
    let tmp = path.with_extension("json.tmp");
    let json = serde_json::to_string_pretty(snapshot)
        .map_err(|e| format!("max focus: serializing session failed: {e}"))?;
    std::fs::File::create(&tmp)
        .and_then(|mut f| f.write_all(json.as_bytes()))
        .map_err(|e| format!("max focus: writing session tmp failed: {e}"))?;
    std::fs::rename(&tmp, path)
        .map_err(|e| format!("max focus: renaming session file failed: {e}"))
}

/// Read + parse the persisted session file (None when absent/corrupt —
/// corrupt state fails CLOSED, like the M2-24 resume gate).
pub fn read_session_file(path: &std::path::Path) -> Option<MaxSessionSnapshot> {
    let bytes = std::fs::read(path).ok()?;
    serde_json::from_slice(&bytes).ok()
}

/// Remove the persisted session file (release path). Missing file = fine.
pub fn clear_session_file(path: &std::path::Path) {
    let _ = std::fs::remove_file(path);
}

/// `<app_data>/max-focus-session.json` for this app.
fn session_file_path(app: &tauri::AppHandle) -> std::path::PathBuf {
    use tauri::Manager;
    app.path()
        .app_data_dir()
        .map(|dir| dir.join("max-focus-session.json"))
        .unwrap_or_else(|_| std::env::temp_dir().join("learning-hub-max-focus-session.json"))
}

/// Re-populate the in-memory snapshot from disk (app-restart restore). The
/// lock WINDOWS are NOT re-applied here — the web resume flow (M2-24) decides
/// and calls `focus_session_apply` again; this only restores the truth for
/// `focus_session_status` so the UI never shows "unlocked" after a restart.
fn restore_persisted_max_session(app: &tauri::AppHandle) {
    if max_session().lock().map(|c| c.is_some()).unwrap_or(true) {
        return; // memory already holds a session, or state poisoned
    }
    if let Some(snapshot) = read_session_file(&session_file_path(app)) {
        if let Ok(mut current) = max_session().lock() {
            *current = Some(snapshot);
        }
    }
}

// Platform seam for the lock WINDOWS (M2-05): Windows desktop applies real
// fullscreen lock windows via `lock_win`; every other target (mobile,
// non-Windows desktop) no-ops the window part and reports unlocked=false —
// enforcement there comes from the web-layer gates + the Android actuator
// commands below.

/// Apply the lock windows for a session snapshot (Windows desktop; no-op
/// elsewhere).
#[cfg(windows)]
fn apply_lock_windows_for_session(
    app: &tauri::AppHandle,
    allowed_apps: &[String],
    admin_hardening: bool,
) -> Result<(), String> {
    lock_win::apply_lock_windows_with_allowlist_and_tier(app, allowed_apps, admin_hardening)
}

#[cfg(not(windows))]
fn apply_lock_windows_for_session(
    _app: &tauri::AppHandle,
    _allowed_apps: &[String],
    _admin_hardening: bool,
) -> Result<(), String> {
    Ok(())
}

/// True while at least one lock window is alive (Windows desktop; false
/// elsewhere).
#[cfg(windows)]
fn lock_windows_active(app: &tauri::AppHandle) -> bool {
    lock_win::is_locked(app)
}

#[cfg(not(windows))]
fn lock_windows_active(_app: &tauri::AppHandle) -> bool {
    false
}

/// Release the lock windows (Windows desktop; no-op elsewhere).
#[cfg(windows)]
fn release_lock_windows_for_session(app: &tauri::AppHandle) -> Result<(), String> {
    lock_win::release_lock_windows(app)
}

#[cfg(not(windows))]
fn release_lock_windows_for_session(_app: &tauri::AppHandle) -> Result<(), String> {
    Ok(())
}

/// Apply the Max Focus lock: fullscreen windows per monitor + keyboard hook +
/// refocus guard (lock_win), scoped to the session's allowlisted apps.
/// Idempotent per lock_win's contract; emits `max-focus://applied`.
#[tauri::command]
pub async fn focus_session_apply(
    app: tauri::AppHandle,
    snapshot: MaxSessionSnapshot,
) -> Result<serde_json::Value, String> {
    let admin_hardening = snapshot.tier.as_deref() == Some("windows-admin");
    apply_lock_windows_for_session(&app, &snapshot.allowed_apps, admin_hardening)?;
    {
        let mut current = max_session().lock().map_err(|_| "max session state poisoned")?;
        *current = Some(snapshot.clone());
    }
    write_session_file(&session_file_path(&app), &snapshot)?;
    use tauri::Emitter;
    let _ = app.emit("max-focus://applied", &snapshot);
    Ok(serde_json::json!({
        "applied": true,
        "locked": lock_windows_active(&app),
        "sessionId": snapshot.session_id,
    }))
}

/// Live Max Focus status: window lock, guard states (Windows-only fields are
/// false elsewhere) and the active snapshot (null when unlocked).
#[tauri::command]
pub async fn focus_session_status(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    restore_persisted_max_session(&app);
    let current = max_session()
        .lock()
        .map_err(|_| "max session state poisoned")?
        .clone();
    Ok(serde_json::json!({
        "locked": lock_windows_active(&app),
        "keyboardHookActive": keyboard_hook_active(),
        "refocusGuardActive": refocus_guard_active(),
        "session": current,
    }))
}

/// Release the Max Focus lock with a REASON (validated against the M2-01
/// union — friction logs must never record an unknown reason). Emits
/// `max-focus://released` with the reason for the web session flow.
#[tauri::command]
pub async fn focus_session_release(
    app: tauri::AppHandle,
    reason: String,
) -> Result<serde_json::Value, String> {
    if !is_session_unlock_reason(&reason) {
        return Err(format!(
            "unknown unlock reason '{reason}' — expected timer|pin|battery|failure|tamper"
        ));
    }
    release_lock_windows_for_session(&app)?;
    clear_session_file(&session_file_path(&app));
    let session = {
        let mut current = max_session().lock().map_err(|_| "max session state poisoned")?;
        current.take()
    };
    use tauri::Emitter;
    let _ = app.emit(
        "max-focus://released",
        serde_json::json!({ "reason": reason, "sessionId": session.as_ref().map(|s| s.session_id.clone()) }),
    );
    Ok(serde_json::json!({ "released": true, "reason": reason }))
}

#[cfg(windows)]
fn keyboard_hook_active() -> bool {
    lock_win::key_hooks::active()
}

#[cfg(not(windows))]
fn keyboard_hook_active() -> bool {
    false
}

#[cfg(windows)]
fn refocus_guard_active() -> bool {
    lock_win::refocus::active()
}

#[cfg(not(windows))]
fn refocus_guard_active() -> bool {
    false
}

// ─── Max Focus Android bridge (M2-10/M2-11/M2-12/M2-14/M2-19/M2-20) ─────────
//
// The platform ACTUATORS behind the web session machine (M2-01): Device Owner
// status, Lock Task pinning, the accessibility watcher, the session
// foreground service + clock, the anti-uninstall gate and battery reading —
// all through the Kotlin `MaxFocusAndroidPlugin` / `MaxFocusLockTask`
// classes. Android-only; other hosts answer with a clean error so the UI can
// explain the platform gap instead of hanging.

/// Managed handle to the Kotlin `MaxFocusAndroidPlugin` (device-owner status,
/// watcher, session service; M2-11's Lock Task lives in the same plugin
/// family).
#[cfg(target_os = "android")]
#[derive(Clone)]
struct MaxFocusAndroid(tauri::plugin::PluginHandle<tauri::Wry>);

/// Registers the app-local Kotlin plugin (gen/android/.../MaxFocusAndroidPlugin.kt).
#[cfg(target_os = "android")]
pub fn focus_android_plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri::plugin::Builder::<tauri::Wry>::new("max-focus-android")
        .setup(|app, api| {
            use tauri::Manager;
            let handle =
                api.register_android_plugin("dev.learninghub.app", "MaxFocusAndroidPlugin")?;
            app.manage(MaxFocusAndroid(handle));
            // Lock Task Mode (M2-11) — separate class, same plugin family.
            let lock_task =
                api.register_android_plugin("dev.learninghub.app", "MaxFocusLockTask")?;
            app.manage(MaxFocusLockTask(lock_task));
            Ok(())
        })
        .build()
}

/// Managed handle to the Kotlin `MaxFocusLockTask` class (M2-11).
#[cfg(target_os = "android")]
#[derive(Clone)]
struct MaxFocusLockTask(tauri::plugin::PluginHandle<tauri::Wry>);

/// Device Owner provisioning status (M2-10): whether Learning HUB is Device
/// Owner on this device (Tier 1) and whether Lock Task is permitted (M2-11).
/// The SETUP WIZARD (focus page) shows the exact ADB provisioning command —
/// provisioning itself must run from a computer (`dpm set-device-owner`).
#[tauri::command]
pub async fn focus_android_provision_status(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>("deviceOwnerStatus", ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Err("device owner status is Android-only".to_string())
    }
}

/// Most packages one Max Focus session may allowlist.
const MAX_ALLOWLIST_PACKAGES: usize = 64;

/// Validates the package allowlist the webview hands to the Android bridge
/// (Lock Task packages and the accessibility watcher set): bounded count,
/// bounded length, and the `segment.segment` Android package-name shape. Blank
/// entries are dropped (the Kotlin side ignores them too) and duplicates removed.
pub fn sanitize_packages(packages: Vec<String>) -> Result<Vec<String>, String> {
    let mut out: Vec<String> = Vec::new();
    for raw in packages {
        let p = raw.trim();
        if p.is_empty() {
            continue;
        }
        let valid = p.len() <= 255
            && p.contains('.')
            && p.split('.').all(|seg| {
                let mut chars = seg.chars();
                matches!(chars.next(), Some(c) if c.is_ascii_alphabetic())
                    && chars.all(|c| c.is_ascii_alphanumeric() || c == '_')
            });
        if !valid {
            return Err("invalid Android package name in allowlist".to_string());
        }
        if !out.iter().any(|e| e == p) {
            out.push(p.to_string());
        }
        if out.len() > MAX_ALLOWLIST_PACKAGES {
            return Err(format!("allowlist is limited to {MAX_ALLOWLIST_PACKAGES} packages"));
        }
    }
    Ok(out)
}

/// Pins the foreground to the session's allowlisted packages (M2-11, Tier 1:
/// Device Owner only — the Kotlin side rejects otherwise). The emergency
/// dialer package MUST be part of `packages` (M2-15).
#[tauri::command]
pub async fn focus_android_start_lock_task(
    app: tauri::AppHandle,
    packages: Vec<String>,
) -> Result<serde_json::Value, String> {
    let packages = sanitize_packages(packages)?;
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusLockTask>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>(
                "startLockTask",
                serde_json::json!({ "packages": packages }),
            )
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, packages);
        Err("Lock Task Mode is Android-only".to_string())
    }
}

/// Unpins the foreground (session end / emergency exit). Idempotent.
#[tauri::command]
pub async fn focus_android_stop_lock_task(app: tauri::AppHandle) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusLockTask>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>("stopLockTask", ())
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Err("Lock Task Mode is Android-only".to_string())
    }
}

/// Arm/disarm the Tier 2 AccessibilityService watcher (M2-12) for the CURRENT
/// session: `active` + the allowlisted packages. The web layer calls this on
/// Max Focus start/end; the service stays inert whenever active=false.
#[tauri::command]
pub async fn focus_android_set_watch_state(
    app: tauri::AppHandle,
    active: bool,
    packages: Vec<String>,
) -> Result<serde_json::Value, String> {
    let packages = sanitize_packages(packages)?;
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>(
                "setWatchState",
                serde_json::json!({ "active": active, "packages": packages }),
            )
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, active, packages);
        Err("the accessibility watcher is Android-only".to_string())
    }
}

/// Deep-link to the system accessibility settings (Tier 2 grant screen).
/// A disclosure must be shown BEFORE this is invoked — store policy requires informed
/// consent. No surface shows one today: the component that did was deleted unmounted
/// in #5660.
#[tauri::command]
pub async fn focus_android_open_accessibility_settings(app: tauri::AppHandle) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>("openAccessibilitySettings", ())
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Err("accessibility settings are Android-only".to_string())
    }
}

/// Start/stop the Max Focus session foreground service (M2-14): the persistent
/// "session running" notification + boot-resume expectation. `active=true`
/// starts (with KEY_RESUME_EXPECTED), `false` stops and clears it.
#[tauri::command]
pub async fn focus_android_session_service(app: tauri::AppHandle, active: bool) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>(
                if active { "sessionServiceStart" } else { "sessionServiceStop" },
                (),
            )
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, active);
        Err("the session service is Android-only".to_string())
    }
}

/// Monotonic elapsed ms since the running session's anchor (M2-14/M2-20):
/// elapsedRealtime is sleep-inclusive and wall-clock-tamper-proof.
#[tauri::command]
pub async fn focus_android_session_elapsed(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>("sessionElapsed", ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Err("the session clock is Android-only".to_string())
    }
}

/// Anti-uninstall hard gate (M2-14, Device Owner only): blocks uninstalling
/// Learning HUB during a protected session. The release path ALWAYS pairs
/// this with `active=false`; M2-24's boot reconcile re-asserts the state.
#[tauri::command]
pub async fn focus_android_set_anti_uninstall(
    app: tauri::AppHandle,
    enabled: bool,
) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>(
                "setAntiUninstall",
                serde_json::json!({ "enabled": enabled }),
            )
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, enabled);
        Err("anti-uninstall is Android-only".to_string())
    }
}

/// Battery reading for the M2-19 auto-unlock gate (Android: the sticky
/// battery broadcast; Windows lands with the Win32 power feature — see
/// docs/SHARED_CHANGES.md). The caller runs the pure core gate
/// `shouldAutoUnlockBattery` and, when it fires, calls
/// `forceUnlockSession(session, clock, 'battery')`.
#[tauri::command]
pub async fn focus_android_battery_status(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<MaxFocusAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>("batteryStatus", ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Err("the battery monitor is Android-only (Windows lands with the power feature)".to_string())
    }
}

#[cfg(test)]
mod max_session_tests {
    use super::*;

    #[test]
    fn unlock_reasons_match_the_core_machine_union() {
        for reason in ["timer", "pin", "battery", "failure", "tamper"] {
            assert!(is_session_unlock_reason(reason));
        }
        for junk in ["", "PIN", "escape", "boredom", "pin "] {
            assert!(!is_session_unlock_reason(junk));
        }
    }

    #[test]
    fn session_file_round_trips_and_fails_closed() {
        let dir = std::env::temp_dir().join(format!("max-focus-test-{}", std::process::id()));
        let path = dir.join("max-focus-session.json");
        let snapshot = MaxSessionSnapshot {
            session_id: "s-persist".into(),
            started_at_ms: 1,
            planned_end_ms: 2,
            hard_cap_at_ms: 3,
            mono_anchor_ms: 4,
            allowed_apps: vec!["com.android.dialer".into()],
            tier: None,
        };
        write_session_file(&path, &snapshot).expect("write failed");
        let back = read_session_file(&path).expect("restore failed");
        assert_eq!(back.session_id, "s-persist");
        assert_eq!(back.allowed_apps, snapshot.allowed_apps);
        // Corrupt file → None (fail closed), not a wrong lock.
        std::fs::write(&path, b"{ not json").unwrap();
        assert!(read_session_file(&path).is_none());
        // Missing file → None.
        clear_session_file(&path);
        assert!(read_session_file(&path).is_none());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn snapshot_round_trips_through_serde() {
        let snapshot = MaxSessionSnapshot {
            session_id: "s-1".into(),
            started_at_ms: 1_000,
            planned_end_ms: 2_000,
            hard_cap_at_ms: 3_000,
            mono_anchor_ms: 7,
            allowed_apps: vec!["com.android.dialer".into(), "code".into()],
            tier: None,
        };
        let json = serde_json::to_string(&snapshot).unwrap();
        let back: MaxSessionSnapshot = serde_json::from_str(&json).unwrap();
        assert_eq!(back.session_id, "s-1");
        assert_eq!(back.allowed_apps.len(), 2);
        assert_eq!(back.hard_cap_at_ms, 3_000);
    }
}

#[cfg(test)]
mod loopback_tests {
    use super::*;
    use std::io::Read;
    use std::time::Duration;

    fn state(token: Option<&str>) -> Arc<Mutex<FocusState>> {
        Arc::new(Mutex::new(FocusState {
            lock: token.map(|t| FocusLockPayload {
                ends_at: "2030-01-01T00:00:00Z".into(),
                apps: vec![],
                domains: vec![],
                token: t.into(),
                strict: true,
            }),
            last_heartbeat: None,
            server_running: false,
            watchdog_running: false,
        }))
    }

    fn roundtrip(st: Arc<Mutex<FocusState>>, req: &[u8]) -> (String, Arc<Mutex<FocusState>>) {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = l.local_addr().unwrap();
        let st2 = st.clone();
        let h = thread::spawn(move || {
            let (mut s, _) = l.accept().unwrap();
            handle_connection(&mut s, st2);
        });
        let mut c = TcpStream::connect(addr).unwrap();
        c.write_all(req).unwrap();
        let mut out = String::new();
        c.read_to_string(&mut out).unwrap();
        h.join().unwrap();
        (out, st)
    }

    #[test]
    fn authorized_heartbeat_is_recorded_and_lock_is_readable() {
        let (r, st) = roundtrip(
            state(Some("secret")),
            b"POST /v1/heartbeat HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer secret\r\n\r\n",
        );
        assert!(r.starts_with("HTTP/1.1 200"), "{r}");
        assert!(st.lock().unwrap().last_heartbeat.is_some());
        let (r, _) = roundtrip(
            state(Some("secret")),
            b"GET /v1/lock HTTP/1.1\r\nauthorization: Bearer secret\r\n\r\n",
        );
        assert!(r.starts_with("HTTP/1.1 200") && r.contains("\"active\":true"), "{r}");
    }

    #[test]
    fn wrong_missing_or_no_lock_token_is_401_and_records_nothing() {
        let cases = [
            (Some("secret"), "GET /v1/lock HTTP/1.1\r\nAuthorization: Bearer nope\r\n\r\n"),
            (Some("secret"), "POST /v1/heartbeat HTTP/1.1\r\n\r\n"),
            (None, "GET /v1/lock HTTP/1.1\r\nAuthorization: Bearer \r\n\r\n"),
        ];
        for (tok, req) in cases {
            let (r, st) = roundtrip(state(tok), req.as_bytes());
            assert!(r.starts_with("HTTP/1.1 401"), "{r}");
            assert!(st.lock().unwrap().last_heartbeat.is_none());
        }
    }

    #[test]
    fn idle_client_is_dropped_after_the_read_deadline() {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = l.local_addr().unwrap();
        let st = state(Some("s"));
        let h = thread::spawn(move || {
            let (mut s, _) = l.accept().unwrap();
            let t = Instant::now();
            handle_connection(&mut s, st);
            t.elapsed()
        });
        let _idle = TcpStream::connect(addr).unwrap();
        let took = h.join().unwrap();
        assert!(took >= Duration::from_secs(4) && took < Duration::from_secs(8), "{took:?}");
    }

    // ─── Signed lock proof over the wire (LOK-904) ───────────────────────────

    fn state_with_lock(token: &str, ends_at: &str, domains: &[&str]) -> Arc<Mutex<FocusState>> {
        Arc::new(Mutex::new(FocusState {
            lock: Some(FocusLockPayload {
                ends_at: ends_at.into(),
                apps: vec![],
                domains: domains.iter().map(|d| d.to_string()).collect(),
                token: token.into(),
                strict: true,
            }),
            last_heartbeat: None,
            server_running: false,
            watchdog_running: false,
        }))
    }

    fn body_json(r: &str) -> serde_json::Value {
        let body = r.split("\r\n\r\n").nth(1).expect("body");
        serde_json::from_str(body).expect("json body")
    }

    #[test]
    fn a_lock_reply_with_a_nonce_carries_a_verifying_proof() {
        use crate::loopback_http::{b64url, canonical_proof_string, hmac_sha256};
        let (r, _) = roundtrip(
            state_with_lock(
                "pairing-token-123",
                "2030-01-01T13:00:00Z",
                &["youtube.com", "a_b.example.org"],
            ),
            b"GET /v1/lock?nonce=AAAAAAAAAAAAAAAAAAAAAA HTTP/1.1\r\nAuthorization: Bearer pairing-token-123\r\n\r\n",
        );
        assert!(r.starts_with("HTTP/1.1 200"), "{r}");
        let json = body_json(&r);
        assert_eq!(json["active"], true);
        let proof = &json["proof"];
        assert_eq!(proof["v"], 1);
        assert_eq!(proof["nonce"], "AAAAAAAAAAAAAAAAAAAAAA");
        assert_eq!(proof["lock"]["active"], true);
        assert_eq!(proof["lock"]["endsAt"], "2030-01-01T13:00:00Z");
        assert!(proof["lock"]["hardCapAt"].is_null());
        // The verifier requires the signed domain list in canonical (normalized, sorted) form.
        assert_eq!(
            proof["lock"]["domains"],
            serde_json::json!(["a_b.example.org", "youtube.com"])
        );
        // The window is the 60 s the TS signer defaults to, stamped from the real clock.
        let issued = proof["issuedAt"].as_str().unwrap();
        let expires = proof["expiresAt"].as_str().unwrap();
        let issued_s = parse_rfc3339_secs(issued).expect("issuedAt parses");
        let expires_s = parse_rfc3339_secs(expires).expect("expiresAt parses");
        assert_eq!(expires_s - issued_s, 60);
        assert!((now_unix_secs() - issued_s).abs() <= 5);
        // The MAC covers exactly what the extension re-canonicalizes: rebuild the canonical
        // string from the reply's own fields and check the signature under the pairing token.
        let canonical = canonical_proof_string(
            proof["nonce"].as_str().unwrap(),
            issued,
            expires,
            true,
            Some("2030-01-01T13:00:00Z"),
            None,
            &["a_b.example.org".to_string(), "youtube.com".to_string()],
        );
        let mac = b64url(&hmac_sha256(b"pairing-token-123", canonical.as_bytes()));
        assert_eq!(proof["mac"], mac);
        assert_eq!(proof["mac"].as_str().unwrap().len(), 43);
    }

    #[test]
    fn the_signed_domain_list_is_normalized_but_the_unsigned_reply_is_unchanged() {
        let (r, _) = roundtrip(
            state_with_lock(
                "secret",
                "2030-01-01T13:00:00Z",
                &["YouTube.com ", "a_b.example.org", "youtube.com"],
            ),
            b"GET /v1/lock?nonce=AAAAAAAAAAAAAAAAAAAAAA HTTP/1.1\r\nAuthorization: Bearer secret\r\n\r\n",
        );
        assert!(r.starts_with("HTTP/1.1 200"), "{r}");
        let json = body_json(&r);
        assert_eq!(
            json["domains"],
            serde_json::json!(["YouTube.com ", "a_b.example.org", "youtube.com"]),
            "the legacy field keeps the stored values"
        );
        assert_eq!(
            json["proof"]["lock"]["domains"],
            serde_json::json!(["a_b.example.org", "youtube.com"])
        );
    }

    #[test]
    fn without_a_nonce_the_reply_is_exactly_what_pre_proof_extensions_read() {
        let (r, _) = roundtrip(
            state(Some("secret")),
            b"GET /v1/lock HTTP/1.1\r\nAuthorization: Bearer secret\r\n\r\n",
        );
        assert!(r.starts_with("HTTP/1.1 200"), "{r}");
        let json = body_json(&r);
        assert_eq!(json["active"], true);
        assert!(json.get("proof").is_none());
    }

    #[test]
    fn a_malformed_or_absent_nonce_means_no_proof_not_an_error() {
        for path in [
            "/v1/lock?nonce=short",
            "/v1/lock?nonce=",
            "/v1/lock?other=1",
        ] {
            let req = format!("GET {path} HTTP/1.1\r\nAuthorization: Bearer secret\r\n\r\n");
            let (r, _) = roundtrip(state(Some("secret")), req.as_bytes());
            assert!(r.starts_with("HTTP/1.1 200"), "{r}");
            assert!(body_json(&r).get("proof").is_none(), "{path}");
        }
    }

    #[test]
    fn a_lock_the_signer_cannot_represent_gets_no_proof() {
        let (r, _) = roundtrip(
            state_with_lock("secret", "not a time", &["youtube.com"]),
            b"GET /v1/lock?nonce=AAAAAAAAAAAAAAAAAAAAAA HTTP/1.1\r\nAuthorization: Bearer secret\r\n\r\n",
        );
        assert!(r.starts_with("HTTP/1.1 200"), "{r}");
        let json = body_json(&r);
        assert_eq!(json["active"], true, "the unsigned reply is unchanged");
        assert!(json.get("proof").is_none());
    }
}

#[cfg(test)]
mod package_allowlist_tests {
    use super::*;

    fn v(items: &[&str]) -> Vec<String> {
        items.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn accepts_real_package_names_and_dedupes() {
        let got = sanitize_packages(v(&["com.android.dialer", " ", "com.android.dialer", "dev.learninghub.app"]))
            .unwrap();
        assert_eq!(got, v(&["com.android.dialer", "dev.learninghub.app"]));
    }

    #[test]
    fn rejects_malformed_names() {
        for bad in ["nodots", "a..b", "com.1abc.x", "com.a b.c", "com/evil.x", "com.x;rm"] {
            assert!(sanitize_packages(v(&[bad])).is_err(), "{bad}");
        }
        assert!(sanitize_packages(v(&[&format!("a.{}", "b".repeat(300))])).is_err());
    }

    #[test]
    fn caps_the_list_length() {
        let many: Vec<String> = (0..100).map(|i| format!("com.example.app{i}")).collect();
        assert!(sanitize_packages(many).is_err());
        let ok: Vec<String> = (0..64).map(|i| format!("com.example.app{i}")).collect();
        assert_eq!(sanitize_packages(ok).unwrap().len(), 64);
    }
}

#[cfg(test)]
mod release_tests {
    use super::*;

    const FAR_FUTURE: &str = "2030-01-01T00:00:00Z";
    const EPOCH_2030: i64 = 1_893_456_000;

    fn locked(token: &str, ends_at: &str) -> Arc<Mutex<FocusState>> {
        Arc::new(Mutex::new(FocusState {
            lock: Some(FocusLockPayload {
                ends_at: ends_at.into(),
                apps: vec![],
                domains: vec![],
                token: token.into(),
                strict: false,
            }),
            last_heartbeat: None,
            server_running: false,
            watchdog_running: false,
        }))
    }

    fn unlocked() -> Arc<Mutex<FocusState>> {
        Arc::new(Mutex::new(FocusState {
            lock: None,
            last_heartbeat: None,
            server_running: false,
            watchdog_running: false,
        }))
    }

    fn is_locked(st: &Arc<Mutex<FocusState>>) -> bool {
        st.lock().unwrap().lock.is_some()
    }

    #[test]
    fn parses_rfc3339_against_known_epochs() {
        assert_eq!(parse_rfc3339_secs("1970-01-01T00:00:00Z"), Some(0));
        assert_eq!(parse_rfc3339_secs("2000-03-01T00:00:00Z"), Some(951_868_800));
        assert_eq!(parse_rfc3339_secs("2024-02-29T12:34:56Z"), Some(1_709_210_096));
        assert_eq!(parse_rfc3339_secs("2038-01-19T03:14:07Z"), Some(2_147_483_647));
        assert_eq!(parse_rfc3339_secs(FAR_FUTURE), Some(EPOCH_2030));
    }

    #[test]
    fn parses_fractions_and_offsets() {
        assert_eq!(parse_rfc3339_secs("2030-01-01T00:00:00.123Z"), Some(EPOCH_2030));
        assert_eq!(parse_rfc3339_secs("2030-01-01T02:00:00+02:00"), Some(EPOCH_2030));
        assert_eq!(parse_rfc3339_secs("2029-12-31T22:00:00-02:00"), Some(EPOCH_2030));
    }

    #[test]
    fn rejects_text_that_is_not_a_timestamp() {
        for bad in [
            "",
            "soon",
            "2030-01-01",
            "2030-13-01T00:00:00Z",
            "2030-01-32T00:00:00Z",
            "2030-01-01T24:00:00Z",
            "2030-01-01T00:00:00",
            "2030-01-01T00:00:00.Z",
            "2030-01-01T00:00:00+0200",
            "2030-01-01T00:00:00Zjunk",
        ] {
            assert_eq!(parse_rfc3339_secs(bad), None, "{bad}");
        }
    }

    #[test]
    fn matching_token_releases_the_lock() {
        let st = locked("secret", FAR_FUTURE);
        assert!(release_lock_if_authorized(&st, "secret", 0).is_ok());
        assert!(!is_locked(&st));
    }

    #[test]
    fn wrong_or_empty_token_cannot_release_a_live_lock() {
        for presented in ["nope", "", "secre", "secret "] {
            let st = locked("secret", FAR_FUTURE);
            let r = release_lock_if_authorized(&st, presented, 0);
            assert!(r.is_err(), "{presented:?}");
            assert!(is_locked(&st), "{presented:?}");
        }
    }

    #[test]
    fn releasing_with_no_lock_is_a_no_op_success() {
        let st = unlocked();
        assert!(release_lock_if_authorized(&st, "anything", 0).is_ok());
        assert!(release_lock_if_authorized(&st, "", 0).is_ok());
        assert!(!is_locked(&st));
    }

    #[test]
    fn a_second_release_after_a_good_one_still_succeeds() {
        let st = locked("secret", FAR_FUTURE);
        assert!(release_lock_if_authorized(&st, "secret", 0).is_ok());
        assert!(release_lock_if_authorized(&st, "secret", 0).is_ok());
        assert!(!is_locked(&st));
    }

    #[test]
    fn an_expired_lock_releases_without_the_token() {
        let st = locked("secret", FAR_FUTURE);
        assert!(release_lock_if_authorized(&st, "stale-rotated-token", EPOCH_2030).is_ok());
        assert!(!is_locked(&st));
    }

    #[test]
    fn a_lock_one_second_before_its_end_still_needs_the_token() {
        let st = locked("secret", FAR_FUTURE);
        assert!(release_lock_if_authorized(&st, "wrong", EPOCH_2030 - 1).is_err());
        assert!(is_locked(&st));
    }

    #[test]
    fn a_lock_with_an_unreadable_end_time_never_traps_the_user() {
        let st = locked("secret", "not a time");
        assert!(release_lock_if_authorized(&st, "wrong", 0).is_ok());
        assert!(!is_locked(&st));
    }

    #[test]
    fn a_lock_applied_without_a_token_releases_for_anyone() {
        let st = locked("", FAR_FUTURE);
        assert!(release_lock_if_authorized(&st, "", 0).is_ok());
        assert!(!is_locked(&st));
    }

    #[test]
    fn a_failed_release_leaves_the_lock_data_untouched() {
        let st = locked("secret", FAR_FUTURE);
        let _ = release_lock_if_authorized(&st, "wrong", 0);
        let s = st.lock().unwrap();
        let lock = s.lock.as_ref().unwrap();
        assert_eq!(lock.token, "secret");
        assert_eq!(lock.ends_at, FAR_FUTURE);
    }
}

#[cfg(test)]
mod watchdog_decision_tests {
    use super::*;

    fn apps(names: &[&str]) -> Vec<String> {
        names.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn an_unreadable_image_name_is_never_an_offender() {
        // The loop cannot read the process image; a failed read must not minimize anything.
        assert_eq!(
            watchdog_action("", &apps(&[]), true, None),
            WatchdogAction::Ignore
        );
    }

    #[test]
    fn system_processes_survive_every_session_including_strict() {
        for exe in SYSTEM_APPS {
            assert_eq!(
                watchdog_action(exe, &apps(&[]), false, None),
                WatchdogAction::Ignore,
                "{exe} is a system process"
            );
            assert_eq!(
                watchdog_action(exe, &apps(&[]), true, None),
                WatchdogAction::Ignore,
                "{exe} must survive a strict session"
            );
        }
    }

    #[test]
    fn the_system_allowlist_is_lowercase_and_free_of_duplicates() {
        let mut seen = SYSTEM_APPS.to_vec();
        seen.sort_unstable();
        seen.dedup();
        assert_eq!(seen.len(), SYSTEM_APPS.len());
        for exe in SYSTEM_APPS {
            assert_eq!(exe, exe.to_lowercase().as_str());
        }
    }

    #[test]
    fn the_user_allowlist_matches_a_bare_name_or_a_full_path() {
        let allow = apps(&["Slack.EXE", "C:\\Program Files\\Zoom\\zoom.exe"]);
        assert_eq!(
            watchdog_action("slack.exe", &allow, true, None),
            WatchdogAction::Ignore
        );
        assert_eq!(
            watchdog_action("zoom.exe", &allow, true, None),
            WatchdogAction::Ignore
        );
    }

    #[test]
    fn an_unlisted_app_is_minimized_and_strict_sessions_also_close_it() {
        assert_eq!(
            watchdog_action("steam.exe", &apps(&[]), false, None),
            WatchdogAction::Minimize
        );
        assert_eq!(
            watchdog_action("steam.exe", &apps(&[]), true, None),
            WatchdogAction::MinimizeAndClose
        );
    }

    #[test]
    fn chrome_is_allowed_only_while_the_extension_heartbeat_is_fresh() {
        assert_eq!(
            watchdog_action("chrome.exe", &apps(&[]), true, Some(0)),
            WatchdogAction::Ignore
        );
        assert_eq!(
            watchdog_action("chrome.exe", &apps(&[]), true, Some(CHROME_HEARTBEAT_SECS)),
            WatchdogAction::Ignore,
            "exactly at the heartbeat window still counts"
        );
        assert_eq!(
            watchdog_action("chrome.exe", &apps(&[]), true, Some(CHROME_HEARTBEAT_SECS + 1)),
            WatchdogAction::MinimizeAndClose
        );
        assert_eq!(
            watchdog_action("chrome.exe", &apps(&[]), false, None),
            WatchdogAction::Minimize,
            "no heartbeat yet means no extension, so Chrome is treated as unlisted"
        );
    }

    #[test]
    fn the_heartbeat_rule_never_covers_another_browser() {
        assert_eq!(
            watchdog_action("firefox.exe", &apps(&[]), false, Some(0)),
            WatchdogAction::Minimize
        );
    }

    #[test]
    fn system_processes_win_over_the_heartbeat_and_the_user_list() {
        // The order is fixed: a system process is ignored even when the user list names it too.
        let allow = apps(&["explorer.exe"]);
        assert_eq!(
            watchdog_action("explorer.exe", &allow, true, Some(0)),
            WatchdogAction::Ignore
        );
    }
}
