package dev.learninghub.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews
import java.text.NumberFormat
import java.util.Locale

/**
 * StudyWidgetRenderer — turns a [WidgetView] into the `RemoteViews` the launcher draws.
 *
 * Colours and type are applied here rather than in three layout variants, because a widget is
 * resized by the launcher at any moment: one layout with fixed row slots that are shown or hidden
 * survives every size, while a per-size layout file has to be re-derived from `onAppWidgetOptionsChanged`
 * and still gets the awkward sizes wrong.
 *
 * Everything a widget may contain is limited to what `RemoteViews` supports (LinearLayout,
 * TextView, ImageView) — no Compose, no custom views, no `ProgressBar` animation.
 */
object StudyWidgetRenderer {
  /**
   * Accent presets. These hex values are the same ones the settings preview draws
   * (`ACCENT_HEX` in `apps/web/src/components/WidgetSettingsPanel.tsx`); if one side changes, the
   * preview stops telling the truth about the widget.
   */
  private val ACCENTS =
    mapOf(
      "indigo" to Color.parseColor("#6366F1"),
      "violet" to Color.parseColor("#A78BFA"),
      "emerald" to Color.parseColor("#34D399"),
      "amber" to Color.parseColor("#FBBF24"),
      "rose" to Color.parseColor("#FB7185"),
    )

  private const val DARK_BG = "#12121A"
  private const val DARK_TEXT = "#F5F5F7"
  private const val DARK_MUTED = "#9AA0AA"
  private const val LIGHT_BG = "#FFFFFF"
  private const val LIGHT_TEXT = "#101014"
  private const val LIGHT_MUTED = "#5B616B"

  /** The row slots in the layout, in draw order. */
  private val SLOTS =
    arrayOf(
      intArrayOf(R.id.widget_row1_container, R.id.widget_row1_value, R.id.widget_row1_label, R.id.widget_row1_detail),
      intArrayOf(R.id.widget_row2_container, R.id.widget_row2_value, R.id.widget_row2_label, R.id.widget_row2_detail),
      intArrayOf(R.id.widget_row3_container, R.id.widget_row3_value, R.id.widget_row3_label, R.id.widget_row3_detail),
    )

  fun render(context: Context, manager: AppWidgetManager, widgetId: Int) {
    val config = StudyWidgetStore.readConfig(context)
    val snapshot = StudyWidgetStore.readSnapshot(context)
    val strings = ContextWidgetStrings(context)
    val compact = config.density == "compact"
    val view =
      StudyWidgetModel.view(
        snapshot = snapshot,
        content = config.content,
        nowMillis = System.currentTimeMillis(),
        compact = compact,
        strings = strings,
      )
    val dark = isDark(context, config.theme)
    val accent = ACCENTS[config.accent] ?: ACCENTS.getValue("indigo")

    val rv = RemoteViews(context.packageName, R.layout.study_widget)
    rv.setInt(
      R.id.widget_root,
      "setBackgroundResource",
      if (dark) R.drawable.study_widget_bg_dark else R.drawable.study_widget_bg_light,
    )
    rv.setTextViewText(R.id.widget_header_title, context.getString(R.string.app_name))
    rv.setTextColor(R.id.widget_header_title, if (dark) Color.parseColor(DARK_MUTED) else Color.parseColor(LIGHT_MUTED))
    rv.setTextViewText(R.id.widget_header_sync, view.syncLabel ?: "")
    rv.setTextColor(R.id.widget_header_sync, if (dark) Color.parseColor(DARK_MUTED) else Color.parseColor(LIGHT_MUTED))

    for ((index, slot) in SLOTS.withIndex()) {
      val row = view.rows.getOrNull(index)
      val container = slot[0]
      if (row == null) {
        rv.setViewVisibility(container, View.GONE)
        continue
      }
      rv.setViewVisibility(container, View.VISIBLE)
      rv.setTextViewText(slot[1], row.value)
      rv.setTextColor(
        slot[1],
        if (row.unavailable) {
          if (dark) Color.parseColor(DARK_MUTED) else Color.parseColor(LIGHT_MUTED)
        } else {
          accent
        },
      )
      rv.setTextViewText(slot[2], row.label)
      rv.setTextColor(slot[2], if (dark) Color.parseColor(DARK_TEXT) else Color.parseColor(LIGHT_TEXT))
      val detail = slot[3]
      if (row.detail == null || compact) {
        rv.setViewVisibility(detail, View.GONE)
      } else {
        rv.setViewVisibility(detail, View.VISIBLE)
        rv.setTextViewText(detail, row.detail)
        rv.setTextColor(
          detail,
          if (dark) Color.parseColor(DARK_MUTED) else Color.parseColor(LIGHT_MUTED),
        )
      }
    }

    if (view.footer == null) {
      rv.setViewVisibility(R.id.widget_footer, View.GONE)
    } else {
      rv.setViewVisibility(R.id.widget_footer, View.VISIBLE)
      rv.setTextViewText(R.id.widget_footer, view.footer)
      rv.setTextColor(
        R.id.widget_footer,
        if (view.status == WidgetViewStatus.STALE) {
          if (dark) Color.parseColor(DARK_MUTED) else Color.parseColor(LIGHT_MUTED)
        } else {
          accent
        },
      )
    }

    rv.setOnClickPendingIntent(R.id.widget_root, openApp(context))
    manager.updateAppWidget(widgetId, rv)
  }

