package dev.learninghub.app

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.os.Build
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import org.json.JSONObject
import java.time.Instant

/**
 * StudyWidgetPlugin — the bridge the settings page and the dashboard publisher call.
 *
 * Payloads cross as JSON STRINGS rather than nested objects: the two blobs (a config, a snapshot)
 * are already JSON on the web side, `org.json` parses them here without a code-generation step, and
 * a malformed payload becomes a clean rejection instead of a crash inside the launcher's widget
 * host. Commands are the Rust wrappers in `apps/native/src-tauri/src/widget.rs`
 * (`widget_status`, `widget_save_config`, `widget_publish`, `widget_request_pin`).
 *
 * Every command repaints the placed widgets before it answers, so what the settings page shows
 * after a save is what the home screen shows, not what it will show at the next tick.
 */
@TauriPlugin
class StudyWidgetPlugin(private val activity: Activity) : Plugin(activity) {

    @InvokeArg
    class ConfigArgs {
        var configJson: String = ""
    }

    @InvokeArg
    class SnapshotArgs {
        var snapshotJson: String = ""
    }

    /** Placed count, last publish instant and the stored config, for the settings page. */
    @Command
    fun status(invoke: Invoke) {
        val data = JSObject()
        data.put("placed", StudyWidgetRenderer.placedCount(activity))
        val lastPublished = StudyWidgetStore.lastPublishedAt(activity)
        if (lastPublished > 0L) {
            data.put("lastPublishedAt", Instant.ofEpochMilli(lastPublished).toString())
        } else {
            data.put("lastPublishedAt", JSONObject.NULL)
        }
        data.put("config", StudyWidgetStore.configJson(StudyWidgetStore.readConfig(activity)))
        invoke.resolve(data)
    }

    /** Store the config the settings page saved, repaint, and hand back what was stored. */
    @Command
    fun saveConfig(invoke: Invoke) {
        val args = invoke.parseArgs(ConfigArgs::class.java)
        try {
            val config = StudyWidgetStore.parseConfig(JSONObject(args.configJson))
            StudyWidgetStore.writeConfig(activity, config)
            StudyWidgetRenderer.renderAll(activity)
            StudyWidgetScheduler.schedule(activity)
            val data = JSObject()
            data.put("config", StudyWidgetStore.configJson(config))
            invoke.resolve(data)
        } catch (e: Exception) {
            invoke.reject("could not save widget config")
        }
    }

    /** Store a dashboard snapshot and repaint; answers with how many widgets repainted. */
    @Command
    fun publish(invoke: Invoke) {
        val args = invoke.parseArgs(SnapshotArgs::class.java)
        try {
            StudyWidgetStore.writeSnapshot(activity, JSONObject(args.snapshotJson))
            StudyWidgetRenderer.renderAll(activity)
            val data = JSObject()
            data.put("placed", StudyWidgetRenderer.placedCount(activity))
            invoke.resolve(data)
        } catch (e: Exception) {
            invoke.reject("could not publish widget snapshot")
        }
    }

    /**
     * Ask the launcher to place a widget (`requestPinAppWidget`, API 26+). The launcher draws its
     * own confirmation; `requested: true` means the prompt was shown, not that a widget exists.
     * `reason: "unsupported"` is a real answer on launchers that do not implement pinning, and the
     * settings page tells the learner to add it from the home screen instead.
     */
    @Command
    fun requestPin(invoke: Invoke) {
        val data = JSObject()
        val manager = AppWidgetManager.getInstance(activity)
        val provider = ComponentName(activity, StudyWidgetProvider::class.java)
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !manager.isRequestPinAppWidgetSupported) {
            data.put("requested", false)
            data.put("reason", "unsupported")
            invoke.resolve(data)
            return
        }
        val requested =
            try {
                manager.requestPinAppWidget(provider, null, null)
            } catch (e: Exception) {
                false
            }
        data.put("requested", requested)
        if (!requested) data.put("reason", "failed")
        invoke.resolve(data)
    }
}
