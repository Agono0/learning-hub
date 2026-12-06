package dev.learninghub.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

/**
 * StudyWidgetScheduler — the widget's own refresh cadence.
 *
 * `AlarmManager.setInexactRepeating`, not WorkManager and not an exact alarm:
 *
 *  - **Inexact** because a home-screen widget's freshness does not justify waking a device at a
 *    precise instant, and exact alarms need a special-use permission on API 31+ that a study app
 *    has no business asking for.
 *  - **AlarmManager, not WorkManager**, because the widget is a launcher surface: it must repaint
 *    even when the app's process is not around to run a Worker, and adding the WorkManager
 *    dependency to a Tauri-generated Gradle project buys a persistence guarantee the OS already
 *    gives this alarm (repeating alarms survive the app's process death; they do not survive a
 *    reboot, which [StudyWidgetRefreshReceiver] handles).
 *
 * The cadence is the one chosen in the app (`refreshMinutes`), floored at Android's own 15-minute
 * batching floor so a hand-edited config cannot ask for a wakeup every minute.
 */
object StudyWidgetScheduler {
  /** Android's practical floor for a repeating alarm; below this the OS batches it anyway. */
  const val MIN_INTERVAL_MINUTES = 15

  private fun pendingIntent(context: Context): PendingIntent {
    val intent = Intent(context, StudyWidgetProvider::class.java)
    intent.action = StudyWidgetProvider.ACTION_REFRESH
    return PendingIntent.getBroadcast(
      context,
      0,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  /** (Re)arm the repeating refresh at the cadence in the stored config. Idempotent. */
  fun schedule(context: Context) {
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val minutes = StudyWidgetStore.readConfig(context).refreshMinutes.coerceAtLeast(MIN_INTERVAL_MINUTES)
    val interval = minutes * 60_000L
    val first = System.currentTimeMillis() + interval
    try {
      alarm.setInexactRepeating(AlarmManager.RTC, first, interval, pendingIntent(context))
    } catch (e: SecurityException) {
      // A platform that refuses the alarm leaves the widget on the launcher's own update pass
      // (`onUpdate` on add/resize) rather than crashing the widget host.
      android.util.Log.w("StudyWidget", "could not schedule widget refresh", e)
    }
  }

  /** Cancel the schedule; called when the last widget is removed. */
  fun cancel(context: Context) {
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    alarm.cancel(pendingIntent(context))
  }

  /**
   * True when this build runs where the alarm above is the right mechanism (API 26+ is the
   * app's minSdk, so this exists for the unit test's sake and for a future minSdk change).
   */
  fun supported(): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
}
