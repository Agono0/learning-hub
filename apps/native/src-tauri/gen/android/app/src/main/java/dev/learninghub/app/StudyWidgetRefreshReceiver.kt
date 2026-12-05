package dev.learninghub.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

/**
 * StudyWidgetRefreshReceiver — repaint and re-arm the widget after the events that clear Android's
 * repeating alarms.
 *
 * A repeating `AlarmManager` alarm survives the app's process being killed, but not a reboot or a
 * package update, and a clock or timezone change moves the cadence off the wall clock. So:
 *
 *  - `BOOT_COMPLETED` — the phone restarted; repaint from the stored snapshot and rearm.
 *  - `MY_PACKAGE_REPLACED` — the app was updated (an OTA install is this app's normal update path);
 *    the alarm is gone and the widget's layout may have changed, so repaint and rearm.
 *  - `TIME_SET` / `TIMEZONE_CHANGED` — "5 minutes ago" and "today" would otherwise be wrong until
 *    the next tick.
 *
 * Nothing here reads app data or the network: it repaints what the app last published. A widget
 * that has never been published says so, which is the honest state rather than a stale one.
 */
class StudyWidgetRefreshReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED,
      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_TIMEZONE_CHANGED,
      -> {
        Log.i(TAG, "repainting widgets after ${intent.action}")
        StudyWidgetRenderer.renderAll(context)
        StudyWidgetScheduler.schedule(context)
      }
      else -> Unit
    }
  }

  companion object {
    private const val TAG = "StudyWidget"
  }
}
