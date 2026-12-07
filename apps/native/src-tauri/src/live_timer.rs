//! Live timer notification — the OS-facing countdown for a running focus block.
//!
//! The timer's source of truth is an absolute end instant, and this module never invents a
//! different one: it forwards that instant to the platform and lets the platform count.
//!
//! - **Android** hands the payload to the Kotlin `FocusTimerNotificationPlugin`, which posts an
//!   ongoing notification rendered by SystemUI from `setWhen(endsAt)` + `setUsesChronometer(true)`.
//!   No per-second work happens here, in Kotlin or in the webview.
//! - **Windows** has no chronometer: a notification body is static text and re-posting it every
//!   second would spam Action Center and wake the CPU for nothing. The tray tooltip is the one
//!   Windows surface that is always visible while the app is minimised, so it carries the time and
//!   is refreshed on a slow cadence ([`DESKTOP_REFRESH_SECONDS`]). The refresh thread exists only
//!   while a block runs, so an idle app wakes nothing.
//!
//! What crosses the bridge is [`LiveTimerState`]: an end instant, not a remaining count. A count
//! would have to be re-pushed every second to stay true, which is exactly the cost this design
//! exists to avoid.

use serde::{Deserialize, Serialize};

/// Tray id the desktop shell builds (`setup_desktop_shell`); the tooltip is addressed through it.
pub const TRAY_ID: &str = "main";

/// Windows truncates a tray tooltip silently, so the text is cut here instead, where it is testable.
pub const MAX_TOOLTIP_CHARS: usize = 120;

/// How often the Windows tray tooltip is refreshed while a block runs.
///
/// A minute is the coarsest cadence that still reads as "live" at a glance, and it is the whole
/// cost of the Windows side: one wakeup a minute, only while a session is running, and nothing at
/// all when one is not.
pub const DESKTOP_REFRESH_SECONDS: u64 = 60;

/// The payload the web layer pushes, one field per thing a platform renders.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LiveTimerState {
    /// `focusing`, `breaking` or `paused` — anything else is not a countdown.
    pub phase: String,
    /// Completed blocks in this run, 1-based while focusing.
    pub cycle: i64,
    /// The block's task label, or null.
    pub task: Option<String>,
    /// Wall-clock deadline of the running phase (epoch ms); null while paused.
    pub ends_at_ms: Option<i64>,
    /// Seconds left when the pause began; null unless paused.
    pub paused_remaining_seconds: Option<i64>,
    /// Elapsed fraction 0..1 of the phase.
    pub progress: f64,
    /// Phase label from the web layer ("Focus 3", "Break", "Paused").
    pub label: String,
}

impl LiveTimerState {
    /// A phase that has a deadline to count to. `paused` has none: it shows a frozen remainder.
    fn is_running(&self) -> bool {
        self.phase == "focusing" || self.phase == "breaking"
    }
}

/// Parse a payload from the webview. A malformed one is refused before it reaches a platform.
pub fn parse_payload(json: &str) -> Result<LiveTimerState, String> {
    serde_json::from_str::<LiveTimerState>(json).map_err(|e| format!("live timer payload: {e}"))
}

/// Seconds left, from the deadline. Negative values clamp to zero: a block that has just run out
/// reads `00:00`, never a negative clock.
pub fn remaining_seconds(state: &LiveTimerState, now_ms: i64) -> Option<i64> {
    if state.is_running() {
        let ends_at = state.ends_at_ms?;
        return Some(((ends_at - now_ms) / 1000).max(0));
    }
    if state.phase == "paused" {
        return Some(state.paused_remaining_seconds?.max(0));
    }
    None
}

/// `mm:ss`, or `h:mm:ss` past an hour — the same digits the in-app clock shows.
pub fn format_remaining(seconds: i64) -> String {
    let total = seconds.max(0);
    let (hours, minutes, secs) = (total / 3600, (total % 3600) / 60, total % 60);
    if hours > 0 {
        format!("{hours}:{minutes:02}:{secs:02}")
    } else {
        format!("{minutes:02}:{secs:02}")
    }
}

