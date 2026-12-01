/**
 * Designed page surfaces: course, deck, exam, study session and reading (DSG-801 to DSG-805).
 *
 * AS BUILT: region geometry stays in designer/regions.ts, the width names in
 * designer/breakpoints.ts, the day count in exam-dates/dates.ts and the data-sufficiency level in
 * readiness/model.ts. This module adds only what those do not own: which header widgets a surface
 * accepts and how many, the binding a header may not change, the refresh cap, the empty subject
 * action, the single timer, and the reader split.
 */

import { daysUntil } from '../exam-dates/dates'

export const PAGE_SURFACES = ['course', 'deck', 'exam', 'session', 'reading'] as const
export type PageSurface = (typeof PAGE_SURFACES)[number]

/** Header widget sets per surface. Anything outside the set is dropped, never coerced. */
export const HEADER_WIDGETS: Readonly<Record<PageSurface, readonly string[]>> = {
  course: ['progress', 'nextReview', 'retention', 'examCountdown', 'resources'],
  deck: ['dueCounts', 'retentionForecast', 'reviewHeatmap', 'deckSettings'],
  exam: ['readiness', 'countdown', 'plan', 'weakTopics'],
  session: ['timer', 'currentTask', 'roomChip'],
  reading: ['documentTitle', 'readingProgress'],
}

/** Rule DSG-801.1: at most six header widgets on any surface. */
export const HEADER_WIDGET_MAX = 6

/** Rule DSG-802.3: due counts refresh at most every 30 seconds. */
export const HEADER_REFRESH_MS = 30_000

/** Rule DSG-803.4: weak topics list at most five. */
export const MAX_WEAK_TOPICS = 5

/** Rule DSG-804.2: the queue shows the next three items. */
export const QUEUE_VISIBLE = 3

/** Rule DSG-805.1: the reader keeps at least 60 percent of the width. */
export const READER_MIN_SHARE = 0.6

/** Rule DSG-805.2: below 900 px the annotation panel becomes a bottom sheet. */
export const ANNOTATION_SHEET_BELOW = 900

/** Rule DSG-804.1: the timer is required on the session surface and cannot be removed. */
export const REQUIRED_WIDGET: Partial<Record<PageSurface, string>> = { session: 'timer' }

export interface HeaderPlan {
  accepted: string[]
  /** Requested but not in the surface's set. */
  dropped: string[]
  /** Accepted, then cut by the six widget cap. */
  overflow: string[]
}

/**
 * Plan a header from the widgets a layout asks for. A required widget is put back even when the
 * layout omits it, because the session surface cannot lose its timer.
 */
export function planHeader(
  surface: PageSurface,
  requested: readonly string[],
  max = HEADER_WIDGET_MAX,
): HeaderPlan {
  const allowed = HEADER_WIDGETS[surface]
  const required = REQUIRED_WIDGET[surface]
  const dropped: string[] = []
  const seen: string[] = []
  for (const id of requested) {
    if (!allowed.includes(id)) {
      if (!dropped.includes(id)) dropped.push(id)
      continue
    }
    if (!seen.includes(id)) seen.push(id)
  }
  if (required && !seen.includes(required)) seen.unshift(required)
  const accepted = seen.slice(0, max)
  const overflow = seen.slice(max)
  return { accepted, dropped, overflow }
}

export type BindingRefusal = 'wrong_surface' | 'subject_changed' | 'mixed_subjects'

export interface BindingInput {
  surface: PageSurface
  /** The subject the page itself is bound to, from the page row. */
  pageSubjectId: string | null
  /** The subject the header currently reads. */
  headerSubjectId: string | null
  /** A save that would rebind the header to another subject. */
  nextSubjectId?: string | null
}

export type BindingResult =
  { ok: true; subjectId: string | null } | { ok: false; reason: BindingRefusal }

/**
 * Rules DSG-801.2 and DSG-803.5: a header reads the subject bound to its page, may not be rebound to
 * a different one, and one page never mixes two subjects.
 */
