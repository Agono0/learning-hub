/** Designed page surfaces for courses, decks, exams, sessions and reading (DSG-801 to DSG-805). */
import { describe, expect, it } from 'vitest'
import {
  ANNOTATION_SHEET_BELOW,
  HEADER_REFRESH_MS,
  HEADER_WIDGETS,
  HEADER_WIDGET_MAX,
  MAX_WEAK_TOPICS,
  QUEUE_VISIBLE,
  READER_MIN_SHARE,
  bindHeader,
  emptySubject,
  examCountdown,
  headerRefresh,
  planHeader,
  printPlan,
  readinessView,
  readerFailure,
  readerPosition,
  readerSplit,
  reviewEntry,
  sessionPhase,
  sessionQueue,
  snapshotAge,
  startTimer,
  weakTopics,
} from '../src/designer/page-surfaces'

describe('header widget sets', () => {
  it('drops a widget the surface does not accept', () => {
    const plan = planHeader('deck', ['dueCounts', 'progress', 'quote'])
    expect(plan.accepted).toEqual(['dueCounts'])
    expect(plan.dropped).toEqual(['progress', 'quote'])
    expect(plan.overflow).toEqual([])
  })

  it('keeps the course learning set and refuses anything outside it', () => {
    const plan = planHeader('course', HEADER_WIDGETS.course)
    expect(plan.accepted).toEqual([...HEADER_WIDGETS.course])
    expect(plan.dropped).toEqual([])
  })

  it('drops a duplicate and a foreign widget instead of counting them', () => {
    const plan = planHeader('course', [
      'progress',
      'nextReview',
      'retention',
      'examCountdown',
      'resources',
      'progress',
      'countdown',
    ])
    expect(plan.accepted).toEqual([...HEADER_WIDGETS.course])
    expect(plan.dropped).toEqual(['countdown'])
    expect(plan.overflow).toEqual([])
    expect(HEADER_WIDGET_MAX).toBe(6)
  })

  it('cuts anything past the cap into the overflow list', () => {
    const plan = planHeader('course', HEADER_WIDGETS.course, 3)
    expect(plan.accepted).toEqual(['progress', 'nextReview', 'retention'])
    expect(plan.overflow).toEqual(['examCountdown', 'resources'])
  })

  it('puts the required timer back when the layout omits it', () => {
    const plan = planHeader('session', ['currentTask'])
    expect(plan.accepted).toEqual(['timer', 'currentTask'])
  })

  it('does not duplicate a widget the layout asks for twice', () => {
    expect(planHeader('exam', ['readiness', 'readiness']).accepted).toEqual(['readiness'])
  })
})

describe('binding', () => {
  it('refuses a header bound to another course', () => {
    expect(
      bindHeader({ surface: 'course', pageSubjectId: 'course-1', headerSubjectId: 'course-2' }),
    ).toEqual({ ok: false, reason: 'mixed_subjects' })
  })

  it('refuses rebinding the header to a different subject', () => {
    expect(
      bindHeader({
        surface: 'course',
        pageSubjectId: 'course-1',
        headerSubjectId: 'course-1',
        nextSubjectId: 'course-3',
      }),
    ).toEqual({ ok: false, reason: 'subject_changed' })
  })

  it('accepts the page subject and a save that keeps it', () => {
    expect(
      bindHeader({
        surface: 'exam',
        pageSubjectId: 'exam-9',
        headerSubjectId: null,
        nextSubjectId: 'exam-9',
      }),
    ).toEqual({ ok: true, subjectId: 'exam-9' })
  })

  it('keeps one exam per page', () => {
    expect(
      bindHeader({ surface: 'exam', pageSubjectId: 'exam-9', headerSubjectId: 'exam-10' }).ok,
    ).toBe(false)
  })
})

describe('refresh', () => {
  it('refreshes on the first scheduler change', () => {
    expect(headerRefresh(null, 1_000)).toEqual({ shouldRefresh: true, waitMs: 0 })
  })

  it('waits out the thirty second window', () => {
    const plan = headerRefresh(1_000, 11_000)
    expect(plan.shouldRefresh).toBe(false)
    expect(plan.waitMs).toBe(HEADER_REFRESH_MS - 10_000)
  })

  it('refreshes once the window has passed', () => {
    expect(headerRefresh(1_000, 31_000)).toEqual({ shouldRefresh: true, waitMs: 0 })
  })

  it('ignores an unchanged scheduler', () => {
    expect(headerRefresh(1_000, 99_000, false)).toEqual({ shouldRefresh: false, waitMs: 0 })
  })
})

describe('empty subjects', () => {
  it('shows a next action for a course with no lessons', () => {
    expect(emptySubject('course', { lessons: 0 })).toEqual({
      empty: true,
      action: 'add_lessons',
      key: 'designer.course.emptyLessons',
    })
  })

  it('shows a next action for a deck with no cards', () => {
    expect(emptySubject('deck', { cards: 0 }).action).toBe('add_cards')
  })

  it('leaves a subject with content alone', () => {
    expect(emptySubject('deck', { cards: 4 }).empty).toBe(false)
  })

  it('disables the review entry with a reason and a way to add cards', () => {
    const entry = reviewEntry('deck 1', 0)
    expect(entry).toEqual({
      enabled: false,
      reason: 'no_cards',
      presetDeckId: 'deck 1',
      addCardsHref: '/decks/deck%201/cards/new',
    })
    expect(reviewEntry('deck-1', 3).enabled).toBe(true)
  })
})

