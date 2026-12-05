/**
 * The workspace home (spec 04 PGS-550, PGS-551). Pure: the caller passes the pages and the clock,
 * so the sections and their order are the same every time the home opens.
 *
 * Only sections that have something in them are shown (rule 5), the order is fixed (rule 1), and
 * there are never more than seven (rule 7). Continue shows the last three pages (rule 3).
 */
export type HomeSectionKind =
  'continue' | 'today' | 'favorites' | 'recent' | 'catch-up' | 'reviews-due' | 'reminders'

export const HOME_SECTION_ORDER: readonly HomeSectionKind[] = [
  'continue',
  'today',
  'favorites',
  'recent',
  'catch-up',
  'reviews-due',
  'reminders',
]

/** Rule 7: the home never grows past this many sections. */
export const MAX_HOME_SECTIONS = 7
/** Rule 3: Continue shows three pages. */
export const CONTINUE_LIMIT = 3
/** Recent is a longer list under Continue. */
export const RECENT_LIMIT = 10
/** A page untouched for this long shows under Catch up. */
export const CATCH_UP_DAYS = 30
export const CATCH_UP_LIMIT = 5
const DAY_MS = 86_400_000

export interface HomePageRow {
  id: string
  title: string
  updatedAt: number
  favorite?: boolean
}

export interface HomeSection {
  kind: HomeSectionKind
  pages: { id: string; title: string }[]
  /** A section with no pages but a line to show, such as the day's date. */
  note?: string
}

export interface HomeInput {
  /** Live pages of the workspace, in any order. */
  pages: readonly HomePageRow[]
  /** The daily page for today, when there is one. */
  daily: { id: string; title: string } | null
  /** Today's key, so the Today section can name the day even without a page. */
  todayKey: string
  now: number
  reviewsDue?: readonly HomePageRow[]
  reminders?: readonly { id: string; title: string }[]
}

const row = (p: HomePageRow) => ({ id: p.id, title: p.title })

/** The sections to show, in order, with empty ones dropped. */
export function buildHome(input: HomeInput): { sections: HomeSection[]; empty: boolean } {
  const byNewest = [...input.pages].sort(
    (a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : 1),
  )
  const sections: HomeSection[] = []

  if (byNewest.length > 0)
    sections.push({ kind: 'continue', pages: byNewest.slice(0, CONTINUE_LIMIT).map(row) })

  sections.push({
    kind: 'today',
    pages: input.daily === null ? [] : [input.daily],
    note: input.todayKey,
  })

  const favorites = byNewest.filter((p) => p.favorite === true).map(row)
  if (favorites.length > 0) sections.push({ kind: 'favorites', pages: favorites })

  if (byNewest.length > CONTINUE_LIMIT)
    sections.push({ kind: 'recent', pages: byNewest.slice(CONTINUE_LIMIT, RECENT_LIMIT).map(row) })

  const stale = byNewest
    .filter((p) => input.now - p.updatedAt > CATCH_UP_DAYS * DAY_MS)
    .slice(0, CATCH_UP_LIMIT)
    .map(row)
  if (stale.length > 0) sections.push({ kind: 'catch-up', pages: stale })

  const reviews = (input.reviewsDue ?? []).map(row)
  if (reviews.length > 0) sections.push({ kind: 'reviews-due', pages: reviews })

  const reminders = (input.reminders ?? []).map((r) => ({ id: r.id, title: r.title }))
  if (reminders.length > 0) sections.push({ kind: 'reminders', pages: reminders })

  const kept = sections
    .filter((s) => s.pages.length > 0 || s.note !== undefined)
    .slice(0, MAX_HOME_SECTIONS)
  return { sections: kept, empty: kept.every((s) => s.pages.length === 0) }
}