  /** Repaint every placed widget of this provider. */
  fun renderAll(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    val ids = manager.getAppWidgetIds(android.content.ComponentName(context, StudyWidgetProvider::class.java))
    for (id in ids) render(context, manager, id)
  }

  /** How many of this provider's widgets are on the home screen right now. */
  fun placedCount(context: Context): Int {
    val manager = AppWidgetManager.getInstance(context)
    return manager
      .getAppWidgetIds(android.content.ComponentName(context, StudyWidgetProvider::class.java))
      .size
  }

  /**
   * The tap target: the app's own launcher intent. A widget cannot deep-link into a route on its
   * own (the webview owns routing and the shell does not expose it), so the tap opens the app on
   * its Today page, which is the page the widget summarises.
   */
  private fun openApp(context: Context): PendingIntent {
    val intent =
      context.packageManager.getLaunchIntentForPackage(context.packageName)
        ?: Intent(context, MainActivity::class.java)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(
      context,
      0,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  /** `system` follows the launcher's night mode; the other two pin it. */
  private fun isDark(context: Context, theme: String): Boolean =
    when (theme) {
      "dark" -> true
      "light" -> false
      else ->
        (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
          Configuration.UI_MODE_NIGHT_YES
    }
}

/**
 * The real [WidgetStrings]: every word comes from `res/values/strings.xml` or its Arabic twin in
 * `res/values-ar/`, so the widget follows the DEVICE language. That is deliberate — a widget is
 * drawn outside the webview and cannot see the app's stored locale, and a widget in the wrong
 * language is worse than one in the system's.
 */
class ContextWidgetStrings(private val context: Context) : WidgetStrings {
  private val res = context.resources
  private val locale: Locale = res.configuration.locales.get(0)
  private val numbers = NumberFormat.getIntegerInstance(locale)

  override fun number(value: Int): String = numbers.format(value)

  override fun label(contentId: String): String =
    when (contentId) {
      "due" -> res.getString(R.string.widget_label_due)
      "streak" -> res.getString(R.string.widget_label_streak)
      "next" -> res.getString(R.string.widget_label_next)
      "focus" -> res.getString(R.string.widget_label_focus)
      else -> contentId
    }

  override fun kindLabel(kind: String): String =
    when (kind) {
      "review" -> res.getString(R.string.widget_kind_review)
      "lesson" -> res.getString(R.string.widget_kind_lesson)
      "exam" -> res.getString(R.string.widget_kind_exam)
      "focus" -> res.getString(R.string.widget_kind_focus)
      "quest" -> res.getString(R.string.widget_kind_quest)
      "journal" -> res.getString(R.string.widget_kind_journal)
      else -> res.getString(R.string.widget_label_next)
    }

  override fun reviewedToday(done: Int, target: Int): String =
    res.getString(R.string.widget_reviewed_today, number(done), number(target))

  override fun xpToday(xp: Int): String = res.getString(R.string.widget_xp_today, number(xp))

  override fun minutes(minutes: Int): String = res.getString(R.string.widget_minutes, number(minutes))

  override fun dash(): String = res.getString(R.string.widget_dash)

  override fun couldNotLoad(): String = res.getString(R.string.widget_could_not_load)

  override fun nothingNext(): String = res.getString(R.string.widget_nothing_next)

  override fun openToday(): String = res.getString(R.string.widget_open_today)

  override fun notSynced(): String = res.getString(R.string.widget_not_synced)

  override fun noRowsChosen(): String = res.getString(R.string.widget_no_rows)

  override fun allUnavailable(): String = res.getString(R.string.widget_all_unavailable)

  override fun lastSynced(age: String): String = res.getString(R.string.widget_last_synced, age)

  override fun justNow(): String = res.getString(R.string.widget_age_just_now)

  override fun minutesAgo(minutes: Long): String =
    res.getQuantityString(R.plurals.widget_age_minutes, minutes.toInt(), number(minutes.toInt()))

  override fun hoursAgo(hours: Long): String =
    res.getQuantityString(R.plurals.widget_age_hours, hours.toInt(), number(hours.toInt()))

  override fun daysAgo(days: Long): String =
    res.getQuantityString(R.plurals.widget_age_days, days.toInt(), number(days.toInt()))
}