describe('exam countdown', () => {
  const zone = 'Africa/Cairo'
  const now = Date.parse('2026-12-01T10:00:00+02:00')

  it('counts calendar days to a future exam', () => {
    expect(examCountdown('2026-12-06', now, zone)).toEqual({
      state: 'future',
      days: 5,
      label: 'days',
    })
  })

  it('says today on the exam day', () => {
    expect(examCountdown('2026-12-01', now, zone)).toEqual({
      state: 'today',
      days: 0,
      label: 'today',
    })
  })

  it('never shows a negative number for a past exam', () => {
    expect(examCountdown('2026-11-20', now, zone)).toEqual({
      state: 'past',
      days: 0,
      label: 'past',
    })
  })
})

describe('readiness view', () => {
  it('shows not enough data instead of zero', () => {
    expect(readinessView({ level: 'insufficient', value: 0 })).toEqual({
      state: 'no_data',
      label: 'designer.exam.notEnoughData',
    })
  })

  it('shows a value with its trend and update time', () => {
    expect(readinessView({ level: 'good', value: 0.72, previous: 0.65, updatedAt: 42 })).toEqual({
      state: 'value',
      value: 0.72,
      trend: 'up',
      updatedAt: 42,
    })
  })

  it('calls a tiny change flat', () => {
    const view = readinessView({ level: 'moderate', value: 0.7, previous: 0.701 })
    expect(view.state === 'value' && view.trend).toBe('flat')
  })

  it('reports the snapshot age when offline', () => {
    const now = 10 * 86_400_000
    expect(snapshotAge(now - 30_000, now, true).label).toBe('minutes')
    expect(snapshotAge(now - 5 * 3_600_000, now, true).label).toBe('hours')
    expect(snapshotAge(now - 2 * 86_400_000, now, true).label).toBe('days')
    expect(snapshotAge(now - 2 * 86_400_000, now, false).label).toBe('live')
  })
})

describe('weak topics', () => {
  it('lists the weakest first and caps at five', () => {
    const topics = [
      { id: 'a', score: 0.9 },
      { id: 'b', score: 0.2 },
      { id: 'c', score: 0.5 },
      { id: 'd', score: 0.1 },
      { id: 'e', score: 0.7 },
      { id: 'f', score: 0.3 },
    ]
    const listed = weakTopics(topics)
    expect(listed.length).toBe(MAX_WEAK_TOPICS)
    expect(listed.map((topic) => topic.id)).toEqual(['d', 'b', 'f', 'c', 'e'])
    expect(listed[0].practiceHref).toBe('/practice?topic=d')
  })
})

describe('study session surface', () => {
  it('replaces a running timer rather than adding a second', () => {
    expect(startTimer({ startedAt: 1 }, 2)).toEqual({ startedAt: 2, replaced: true })
    expect(startTimer(null, 2)).toEqual({ startedAt: 2, replaced: false })
  })

  it('shows three queue items and drops the completed one', () => {
    const items = [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }]
    expect(sessionQueue(items).map((item) => item.id)).toEqual(['1', '2', '3'])
    expect(sessionQueue(items, '1').map((item) => item.id)).toEqual(['2', '3', '4'])
    expect(QUEUE_VISIBLE).toBe(3)
  })

  it('replaces the queue with the end prompt and keeps the timer summary', () => {
    expect(sessionPhase('ended')).toEqual({
      queueVisible: false,
      timerSummaryVisible: true,
      promptVisible: true,
    })
    expect(sessionPhase('running').promptVisible).toBe(false)
  })
})

describe('reading surface', () => {
  it('keeps sixty percent for the reader beside an open panel', () => {
    expect(readerSplit(1400, true)).toEqual({ readerShare: READER_MIN_SHARE, panel: 'side' })
    expect(READER_MIN_SHARE).toBe(0.6)
  })

  it('turns the panel into a bottom sheet below 900 px', () => {
    expect(readerSplit(ANNOTATION_SHEET_BELOW - 1, true)).toEqual({
      readerShare: 1,
      panel: 'sheet',
    })
  })

  it('gives the whole width to the reader when the panel is closed', () => {
    expect(readerSplit(1400, false)).toEqual({ readerShare: 1, panel: 'side' })
  })

  it('stores zoom and page per document', () => {
    const store = { 'doc-1': { zoom: 1.5, page: 7 } }
    expect(readerPosition(store, 'doc-1')).toEqual({ zoom: 1.5, page: 7 })
    expect(readerPosition(store, 'doc-2')).toEqual({ zoom: 1, page: 1 })
  })

  it('explains a failed document with a retry and a download', () => {
    expect(readerFailure()).toEqual({
      state: 'error',
      retry: true,
      download: true,
      key: 'designer.reading.failedToLoad',
    })
  })

  it('prints the notes and annotations, not the document', () => {
    const plan = printPlan()
    expect(plan.prints).toEqual(['notes', 'annotations'])
    expect(plan.printsDocument).toBe(false)
  })
})