/// The tray tooltip for this state, or `None` when there is nothing to say (which clears it).
///
/// The task comes first when there is one: at a glance the user knows *what* they are timing, and
/// the phase label alone ("Focus 3") says nothing they cannot see from the clock.
pub fn tooltip_text(state: &LiveTimerState, now_ms: i64) -> Option<String> {
    let remaining = remaining_seconds(state, now_ms)?;
    // A block that has run out has nothing left to count. The completion alert is the app's job
    // (through the notification gate), and a tooltip parked at 00:00 would describe a session that
    // is already over.
    if remaining == 0 && state.is_running() {
        return None;
    }
    let clock = format_remaining(remaining);
    let headline = format!("{}: {clock} left", state.label);
    let text = match state.task.as_deref() {
        Some(task) if !task.trim().is_empty() => format!("{} · {headline}", task.trim()),
        _ => headline,
    };
    Some(truncate_chars(&text, MAX_TOOLTIP_CHARS))
}

/// Cut to `max` characters (not bytes): a tooltip cut mid-codepoint is invalid text.
fn truncate_chars(text: &str, max: usize) -> String {
    if text.chars().count() <= max {
        return text.to_string();
    }
    let kept: String = text.chars().take(max.saturating_sub(1)).collect();
    format!("{kept}…")
}

/// Milliseconds since the Unix epoch, saturating to 0 if the clock predates it (never, but a
/// panic here would take the timer down with it).
fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

/* ------------------------------------------------------------------ */
/* Android                                                             */
/* ------------------------------------------------------------------ */

/// Managed handle to the Kotlin `FocusTimerNotificationPlugin`.
#[cfg(target_os = "android")]
struct FocusTimerNotification(tauri::plugin::PluginHandle<tauri::Wry>);

/// Registers the app-local Kotlin plugin (`gen/android/.../FocusTimerNotificationPlugin.kt`).
#[cfg(target_os = "android")]
pub fn focus_timer_android_plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri::plugin::Builder::<tauri::Wry>::new("focus-timer-notification")
        .setup(|app, api| {
            use tauri::Manager;
            let handle =
                api.register_android_plugin("dev.learninghub.app", "FocusTimerNotificationPlugin")?;
            app.manage(FocusTimerNotification(handle));
            Ok(())
        })
        .build()
}

/* ------------------------------------------------------------------ */
/* Desktop (Windows)                                                   */
/* ------------------------------------------------------------------ */

/// The state the tray tooltip is rendering, plus a generation counter that retires a refresh
/// thread the moment a newer state replaces it.
#[cfg(desktop)]
#[derive(Default)]
pub struct DesktopLiveTimer {
    state: std::sync::Mutex<Option<LiveTimerState>>,
    generation: std::sync::atomic::AtomicU64,
}

#[cfg(desktop)]
impl DesktopLiveTimer {
    fn replace(&self, next: Option<LiveTimerState>) -> u64 {
        if let Ok(mut guard) = self.state.lock() {
            *guard = next;
        }
        self.generation
            .fetch_add(1, std::sync::atomic::Ordering::SeqCst)
            + 1
    }

    fn snapshot(&self) -> Option<LiveTimerState> {
        self.state.lock().ok().and_then(|guard| guard.clone())
    }

    fn generation(&self) -> u64 {
        self.generation.load(std::sync::atomic::Ordering::SeqCst)
    }
}

/// Set (or clear) the tray tooltip. A shell without a tray, or one that refuses, is not an error:
/// the timer keeps running and the tooltip simply stays as it was.
#[cfg(desktop)]
fn apply_tooltip(app: &tauri::AppHandle, text: Option<String>) {
    use tauri::Manager;
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let _ = tray.set_tooltip(text.as_deref());
    }
}

