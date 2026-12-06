package dev.learninghub.app

/**
 * StudyWidgetModel — what a home-screen widget shows, as pure logic.
 *
 * No Android imports on purpose: the renderer, the provider and the Tauri plugin all ask this
 * object what to draw, and `app/src/test/.../StudyWidgetModelTest.kt` can then check the rules
 * (a missing snapshot, a stale one, a section that failed to load) on a plain JVM.
 *
 * The rules that matter, and why they are here rather than in the renderer:
 *
 *  - **A widget never shows a number it did not receive.** The app publishes a snapshot from the
 *    dashboard, and the dashboard names the sections it could not read (`degraded`). Those rows
 *    print a dash and say "could not load" instead of a zero, because 0 due cards and a failed
 *    review count are different facts and only one of them means "you are done".
 *  - **A widget never renders an empty card.** No snapshot at all, no rows chosen, and every row
 *    unavailable are three distinct states, and each says so in words.
 *  - **Old data is labelled, not hidden.** Past [STALE_AFTER_MS] the rows stay and the footer says
 *    when they were last synced; hiding them would look like an empty day.
 */

/** The snapshot the app publishes, already parsed out of JSON. */
data class WidgetSnapshotData(
  /** When the app published this, epoch millis. */
  val publishedAtMillis: Long,
  val dueCount: Int,
  val reviewsToday: Int,
  val reviewTarget: Int,
  val streakCurrent: Int,
  val streakBest: Int,
  val xpToday: Int,
  val xpTotal: Int,
  val focusMinutesToday: Int,
  /** Agenda kind of the first row ("review", "lesson", …), or null when the agenda is empty. */
  val nextKind: String?,
  /** The learner's own words for that row (a lesson or exam title), or null for app copy. */
  val nextTitle: String?,
  /** Content ids the dashboard could not read: "due", "streak", "next". */
  val unavailable: Set<String>,
)

/** One line of the widget. */
data class WidgetRow(
  val id: String,
  val label: String,
  val value: String,
  val detail: String?,
  /** True when the row is a dash because its section failed, not because the answer is zero. */
  val unavailable: Boolean,
)

/** Why the widget is in the state it is in; the renderer styles the footer from it. */
enum class WidgetViewStatus {
  /** Rows are current and at least one section loaded. */
  READY,

  /** Rows are shown but the snapshot is older than [StudyWidgetModel.STALE_AFTER_MS]. */
  STALE,

  /** The app has never published a snapshot to this device. */
  NOT_SYNCED,

  /** The learner turned every row off. */
  NO_ROWS,

  /** Every selected section failed to load. */
  ALL_UNAVAILABLE,
}

/** What the renderer draws. */
data class WidgetView(
  val rows: List<WidgetRow>,
  val footer: String?,
  /** Age of the snapshot, or null when there is none. Drawn small in the header. */
  val syncLabel: String?,
  val status: WidgetViewStatus,
)

/**
 * The words the widget needs, so the model stays free of resources and a test can pass fakes.
 * `ContextWidgetStrings` (in StudyWidgetRenderer.kt) is the real one; it reads `strings.xml` and
 * `values-ar`, so the widget speaks the device's language rather than the app's stored one.
 */
interface WidgetStrings {
  fun number(value: Int): String
  fun label(contentId: String): String
  fun kindLabel(kind: String): String
  fun reviewedToday(done: Int, target: Int): String
  fun xpToday(xp: Int): String
  fun minutes(minutes: Int): String
  fun dash(): String
  fun couldNotLoad(): String
  fun nothingNext(): String
  fun openToday(): String
  fun notSynced(): String
  fun noRowsChosen(): String
  fun allUnavailable(): String
  fun lastSynced(age: String): String
  fun justNow(): String
  fun minutesAgo(minutes: Long): String
  fun hoursAgo(hours: Long): String
  fun daysAgo(days: Long): String
}

object StudyWidgetModel {
  /** The most rows one widget draws (the settings page caps at the same number). */
  const val MAX_ROWS = 3

  /** Older than this and the widget says when it last synced. */
  const val STALE_AFTER_MS = 24L * 60L * 60L * 1000L

  /**
   * The draw order. Must match `WIDGET_CONTENT_IDS` in
   * `apps/web/src/platform/widget-config.ts`; the widget and the settings preview then agree on
   * order without either one being able to drift silently.
   */
  private val ORDER = listOf("due", "streak", "next", "focus")