export function bindHeader(input: BindingInput): BindingResult {
  if (!PAGE_SURFACES.includes(input.surface)) return { ok: false, reason: 'wrong_surface' }
  if (
    input.headerSubjectId &&
    input.pageSubjectId &&
    input.headerSubjectId !== input.pageSubjectId
  ) {
    return { ok: false, reason: 'mixed_subjects' }
  }
  if (input.nextSubjectId !== undefined && input.nextSubjectId !== null) {
    const current = input.pageSubjectId ?? input.headerSubjectId
    if (current !== null && input.nextSubjectId !== current) {
      return { ok: false, reason: 'subject_changed' }
    }
  }
  return { ok: true, subjectId: input.pageSubjectId ?? input.headerSubjectId }
}

export interface RefreshPlan {
  shouldRefresh: boolean
  waitMs: number
}

/** Rule DSG-802.3: a scheduler change asks for a refresh, but never more often than 30 seconds. */
export function headerRefresh(
  lastRefreshAt: number | null,
  now: number,
  schedulerChanged = true,
): RefreshPlan {
  if (!schedulerChanged) return { shouldRefresh: false, waitMs: 0 }
  if (lastRefreshAt === null) return { shouldRefresh: true, waitMs: 0 }
  const elapsed = Math.max(0, now - lastRefreshAt)
  if (elapsed >= HEADER_REFRESH_MS) return { shouldRefresh: true, waitMs: 0 }
  return { shouldRefresh: false, waitMs: HEADER_REFRESH_MS - elapsed }
}

export type EmptyAction = 'add_lessons' | 'add_cards' | null

export interface EmptySubject {
  empty: boolean
  action: EmptyAction
  /** Empty-state key for the header widget, or null when the subject has content. */
  key: string | null
}

/**
 * Rules DSG-801.6 and DSG-802.6: an empty subject shows a next action instead of a zero ring or a
 * live review button.
 */
export function emptySubject(
  surface: PageSurface,
  counts: { lessons?: number; cards?: number },
): EmptySubject {
  if (surface === 'course' && (counts.lessons ?? 0) === 0) {
    return { empty: true, action: 'add_lessons', key: 'designer.course.emptyLessons' }
  }
  if (surface === 'deck' && (counts.cards ?? 0) === 0) {
    return { empty: true, action: 'add_cards', key: 'designer.deck.emptyCards' }
  }
  return { empty: false, action: null, key: null }
}

export interface ReviewEntry {
  enabled: boolean
  /** Why the entry is disabled, shown beside the button. */
  reason: 'no_cards' | null
  presetDeckId: string
  addCardsHref: string
}

/** Rule DSG-802.2: the review entry starts a review with this deck preselected. */
export function reviewEntry(deckId: string, cardCount: number): ReviewEntry {
  return {
    enabled: cardCount > 0,
    reason: cardCount > 0 ? null : 'no_cards',
    presetDeckId: deckId,
    addCardsHref: `/decks/${encodeURIComponent(deckId)}/cards/new`,
  }
}

export type CountdownState = 'future' | 'today' | 'past'

export interface ExamCountdown {
  state: CountdownState
  /** Calendar days to the exam in the reader's zone; never negative. */
  days: number
  label: 'days' | 'today' | 'past'
}

/**
 * Rules DSG-803.1 and DSG-803.2: calendar days in the reader's zone, and a past exam reads "past"
 * rather than a negative number.
 */
export function examCountdown(examDateKey: string, nowMs: number, zone: string): ExamCountdown {
  const raw = daysUntil(examDateKey, nowMs, zone)
  if (raw < 0) return { state: 'past', days: 0, label: 'past' }
  if (raw === 0) return { state: 'today', days: 0, label: 'today' }
  return { state: 'future', days: raw, label: 'days' }
}

export type ReadinessView =
  | { state: 'no_data'; label: 'designer.exam.notEnoughData' }
  | { state: 'value'; value: number; trend: 'up' | 'down' | 'flat'; updatedAt: number | null }

/**
 * Rule DSG-803.1: readiness shows a value, a trend and the last update time; with too little history
 * it shows "not enough data" instead of zero.
 */
export function readinessView(input: {
  level: 'insufficient' | 'low' | 'moderate' | 'good'
  value?: number | null
  previous?: number | null
  updatedAt?: number | null
}): ReadinessView {
  if (input.level === 'insufficient' || input.value === undefined || input.value === null) {
    return { state: 'no_data', label: 'designer.exam.notEnoughData' }
  }
  const previous = input.previous ?? input.value
  const delta = input.value - previous
  const trend = Math.abs(delta) < 0.005 ? 'flat' : delta > 0 ? 'up' : 'down'
  return { state: 'value', value: input.value, trend, updatedAt: input.updatedAt ?? null }
}