/// Repaint the tooltip from the current state, and start the slow refresher if a block is running.
///
/// The refresher is a plain sleeping thread rather than a runtime timer: it holds no CPU between
/// ticks, it dies as soon as the generation moves on, and it does not need a new dependency in
/// `Cargo.toml` (which this crate cannot regenerate offline).
#[cfg(desktop)]
fn desktop_show(app: &tauri::AppHandle, state: LiveTimerState) {
    use tauri::Manager;
    let live = app.state::<DesktopLiveTimer>();
    let generation = live.replace(Some(state.clone()));
    apply_tooltip(app, tooltip_text(&state, now_ms()));
    if !state.is_running() {
        return;
    }
    let handle = app.clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(std::time::Duration::from_secs(DESKTOP_REFRESH_SECONDS));
        let live = handle.state::<DesktopLiveTimer>();
        if live.generation() != generation {
            return;
        }
        let Some(current) = live.snapshot() else {
            return;
        };
        if !current.is_running() {
            return;
        }
        let text = tooltip_text(&current, now_ms());
        let finished = text.is_none();
        apply_tooltip(&handle, text);
        if finished {
            // The block ran out while nobody was watching: stop counting and let the app's own
            // completion alert be the signal when it next runs.
            return;
        }
    });
}

#[cfg(desktop)]
fn desktop_stop(app: &tauri::AppHandle) {
    use tauri::Manager;
    let live = app.state::<DesktopLiveTimer>();
    // Replacing with None retires any refresher thread still sleeping on the old generation.
    live.replace(None);
    apply_tooltip(app, None);
}

/* ------------------------------------------------------------------ */
/* Commands                                                            */
/* ------------------------------------------------------------------ */

/// Show, move or repaint the countdown from a payload the web layer already validated.
#[tauri::command]
pub async fn focus_timer_notification_show(
    app: tauri::AppHandle,
    payload_json: String,
) -> Result<(), String> {
    // Parsed on every platform: a malformed payload is refused here, where the caller can be told
    // why, rather than inside a shell that can only fail quietly.
    #[cfg(desktop)]
    let parsed = parse_payload(&payload_json)?;
    #[cfg(not(desktop))]
    let _ = parse_payload(&payload_json)?;
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        app.state::<FocusTimerNotification>()
            .0
            .run_mobile_plugin::<serde_json::Value>(
                "show",
                serde_json::json!({ "payloadJson": payload_json }),
            )
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
    #[cfg(desktop)]
    {
        desktop_show(&app, parsed);
        Ok(())
    }
    #[cfg(not(any(target_os = "android", desktop)))]
    {
        let _ = (app, payload_json);
        Err("the live timer notification is Android and Windows only".to_string())
    }
}

/// Withdraw the countdown: idle, cancelled, or the block was adopted by another device.
#[tauri::command]
pub async fn focus_timer_notification_stop(app: tauri::AppHandle) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        app.state::<FocusTimerNotification>()
            .0
            .run_mobile_plugin::<serde_json::Value>("stop", ())
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
    #[cfg(desktop)]
    {
        desktop_stop(&app);
        Ok(())
    }
    #[cfg(not(any(target_os = "android", desktop)))]
    {
        let _ = app;
        Err("the live timer notification is Android and Windows only".to_string())
    }
}

