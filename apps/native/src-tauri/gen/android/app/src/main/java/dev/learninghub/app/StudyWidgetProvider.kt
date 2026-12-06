package dev.learninghub.app

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Bundle

/**
 * StudyWidgetProvider — the home-screen widget itself.
 *
 * Android calls this class; nothing here can be done from the webview (Tauri gives a webview, and
 * a widget is a launcher surface drawn by `RemoteViews` in the launcher's process). What it does:
 *
 *  - `onUpdate`: repaint every placed widget and (re)arm the refresh schedule, so a widget added
 *    after the app was last opened still gets a cadence.
 *  - `onAppWidgetOptionsChanged`: repaint on resize. The layout is one file with three row slots,
 *    so a resize only changes how many rows fit — the launcher tells us the new size, and the rows
 *    beyond the space are hidden by the renderer rather than clipped.
 *  - `onEnabled` / `onDisabled`: first widget placed arms the alarm, last one removed cancels it,
 *    so a device with no widget has no alarm waking it.
 *  - `onReceive(ACTION_REFRESH)`: the alarm's own tick — repaint from the last snapshot and rearm.
 *
 * `updatePeriodMillis` in `study_widget_info.xml` is 0: the schedule belongs to
 * [StudyWidgetScheduler], which honours the cadence chosen in the app, and two schedules would
 * fight over the same repaint.
 */
class StudyWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray,
  ) {
    for (id in appWidgetIds) StudyWidgetRenderer.render(context, appWidgetManager, id)
    StudyWidgetScheduler.schedule(context)
  }

  override fun onAppWidgetOptionsChanged(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int,
    newOptions: Bundle,
  ) {
    StudyWidgetRenderer.render(context, appWidgetManager, appWidgetId)
  }

  override fun onEnabled(context: Context) {
    StudyWidgetScheduler.schedule(context)
  }

  override fun onDisabled(context: Context) {
    StudyWidgetScheduler.cancel(context)
  }

  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == ACTION_REFRESH) {
      StudyWidgetRenderer.renderAll(context)
      StudyWidgetScheduler.schedule(context)
      return
    }
    super.onReceive(context, intent)
  }

  companion object {
    /** The alarm's broadcast action. Also fired by the boot receiver after a restart. */
    const val ACTION_REFRESH = "dev.learninghub.app.widget.REFRESH"
  }
}
