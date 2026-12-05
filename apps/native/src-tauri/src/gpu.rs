//! GPU acceleration for the app's WebView (Settings → Appearance).
//!
//! The honest finding this module exists for: an Android WebView inside a
//! normal activity is already hardware accelerated (the manifest sets no
//! `android:hardwareAccelerated`, and Android's default is on), and nothing in
//! this shell calls `setLayerType` or turns on offscreen pre-rasterisation. So
//! the meaningful, per-view, runtime-reversible levers are exactly two —
//! `WebSettings.setOffscreenPreRaster` and `View.setLayerType` — and the Kotlin
//! `GpuAccelerationPlugin` drives both. Chromium's GPU rasterisation and GPU
//! blocklist have no app-facing switch: WebView reads command-line flags only
//! from `/data/local/tmp/webview-command-line` on userdebug/eng builds.
//!
//! Android-only; other hosts answer with a clean error so the web layer can tell
//! a platform gap from a failure.

#[cfg(target_os = "android")]
use tauri::Manager;

/// Managed handle to the Kotlin `GpuAccelerationPlugin` registered at setup.
#[cfg(target_os = "android")]
#[derive(Clone)]
struct GpuAccelerationAndroid(tauri::plugin::PluginHandle<tauri::Wry>);

/// Registers the app-local Kotlin plugin
/// (`gen/android/.../GpuAccelerationPlugin.kt`).
#[cfg(target_os = "android")]
pub fn gpu_acceleration_plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri::plugin::Builder::<tauri::Wry>::new("gpu-acceleration")
        .setup(|app, api| {
            let handle =
                api.register_android_plugin("dev.learninghub.app", "GpuAccelerationPlugin")?;
            app.manage(GpuAccelerationAndroid(handle));
            Ok(())
        })
        .build()
}

/// Applies the stored preference to the activity's WebView: offscreen
/// pre-rasterisation on and the platform's hardware-accelerated path when
/// `enabled`, pre-rasterisation off and a software layer when not.
///
/// Resolves the state that actually landed (`offscreenPreRaster`, `layerType`),
/// so the web layer can report the runtime truth instead of echoing the request.
/// The change takes effect immediately; no reload is involved.
#[tauri::command]
pub async fn gpu_android_apply(
    app: tauri::AppHandle,
    enabled: bool,
) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        let state = app.state::<GpuAccelerationAndroid>();
        state
            .0
            .run_mobile_plugin::<serde_json::Value>(
                "applyPreference",
                serde_json::json!({ "enabled": enabled }),
            )
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, enabled);
        Err("GPU acceleration for the WebView is Android-only".to_string())
    }
}