/// The action the notification took while no webview was listening, if any.
///
/// Windows notifications carry no actions, so the answer there is always `None`; Android parks the
/// action in SharedPreferences and clears it as it is read, so it is applied exactly once.
#[tauri::command]
pub async fn focus_timer_pending_action(app: tauri::AppHandle) -> Result<Option<String>, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let answer = app
            .state::<FocusTimerNotification>()
            .0
            .run_mobile_plugin::<serde_json::Value>("takePendingAction", ())
            .map_err(|e| e.to_string())?;
        return Ok(answer
            .get("action")
            .and_then(|value| value.as_str())
            .filter(|action| !action.is_empty())
            .map(str::to_string));
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Ok(None)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn running(ends_in_seconds: i64, task: Option<&str>) -> LiveTimerState {
        LiveTimerState {
            phase: "focusing".to_string(),
            cycle: 2,
            task: task.map(str::to_string),
            ends_at_ms: Some(1_000_000 + ends_in_seconds * 1000),
            paused_remaining_seconds: None,
            progress: 0.25,
            label: "Focus 3".to_string(),
        }
    }

    fn paused(remaining_seconds: i64) -> LiveTimerState {
        LiveTimerState {
            phase: "paused".to_string(),
            cycle: 2,
            task: None,
            ends_at_ms: None,
            paused_remaining_seconds: Some(remaining_seconds),
            progress: 0.5,
            label: "Paused".to_string(),
        }
    }

    #[test]
    fn the_clock_is_mm_ss_and_grows_an_hour_field() {
        assert_eq!(format_remaining(0), "00:00");
        assert_eq!(format_remaining(9), "00:09");
        assert_eq!(format_remaining(65), "01:05");
        assert_eq!(format_remaining(25 * 60), "25:00");
        assert_eq!(format_remaining(3600), "1:00:00");
        assert_eq!(format_remaining(3725), "1:02:05");
        // A deadline that has just passed reads 00:00, never a negative clock.
        assert_eq!(format_remaining(-5), "00:00");
    }

    #[test]
    fn remaining_comes_from_the_deadline_not_from_a_tick() {
        let state = running(600, None);
        assert_eq!(remaining_seconds(&state, 1_000_000), Some(600));
        assert_eq!(remaining_seconds(&state, 1_300_000), Some(300));
        assert_eq!(remaining_seconds(&state, 2_000_000), Some(0));
    }

    #[test]
    fn a_paused_block_shows_the_frozen_remainder() {
        assert_eq!(remaining_seconds(&paused(754), 9_999_999), Some(754));
        // The label already says it is paused; saying it twice in one line is noise.
        assert_eq!(tooltip_text(&paused(754), 9_999_999).as_deref(), Some("Paused: 12:34 left"));
    }

    #[test]
    fn the_tooltip_names_the_task_before_the_phase() {
        assert_eq!(
            tooltip_text(&running(600, Some("Read ch. 4")), 1_000_000).as_deref(),
            Some("Read ch. 4 · Focus 3: 10:00 left")
        );
        assert_eq!(
            tooltip_text(&running(600, None), 1_000_000).as_deref(),
            Some("Focus 3: 10:00 left")
        );
        // A task that is only whitespace is no task at all.
        assert_eq!(
            tooltip_text(&running(600, Some("   ")), 1_000_000).as_deref(),
            Some("Focus 3: 10:00 left")
        );
    }

    #[test]
    fn a_block_that_has_run_out_clears_its_tooltip() {
        // At the deadline there is nothing left to count, and the completion alert takes over.
        assert_eq!(tooltip_text(&running(0, None), 1_000_000), None);
        assert_eq!(tooltip_text(&running(-30, None), 1_000_000), None);
        // One second earlier it still says what is left.
        assert_eq!(
            tooltip_text(&running(1, None), 1_000_000).as_deref(),
            Some("Focus 3: 00:01 left")
        );
    }

    #[test]
    fn a_phase_with_no_countdown_has_no_tooltip() {
        let idle = LiveTimerState {
            phase: "idle".to_string(),
            cycle: 0,
            task: None,
            ends_at_ms: None,
            paused_remaining_seconds: None,
            progress: 0.0,
            label: "Idle".to_string(),
        };
        assert_eq!(tooltip_text(&idle, 0), None);
        assert_eq!(remaining_seconds(&idle, 0), None);
    }

    #[test]
    fn a_long_task_is_cut_rather_than_truncated_by_the_shell() {
        let long = "x".repeat(400);
        let text = tooltip_text(&running(600, Some(&long)), 1_000_000).expect("a running tooltip");
        assert_eq!(text.chars().count(), MAX_TOOLTIP_CHARS);
        assert!(text.ends_with('…'));
    }

    #[test]
    fn a_payload_the_web_layer_would_never_send_is_refused() {
        assert!(parse_payload(r#"{"phase":"focusing","cycle":1,"task":null,"endsAtMs":1,"pausedRemainingSeconds":null,"progress":0.5,"label":"Focus 2"}"#).is_ok());
        assert!(parse_payload(r#"{"phase":"focusing"}"#).is_err());
        assert!(parse_payload("not json").is_err());
    }
}