  /** The rows to draw, in app order, unknown ids dropped and capped at [MAX_ROWS]. */
  fun orderedIds(content: Collection<String>): List<String> =
    ORDER.filter { content.contains(it) }.take(MAX_ROWS)

  fun view(
    snapshot: WidgetSnapshotData?,
    content: Collection<String>,
    nowMillis: Long,
    compact: Boolean,
    strings: WidgetStrings,
  ): WidgetView {
    val ids = orderedIds(content)
    if (ids.isEmpty()) {
      return WidgetView(emptyList(), strings.noRowsChosen(), null, WidgetViewStatus.NO_ROWS)
    }
    if (snapshot == null) {
      return WidgetView(emptyList(), strings.notSynced(), null, WidgetViewStatus.NOT_SYNCED)
    }
    val ageMillis = (nowMillis - snapshot.publishedAtMillis).coerceAtLeast(0L)
    val syncLabel = relativeAge(ageMillis, strings)
    val rows = ids.mapNotNull { rowFor(it, snapshot, compact, strings) }
    val status =
      when {
        rows.isEmpty() -> WidgetViewStatus.NOT_SYNCED
        rows.all { it.unavailable } -> WidgetViewStatus.ALL_UNAVAILABLE
        ageMillis > STALE_AFTER_MS -> WidgetViewStatus.STALE
        else -> WidgetViewStatus.READY
      }
    val footer =
      when (status) {
        WidgetViewStatus.ALL_UNAVAILABLE -> strings.allUnavailable()
        WidgetViewStatus.STALE -> strings.lastSynced(syncLabel)
        else -> null
      }
    return WidgetView(rows, footer, syncLabel, status)
  }

  private fun rowFor(
    id: String,
    snapshot: WidgetSnapshotData,
    compact: Boolean,
    strings: WidgetStrings,
  ): WidgetRow? =
    when (id) {
      "due" ->
        if (snapshot.unavailable.contains("due")) {
          failedRow(id, strings)
        } else {
          WidgetRow(
            id = id,
            label = strings.label("due"),
            value = strings.number(snapshot.dueCount),
            detail =
              if (compact) {
                null
              } else {
                strings.reviewedToday(snapshot.reviewsToday, snapshot.reviewTarget)
              },
            unavailable = false,
          )
        }
      "streak" ->
        if (snapshot.unavailable.contains("streak")) {
          failedRow(id, strings)
        } else {
          WidgetRow(
            id = id,
            label = strings.label("streak"),
            value = strings.number(snapshot.streakCurrent),
            detail = if (compact) null else strings.xpToday(snapshot.xpToday),
            unavailable = false,
          )
        }
      "next" ->
        if (snapshot.unavailable.contains("next")) {
          failedRow(id, strings)
        } else if (snapshot.nextKind == null) {
          WidgetRow(id, strings.label("next"), strings.nothingNext(), null, false)
        } else {
          // The label names the kind in the device language; the value is the learner's own text
          // when the row is theirs (a lesson or an exam), never app copy in English.
          WidgetRow(
            id = id,
            label = strings.kindLabel(snapshot.nextKind),
            value = snapshot.nextTitle ?: strings.openToday(),
            detail = null,
            unavailable = false,
          )
        }
      "focus" ->
        WidgetRow(
          id = id,
          label = strings.label("focus"),
          value = strings.number(snapshot.focusMinutesToday),
          detail = if (compact) null else strings.minutes(snapshot.focusMinutesToday),
          unavailable = false,
        )
      else -> null
    }

  private fun failedRow(id: String, strings: WidgetStrings): WidgetRow =
    WidgetRow(
      id = id,
      label = strings.label(id),
      value = strings.dash(),
      detail = strings.couldNotLoad(),
      unavailable = true,
    )

  /** "just now" / "12 minutes ago" / "3 hours ago" / "2 days ago" for a snapshot age. */
  fun relativeAge(ageMillis: Long, strings: WidgetStrings): String {
    val minutes = ageMillis / 60_000L
    return when {
      minutes < 1L -> strings.justNow()
      minutes < 60L -> strings.minutesAgo(minutes)
      minutes < 60L * 24L -> strings.hoursAgo(minutes / 60L)
      else -> strings.daysAgo(minutes / (60L * 24L))
    }
  }
}
