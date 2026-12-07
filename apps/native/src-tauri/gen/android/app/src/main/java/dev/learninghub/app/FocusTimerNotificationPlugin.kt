package dev.learninghub.app

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

/**
 * FocusTimerNotificationPlugin — the bridge between the webview's focus timer and
 * [FocusTimerService].
 *
 * The web layer owns the timer's state; this plugin only hands the shell the one fact a
 * notification needs, an end instant, and takes back the one thing the shade can do that the
 * webview cannot see: a Pause, Resume or Stop pressed while the app was not running.
 *
 * Actions are delivered twice on purpose, because the two channels cover different situations:
 *
 *  - as a `focus-timer-action` event when a webview is alive to hear it, so the page updates
 *    immediately;
 *  - as a parked string in SharedPreferences (read and cleared by `takePendingAction`) for the
 *    case where the process was reclaimed and the webview is only rebuilt later.
 *
 * Applying the same action twice is a no-op in the engine, so the overlap is harmless.
 */
@TauriPlugin
class FocusTimerNotificationPlugin(private val activity: Activity) : Plugin(activity) {

    @InvokeArg
    class ShowArgs {
        var payloadJson: String = "{}"
    }

    override fun load(webview: WebView) {
        instance = this
        super.load(webview)
    }

    /** Show, move or repaint the countdown from a payload the web layer already validated. */
    @Command
    fun show(invoke: Invoke) {
        val args = invoke.parseArgs(ShowArgs::class.java)
        FocusTimerService.show(activity, args.payloadJson)
        invoke.resolve()
    }

    /** Withdraw the countdown (idle, cancelled, or adopted by another device). */
    @Command
    fun stop(invoke: Invoke) {
        FocusTimerService.hide(activity)
        invoke.resolve()
    }

    /** The action the shade took while no webview was listening, or an empty answer. */
    @Command
    fun takePendingAction(invoke: Invoke) {
        val data = JSObject()
        data.put("action", FocusTimerService.readPendingAction(activity) ?: "")
        invoke.resolve(data)
    }

    companion object {
        /** Event name the webview listens on; keep in step with `platform/live-timer.ts`. */
        const val ACTION_EVENT = "focus-timer-action"

        @Volatile
        private var instance: FocusTimerNotificationPlugin? = null

        /**
         * Fire a shade action at the webview, if there is one. The service calls this from a
         * notification action, which runs on the main thread already; posting keeps it true if
         * that ever changes and keeps a dead webview from throwing inside the service.
         */
        fun emitAction(action: String) {
            val plugin = instance ?: return
            Handler(Looper.getMainLooper()).post {
                try {
                    val payload = JSObject()
                    payload.put("action", action)
                    plugin.trigger(ACTION_EVENT, payload)
                } catch (e: Exception) {
                    // No webview, or one that has been torn down: the parked action covers it.
                }
            }
        }
    }
}
