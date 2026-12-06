/**
 * A document's review, kept on this device.
 *
 * The review record is the part of a document that is not the document: which comments exist, who
 * wrote them, what state each one is in, which version they were written against, and when the
 * review is due. It is stored per document in local storage, in one versioned shape, and read back
 * through a tolerant parser - a stored value that parsed but has the wrong shape used to crash the
 * page that read it (see `channel-subscriptions-storage.ts` for the same lesson).
 *
 * Numbers come from the pin book (`@learning-hub/core/reading/pins`), not from the array index, so
 * a comment that is removed does not hand its number to the next one and a quote written as "pin 4"
 * keeps pointing at pin 4.
 */
import {
  EMPTY_PIN_BOOK,
  bookFromPins,
  createPin,
  type PageBox,
  type Pin,
  type PinBook,
} from '@learning-hub/core/reading/pins'
import {
  REVIEWER_COLORS,
  type MarkAuthor,
  type Reviewer,
} from '@learning-hub/core/reading/reviewers'
import {
  REVIEW_STATUSES,
  isReviewStatus,
  type ReviewStatus,
  type StatusChange,
} from '@learning-hub/core/reading/review-status'
import type { ReviewDue } from '@learning-hub/core/reading/review-due'
import type { SummaryMark } from '@learning-hub/core/reading/review-summary'

export interface ReviewEntry {
  id: string
  quote: string
  status: ReviewStatus
  note: string | null
  author: MarkAuthor | null
  log: StatusChange[]
}

export interface ReviewSnapshot {
  savedAt: string
  quotes: { quote: string; page: number }[]
}

export interface ReviewState {
  version: 1
  mode: 'read' | 'review'
  reviewers: Reviewer[]
  entries: ReviewEntry[]
  pins: PinBook
  due: ReviewDue | null
  snapshot: ReviewSnapshot | null
}

/** One page box for the comment layer: A4 in points, which is what a page without its own size uses. */
export const COMMENT_PAGE_BOX: PageBox = { widthPt: 595, heightPt: 842 }

export const REVIEW_STORE_PREFIX = 'lh-review-v1:'

export function reviewStoreKey(documentId: string): string {
  return `${REVIEW_STORE_PREFIX}${documentId}`
}

export function emptyReviewState(): ReviewState {
  return {
    version: 1,
    mode: 'read',
    reviewers: [],
    entries: [],
    pins: EMPTY_PIN_BOOK,
    due: null,
    snapshot: null,
  }
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

/** Never throws: a stored review that does not fit the shape comes back as an empty one. */
export function parseReviewState(raw: string | null): ReviewState {
  if (!raw) return emptyReviewState()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return emptyReviewState()
  }
  if (!parsed || typeof parsed !== 'object') return emptyReviewState()
  const record = parsed as Record<string, unknown>
  if (record.version !== 1) return emptyReviewState()
  const reviewers = asArray<Reviewer>(record.reviewers).filter(
    (reviewer) =>
      reviewer &&
      typeof reviewer.id === 'string' &&
      typeof reviewer.name === 'string' &&
      (REVIEWER_COLORS as readonly string[]).includes(reviewer.color),
  )
  const entries = asArray<ReviewEntry>(record.entries).filter(
    (entry) =>
      entry &&
      typeof entry.id === 'string' &&
      typeof entry.quote === 'string' &&
      typeof entry.status === 'string' &&
      isReviewStatus(entry.status),
  )
  const pins = asArray<Pin>((record.pins as PinBook | undefined)?.pins ?? []).filter(
    (pin) => pin && typeof pin.id === 'string' && Number.isFinite(pin.number),
  )
  const due = record.due && typeof record.due === 'object' ? (record.due as ReviewDue) : null
  const snapshot =
    record.snapshot && typeof record.snapshot === 'object'
      ? (record.snapshot as ReviewSnapshot)
      : null
  return {
    version: 1,
    mode: record.mode === 'review' ? 'review' : 'read',
    reviewers,
    entries,
    pins: pins.length > 0 ? bookFromPins(pins) : EMPTY_PIN_BOOK,
    due,
    snapshot,
  }
}

export function readReviewState(documentId: string): ReviewState {
  try {
    return parseReviewState(window.localStorage.getItem(reviewStoreKey(documentId)))
  } catch {
    return emptyReviewState()
  }
}

/** Persist the review; false (not a throw) when storage is full or blocked. */
export function writeReviewState(documentId: string, state: ReviewState): boolean {
  try {
    window.localStorage.setItem(reviewStoreKey(documentId), JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export interface ReviewSource {
  id: string
  quote: string
  page: number
}

/**
 * Add the comments a document has that the review has not recorded yet. Each new comment gets its
 * number from the pin book, which is why the numbering survives a reload: the book is stored with
 * the review, not recomputed from what happens to be in the list.
 */
export function mergeSources(state: ReviewState, sources: readonly ReviewSource[]): ReviewState {
  let pins = state.pins
  const entries = [...state.entries]
  const known = new Set(entries.map((entry) => entry.id))
  for (const source of sources) {
    if (known.has(source.id)) continue
    const created = createPin(
      pins,
      {
        id: `pin-${source.id}`,
        page: source.page,
        x: 24,
        y: 24,
        layerId: 'comments',
        annotationId: source.id,
        createdAt: new Date().toISOString(),
      },
      COMMENT_PAGE_BOX,
    )
    if (!created.ok) continue
    pins = created.book
    entries.push({
      id: source.id,
      quote: source.quote,
      status: 'open',
      note: null,
      author: null,
      log: [],
    })
    known.add(source.id)
  }
  return { ...state, pins, entries }
}

/** The number a comment is drawn with: the pin that marks it. */
export function numberOf(state: ReviewState, entryId: string): number | null {
  const pin = state.pins.pins.find((candidate) => candidate.annotationId === entryId)
  return pin ? pin.number : null
}

export function pageOf(state: ReviewState, entryId: string): number {
  const pin = state.pins.pins.find((candidate) => candidate.annotationId === entryId)
  return pin ? pin.page : 1
}

/** The summary and compare modules read this shape; it carries the pin's number and page. */
export function toSummaryMarks(state: ReviewState): SummaryMark[] {
  return state.entries.map((entry) => ({
    id: entry.id,
    page: pageOf(state, entry.id),
    number: numberOf(state, entry.id) ?? 0,
    quote: entry.quote,
    status: entry.status,
    note: entry.note,
    author: entry.author,
  }))
}

export function statusCounts(state: ReviewState): Record<ReviewStatus, number> {
  const tally: Record<ReviewStatus, number> = { open: 0, accepted: 0, rejected: 0, done: 0 }
  for (const entry of state.entries) tally[entry.status] += 1
  return tally
}

export const REVIEW_STATUS_LIST = REVIEW_STATUSES
