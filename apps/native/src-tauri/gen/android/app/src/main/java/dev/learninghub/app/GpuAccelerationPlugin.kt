package dev.learninghub.app

import android.app.Activity
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

/**
 * GPU acceleration for the app's WebView (Settings → Appearance).
 *
 * What is actually on today, read from this shell rather than assumed:
 * - `AndroidManifest.xml` sets no `android:hardwareAccelerated`, so the window is
 *   hardware accelerated (Android's default since targetSdk 14).
 * - Nothing in this shell calls `View.setLayerType`, and wry (the Tauri Android
 *   WebView, `RustWebView : WebView`) sets only JS/storage/geolocation/media
 *   settings — no layer type and no pre-rasterisation.
 * - `WebSettings.offscreenPreRaster` is therefore FALSE at runtime: the WebView
 *   rasterises tiles on demand as a long page scrolls, which is the re-raster
 *   burst a mid-range phone feels as stutter.
 *
 * So a switch labelled "GPU acceleration" would be a placebo if it only toggled
 * window hardware acceleration — that is already on and cannot be changed per
 * view at runtime. The two levers that are real, per view, and reversible at
 * runtime are the ones this command drives:
 *
 * - `WebSettings.setOffscreenPreRaster(enabled)` — rasterise tiles while the
 *   WebView is attached but offscreen. Off by default on Android L+; turning it
 *   on is the actual change.
 * - `View.setLayerType` — LAYER_TYPE_NONE (the platform's hardware-accelerated
 *   path) when on, LAYER_TYPE_SOFTWARE when off. A software layer is the
 *   documented way to force one view onto the software rendering pipeline, which
 *   is what "turn GPU acceleration off" has to mean for a view that lives in an
 *   already-accelerated window.
 *
 * There is no shippable flag path for Chromium's GPU rasterisation or the GPU
 * blocklist: WebView reads command-line flags only from
 * `/data/local/tmp/webview-command-line` on userdebug/eng builds (Chromium's
 * android_webview/docs/commandline-flags.md), which a production app cannot
 * write. Both levers below are public API.
 *
 * Registering layer: `gpu.rs` registers this class on app start via
 * `PluginApi::register_android_plugin("dev.learninghub.app", "GpuAccelerationPlugin")`
 * and exposes it to the webview as the `gpu_android_apply` command.
 */
@TauriPlugin
class GpuAccelerationPlugin(private val activity: Activity) : Plugin(activity) {

  @InvokeArg
  class ApplyArgs {
    /**
     * true: offscreen pre-rasterisation on, view left on the platform's
     * hardware-accelerated path. false: pre-rasterisation off and the view
     * forced onto a software layer.
     */
    var enabled: Boolean = true
  }

  /**
   * Apply the preference to the activity's WebView and resolve the state that
   * actually landed (the setters are applied before the readback, so the reply
   * is the runtime truth, not an echo of the request).
   */
  @Command
  fun applyPreference(invoke: Invoke) {
    val enabled = invoke.parseArgs(ApplyArgs::class.java).enabled
    // View and WebSettings calls must run on the UI thread; when the command
    // already arrives there runOnUiThread executes inline, so the reply is still
    // resolved inside this call.
    activity.runOnUiThread {
      val webView = findWebView(activity.window?.decorView)
      if (webView == null) {
        invoke.reject("no WebView in the activity's view tree yet")
        return@runOnUiThread
      }
      try {
        webView.settings.offscreenPreRaster = enabled
        webView.setLayerType(
          if (enabled) View.LAYER_TYPE_NONE else View.LAYER_TYPE_SOFTWARE,
          null,
        )
        val data = JSObject()
        data.put("enabled", enabled)
        data.put("offscreenPreRaster", webView.settings.offscreenPreRaster)
        data.put("layerType", webView.layerType)
        invoke.resolve(data)
      } catch (e: Exception) {
        Log.e(TAG, "could not apply the GPU preference", e)
        // The message alone: the stack is already in logcat on the line above, and the
        // single-argument form compiles under every Tauri Android version we target.
        invoke.reject(e.message ?: "could not apply the GPU preference")
      }
    }
  }

  /** The first WebView anywhere in the activity's view tree (wry attaches it under the decor view). */
  private fun findWebView(view: View?): WebView? {
    if (view == null) return null
    if (view is WebView) return view
    if (view is ViewGroup) {
      for (i in 0 until view.childCount) {
        findWebView(view.getChildAt(i))?.let { return it }
      }
    }
    return null
  }

  companion object {
    private const val TAG = "GpuAcceleration"
  }
}