export interface SnapshotAge {
  offline: boolean
  ageMs: number
  label: 'live' | 'minutes' | 'hours' | 'days'
}

/** Rule DSG-803.7: offline the page shows the last readiness snapshot and its age. */
export function snapshotAge(lastSyncAt: number, now: number, offline: boolean): SnapshotAge {
  const ageMs = Math.max(0, now - lastSyncAt)
  if (!offline) return { offline: false, ageMs, label: 'live' }
  if (ageMs < 60_000) return { offline: true, ageMs, label: 'minutes' }
  if (ageMs < 3_600_000) return { offline: true, ageMs, label: 'minutes' }
  if (ageMs < 86_400_000) return { offline: true, ageMs, label: 'hours' }
  return { offline: true, ageMs, label: 'days' }
}

export interface WeakTopicAction {
  id: string
  score: number
  practiceHref: string
}

/** Rule DSG-803.4: the weakest topics first, at most five, each with a one click practice action. */
export function weakTopics(
  topics: readonly { id: string; score: number }[],
  max = MAX_WEAK_TOPICS,
): WeakTopicAction[] {
  return [...topics]
    .sort((a, b) => a.score - b.score || a.id.localeCompare(b.id))
    .slice(0, max)
    .map((topic) => ({
      id: topic.id,
      score: topic.score,
      practiceHref: `/practice?topic=${encodeURIComponent(topic.id)}`,
    }))
}

export interface SessionTimer {
  startedAt: number
  /** True when a running timer was replaced, so the page never shows two. */
  replaced: boolean
}

/** Rule DSG-804.6: starting a second timer replaces the widget's state instead of adding one. */
export function startTimer(existing: { startedAt: number } | null, now: number): SessionTimer {
  return { startedAt: now, replaced: existing !== null }
}

export interface SessionPhase {
  queueVisible: boolean
  timerSummaryVisible: boolean
  promptVisible: boolean
}

/** Rule DSG-804.3: the end prompt replaces the queue in place and keeps the timer summary. */
export function sessionPhase(phase: 'running' | 'ended'): SessionPhase {
  if (phase === 'ended')
    return { queueVisible: false, timerSummaryVisible: true, promptVisible: true }
  return { queueVisible: true, timerSummaryVisible: true, promptVisible: false }
}

/** Rule DSG-804.2: the next three items, dropping the one that just completed. */
export function sessionQueue<T extends { id: string }>(
  items: readonly T[],
  completedId: string | null = null,
  visible = QUEUE_VISIBLE,
): T[] {
  return items.filter((item) => item.id !== completedId).slice(0, visible)
}

export interface ReaderSplit {
  readerShare: number
  panel: 'side' | 'sheet'
}

/** Rules DSG-805.1 and DSG-805.2: the reader keeps 60 percent, and a narrow page uses a bottom sheet. */
export function readerSplit(width: number, panelOpen: boolean): ReaderSplit {
  const panel = width < ANNOTATION_SHEET_BELOW ? 'sheet' : 'side'
  if (!panelOpen || panel === 'sheet') return { readerShare: 1, panel }
  return { readerShare: READER_MIN_SHARE, panel }
}

/** Rule DSG-805.3: zoom and page position belong to the document, not to the layout. */
export function readerPosition(
  store: Readonly<Record<string, { zoom: number; page: number }>>,
  documentId: string,
): { zoom: number; page: number } {
  return store[documentId] ?? { zoom: 1, page: 1 }
}

/** Rule DSG-805.5: a failed document explains itself and offers a retry and a download. */
export function readerFailure(): { state: 'error'; retry: true; download: true; key: string } {
  return { state: 'error', retry: true, download: true, key: 'designer.reading.failedToLoad' }
}

/** Rule DSG-805.7: printing prints the notes and the annotation list, never the document. */
export function printPlan(): { prints: string[]; printsDocument: false; notice: string } {
  return {
    prints: ['notes', 'annotations'],
    printsDocument: false,
    notice: 'designer.reading.printNotice',
  }
}
