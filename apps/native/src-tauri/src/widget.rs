//! Home-screen widget bridge (Android).
//!
//! Tauri hands the app a webview; a home-screen widget is a launcher surface drawn by
//! `RemoteViews` in the launcher's process, which no webview API can reach. So the widget is
//! native Kotlin (`gen/android/.../StudyWidgetProvider.kt` and friends), and this module is the
//! thin Rust seam between the web bundle and the Kotlin `StudyWidgetPlugin`:
//!
//! - `widget_status` — how many widgets are placed, when the app last published, the stored config.
//! - `widget_save_config` — store the config the settings page saved, repaint, echo it back.
//! - `widget_publish` — store a dashboard snapshot and repaint.
//! - `widget_request_pin` — ask the launcher to place a widget (API 26+ `requestPinAppWidget`).
//!
//! The payloads cross as JSON strings, not nested objects: both blobs are already JSON on the web
//! side, `org.json` parses them on the Kotlin side without a code-generation step, and a malformed
//! payload becomes a clean rejection instead of a crash inside the widget host. Anything above
//! [`MAX_WIDGET_PAYLOAD_BYTES`] is refused before it reaches the bridge.
//!
//! Off Android every command answers with a clean error rather than pretending to work: the
//! settings page turns that into a sentence about the platform (Windows 11 needs an MSIX package;
//! the iOS extension has no Xcode target in this repo yet — see docs/native/widgets.md).

/// The largest config or snapshot the bridge accepts, in bytes. A snapshot is a dozen integers and
/// a title; 64 KiB is generous for both and small enough that nothing large can be smuggled through
/// the plugin channel into the app's preferences.
pub const MAX_WIDGET_PAYLOAD_BYTES: usize = 64 * 1024;

/// Managed handle to the Kotlin `StudyWidgetPlugin`.
#[cfg(target_os = "android")]
#[derive(Clone)]
struct StudyWidget(tauri::plugin::PluginHandle<tauri::Wry>);

/// Registers the app-local Kotlin plugin (`gen/android/.../StudyWidgetPlugin.kt`).
#[cfg(target_os = "android")]
pub fn widget_android_plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri::plugin::Builder::<tauri::Wry>::new("learning-hub-widgets")
        .setup(|app, api| {
            use tauri::Manager;
            let handle = api.register_android_plugin("dev.learninghub.app", "StudyWidgetPlugin")?;
            app.manage(StudyWidget(handle));
            Ok(())
        })
        .build()
}

/// Rejects a payload that is too large to be a config or a snapshot.
fn check_payload(payload: &str) -> Result<(), String> {
    if payload.len() > MAX_WIDGET_PAYLOAD_BYTES {
        return Err(format!(
            "widget payload is {} bytes, over the {MAX_WIDGET_PAYLOAD_BYTES}-byte limit",
            payload.len()
        ));
    }
    Ok(())
}

/// Placed widget count, last publish instant and the stored config (Android).
#[tauri::command]
pub async fn widget_status(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<StudyWidget>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>("status", ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Err("home-screen widgets are Android-only".to_string())
    }
}

/// Store the widget config and repaint every placed widget (Android).
#[tauri::command]
pub async fn widget_save_config(
    app: tauri::AppHandle,
    config_json: String,
) -> Result<serde_json::Value, String> {
    check_payload(&config_json)?;
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<StudyWidget>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>(
                "saveConfig",
                serde_json::json!({ "configJson": config_json }),
            )
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, config_json);
        Err("home-screen widgets are Android-only".to_string())
    }
}

/// Store a dashboard snapshot and repaint; answers with the repainted widget count (Android).
#[tauri::command]
pub async fn widget_publish(
    app: tauri::AppHandle,
    snapshot_json: String,
) -> Result<serde_json::Value, String> {
    check_payload(&snapshot_json)?;
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<StudyWidget>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>(
                "publish",
                serde_json::json!({ "snapshotJson": snapshot_json }),
            )
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, snapshot_json);
        Err("home-screen widgets are Android-only".to_string())
    }
}

/// Ask the launcher to place a widget without leaving the app (Android 8+).
#[tauri::command]
pub async fn widget_request_pin(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let state = app.state::<StudyWidget>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>("requestPin", ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Err("home-screen widgets are Android-only".to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_config_sized_payload_is_accepted() {
        assert!(check_payload(r#"{"content":["due","next"],"accent":"indigo"}"#).is_ok());
    }

    #[test]
    fn an_oversized_payload_is_refused_before_the_bridge() {
        let big = "x".repeat(MAX_WIDGET_PAYLOAD_BYTES + 1);
        let err = check_payload(&big).expect_err("oversized payload must be refused");
        assert!(err.contains("over the"));
    }
}
