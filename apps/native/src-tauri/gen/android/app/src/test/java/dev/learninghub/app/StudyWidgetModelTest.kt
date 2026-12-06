package dev.learninghub.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The widget's rules, on a plain JVM (no Robolectric, no device).
 *
 * These are the states the widget must never get wrong, because each one is a lie a home screen
 * tells at a glance: a blank card, a zero that means "failed", or yesterday's numbers with no
 * label. The renderer is deliberately thin — it paints what this model returns — so the rules are
 * all testable here.
 */
class StudyWidgetModelTest {
    private val strings: WidgetStrings =
        object : WidgetStrings {
            override fun number(value: Int) = value.toString()
            override fun label(contentId: String) = "label:$contentId"
            override fun kindLabel(kind: String) = "kind:$kind"
            override fun reviewedToday(done: Int, target: Int) = "$done of $target reviewed"
            override fun xpToday(xp: Int) = "$xp xp"
            override fun minutes(minutes: Int) = "$minutes min"
            override fun dash() = "—"
            override fun couldNotLoad() = "could not load"
            override fun nothingNext() = "nothing queued"
            override fun openToday() = "open today"
            override fun notSynced() = "open the app to sync"
            override fun noRowsChosen() = "choose what to show"
            override fun allUnavailable() = "could not load anything"
            override fun lastSynced(age: String) = "last synced $age"
            override fun justNow() = "just now"
            override fun minutesAgo(minutes: Long) = "$minutes minutes ago"
            override fun hoursAgo(hours: Long) = "$hours hours ago"
            override fun daysAgo(days: Long) = "$days days ago"
        }

    private fun snapshot(
        publishedAtMillis: Long = NOW,
        unavailable: Set<String> = emptySet(),
        nextKind: String? = "lesson",
        nextTitle: String? = "Cell respiration",
    ) =
        WidgetSnapshotData(
            publishedAtMillis = publishedAtMillis,
            dueCount = 12,
            reviewsToday = 3,
            reviewTarget = 20,
            streakCurrent = 7,
            streakBest = 21,
            xpToday = 40,
            xpTotal = 1234,
            focusMinutesToday = 25,
            nextKind = nextKind,
            nextTitle = nextTitle,
            unavailable = unavailable,
        )

    @Test
    fun `no snapshot says so instead of drawing an empty card`() {
        val view = StudyWidgetModel.view(null, listOf("due", "next"), NOW, false, strings)
        assertEquals(WidgetViewStatus.NOT_SYNCED, view.status)
        assertTrue(view.rows.isEmpty())
        assertEquals("open the app to sync", view.footer)
    }

    @Test
    fun `no rows chosen says so instead of drawing an empty card`() {
        val view = StudyWidgetModel.view(snapshot(), emptyList(), NOW, false, strings)
        assertEquals(WidgetViewStatus.NO_ROWS, view.status)
        assertEquals("choose what to show", view.footer)
    }

    @Test
    fun `a section that failed is a dash, never a zero`() {
        val view = StudyWidgetModel.view(snapshot(unavailable = setOf("due")), listOf("due"), NOW, false, strings)
        val row = view.rows.single()
        assertTrue(row.unavailable)
        assertEquals("—", row.value)
        assertEquals("could not load", row.detail)
    }

    @Test
    fun `every section failing is named, not silently blank`() {
        val view =
            StudyWidgetModel.view(
                snapshot(unavailable = setOf("due", "streak")),
                listOf("due", "streak"),
                NOW,
                false,
                strings,
            )
        assertEquals(WidgetViewStatus.ALL_UNAVAILABLE, view.status)
        assertEquals("could not load anything", view.footer)
    }

    @Test
    fun `one failed section among healthy ones does not claim the whole widget failed`() {
        val view =
            StudyWidgetModel.view(
                snapshot(unavailable = setOf("due")),
                listOf("due", "focus"),
                NOW,
                false,
                strings,
            )
        assertEquals(WidgetViewStatus.READY, view.status)
        assertNull(view.footer)
        assertEquals("25", view.rows[1].value)
    }

    @Test
    fun `a snapshot older than a day is labelled, not hidden`() {
        val old = NOW - (25L * 60L * 60L * 1000L)
        val view = StudyWidgetModel.view(snapshot(publishedAtMillis = old), listOf("due"), NOW, false, strings)
        assertEquals(WidgetViewStatus.STALE, view.status)
        assertEquals(1, view.rows.size)
        assertEquals("last synced 25 hours ago", view.footer)
    }

    @Test
    fun `a fresh snapshot has no footer and an age label`() {
        val view = StudyWidgetModel.view(snapshot(), listOf("due"), NOW, false, strings)
        assertEquals(WidgetViewStatus.READY, view.status)
        assertNull(view.footer)
        assertEquals("just now", view.syncLabel)
    }

    @Test
    fun `rows are drawn in app order, not the order they were saved in`() {
        val view = StudyWidgetModel.view(snapshot(), listOf("focus", "due"), NOW, false, strings)
        assertEquals(listOf("due", "focus"), view.rows.map { it.id })
    }

    @Test
    fun `compact drops the detail line`() {
        val view = StudyWidgetModel.view(snapshot(), listOf("due"), NOW, true, strings)
        assertNull(view.rows.single().detail)
    }

    @Test
    fun `comfortable keeps the detail line`() {
        val view = StudyWidgetModel.view(snapshot(), listOf("due"), NOW, false, strings)
        assertEquals("3 of 20 reviewed", view.rows.single().detail)
    }

    @Test
    fun `the next row labels the kind and keeps the learner's own title`() {
        val view = StudyWidgetModel.view(snapshot(), listOf("next"), NOW, false, strings)
        val row = view.rows.single()
        assertEquals("kind:lesson", row.label)
        assertEquals("Cell respiration", row.value)
    }

    @Test
    fun `the next row never prints app copy in the learner's title slot`() {
        val view = StudyWidgetModel.view(snapshot(nextKind = "review", nextTitle = null), listOf("next"), NOW, false, strings)
        val row = view.rows.single()
        assertEquals("kind:review", row.label)
        assertEquals("open today", row.value)
    }

    @Test
    fun `an empty agenda says nothing is queued`() {
        val view = StudyWidgetModel.view(snapshot(nextKind = null, nextTitle = null), listOf("next"), NOW, false, strings)
        assertEquals("nothing queued", view.rows.single().value)
    }

    @Test
    fun `ordered ids drop unknown ids and cap at three`() {
        assertEquals(listOf("due", "streak", "next"), StudyWidgetModel.orderedIds(listOf("next", "weather", "streak", "due", "focus")))
    }

    @Test
    fun `age buckets read as minutes, hours then days`() {
        assertEquals("just now", StudyWidgetModel.relativeAge(30_000L, strings))
        assertEquals("5 minutes ago", StudyWidgetModel.relativeAge(5L * 60_000L, strings))
        assertEquals("3 hours ago", StudyWidgetModel.relativeAge(3L * 60L * 60_000L, strings))
        assertEquals("2 days ago", StudyWidgetModel.relativeAge(2L * 24L * 60L * 60_000L, strings))
    }

    @Test
    fun `a snapshot published in the future does not print a negative age`() {
        val view = StudyWidgetModel.view(snapshot(publishedAtMillis = NOW + 60_000L), listOf("due"), NOW, false, strings)
        assertEquals("just now", view.syncLabel)
    }

    companion object {
        private const val NOW = 1_800_000_000_000L
    }
}
