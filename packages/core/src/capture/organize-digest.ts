/**
 * Capture digests and stale detection (spec 17.55 DGS-001 to DGS-004, DGS-008; spec 17.53
 * RNW-001 and RNW-003).
 *
 * Everything is computed locally from the captures the app already holds; nothing is sent
 * anywhere (DGS-005 rule 2). The digest groups a day or a week of captures by course, counts them
 * by source and type, lists the top tags and renders to Markdown text for export. Stale detection
 * marks inbox items older than a threshold (default 14 days) without deleting or changing them
 * (RNW-001 rule 4), and `planArchiveStale` lists exactly what a bulk archive would touch.
 *
 * Days are cut by the reader's own clock: callers pass `tzOffsetMinutes` (minutes east of UTC,
 * the value `new Date().getTimezoneOffset()` negated) so a capture made at 00:30 local lands on
 * that local day, not the previous UTC day. Weeks start on `weekStart` (0 Sunday to 6 Saturday).
 */

import { OLDER_THAN_DAYS } from './digest'

export type CaptureSource = 'extension' | 'share' | 'composer' | 'voice' | 'import' | 'other'

export interface DigestCapture {
  id: number
  text: string
  createdAt: string
  course: string | null
  tags: string[]
  source: CaptureSource
  /** `new`, `accepted`, `deferred` or `discarded`; discarded captures never appear. */
  state: 'new' | 'accepted' | 'deferred' | 'discarded'
  /** Has the user opened it? */
  seen: boolean
  /** Is it filed into a course or folder? */
  filed: boolean
}

/** The 14-day staleness default is #1368's OLDER_THAN_DAYS, imported so the two cannot drift. */
export const DEFAULT_STALE_DAYS = OLDER_THAN_DAYS
export const MIN_STALE_DAYS = 3
export const MAX_STALE_DAYS = 365
export const TOP_TAGS = 5
export const UNFILED_LABEL = 'Unfiled'

const DAY_MS = 86_400_000

/** Local calendar day `YYYY-MM-DD` of an instant for a reader at `tzOffsetMinutes` east of UTC. */
export function captureLocalDay(iso: string, tzOffsetMinutes: number): string {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  return new Date(t + tzOffsetMinutes * 60_000).toISOString().slice(0, 10)
}

/** The local day number (days since 1970-01-01) for a `YYYY-MM-DD` string. */
const dayNumber = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY_MS)
const dayFromNumber = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10)

/** First day of the week containing `day`, for a week that starts on `weekStart`. */
export function captureWeekStartOf(day: string, weekStart = 0): string {
  const n = dayNumber(day)
  const dow = new Date(n * DAY_MS).getUTCDay()
  const back = (dow - weekStart + 7) % 7
  return dayFromNumber(n - back)
}

export interface DigestGroup {
  course: string
  count: number
  items: { id: number; preview: string; createdAt: string; source: CaptureSource }[]
}

export interface Digest {
  from: string
  /** Inclusive last day. */
  to: string
  total: number
  groups: DigestGroup[]
  bySource: { source: CaptureSource; count: number }[]
  topTags: { tag: string; count: number }[]
  /** True when there is nothing to show; the caller stays quiet (DGS-001 rule 4). */
  empty: boolean
}

export function capturePreviewOf(text: string, max = 80): string {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line
}

/** Digest of the inclusive local-day range `from`..`to`. Discarded captures are left out. */
export function buildDigest(
  captures: DigestCapture[],
  from: string,
  to: string,
  tzOffsetMinutes = 0,
): Digest {
  const inRange = captures
    .filter((c) => c.state !== 'discarded')
    .filter((c) => {
      const d = captureLocalDay(c.createdAt, tzOffsetMinutes)
      return d !== '' && d >= from && d <= to
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id)

  const byCourse = new Map<string, DigestGroup>()
  const sources = new Map<CaptureSource, number>()
  const tags = new Map<string, { tag: string; count: number }>()
  for (const c of inRange) {
    const course = c.course?.trim() || UNFILED_LABEL
    const g = byCourse.get(course) ?? { course, count: 0, items: [] }
    g.count += 1
    g.items.push({
      id: c.id,
      preview: capturePreviewOf(c.text),
      createdAt: c.createdAt,
      source: c.source,
    })
    byCourse.set(course, g)
    sources.set(c.source, (sources.get(c.source) ?? 0) + 1)
    const seen = new Set<string>()
    for (const t of c.tags) {
      const k = t.normalize('NFKC').toLocaleLowerCase()
      if (!k || seen.has(k)) continue
      seen.add(k)
      const e = tags.get(k) ?? { tag: t, count: 0 }
      e.count += 1
      tags.set(k, e)
    }
  }
  const groups = [...byCourse.values()].sort(
    (a, b) =>
      (a.course === UNFILED_LABEL ? 1 : 0) - (b.course === UNFILED_LABEL ? 1 : 0) ||
      b.count - a.count ||
      a.course.localeCompare(b.course),
  )
  return {
    from,
    to,
    total: inRange.length,
    groups,
    bySource: [...sources.entries()]
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count || a.source.localeCompare(b.source)),
    topTags: [...tags.values()]
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
      .slice(0, TOP_TAGS),
    empty: inRange.length === 0,
  }
}

/** The digest for one local day. */
export const dailyDigest = (captures: DigestCapture[], day: string, tz = 0): Digest =>
  buildDigest(captures, day, day, tz)

/** The digest for the week containing `day`. */
export function weeklyDigest(
  captures: DigestCapture[],
  day: string,
  tz = 0,
  weekStart = 0,
): Digest {
  const from = captureWeekStartOf(day, weekStart)
  return buildDigest(captures, from, dayFromNumber(dayNumber(from) + 6), tz)
}

export interface WeekCompare {
  thisWeek: number
  lastWeek: number
  /** Difference in plain numbers, never a streak or a score (DGS-002 rule 5). */
  delta: number
}

/** Count of this week's captures against last week's, per source when `source` is given. */
export function compareWeeks(
  captures: DigestCapture[],
  day: string,
  tz = 0,
  weekStart = 0,
  source?: CaptureSource,
): WeekCompare {
  const pick = source ? captures.filter((c) => c.source === source) : captures
  const thisStart = captureWeekStartOf(day, weekStart)
  const lastDay = dayFromNumber(dayNumber(thisStart) - 1)
  const thisWeek = weeklyDigest(pick, day, tz, weekStart).total
  const lastWeek = weeklyDigest(pick, lastDay, tz, weekStart).total
  return { thisWeek, lastWeek, delta: thisWeek - lastWeek }
}

export type UnreadFilter = 'unread' | 'unfiled' | 'both' | 'either'

/** Items never opened or never filed (DGS-003). `both` needs both, `either` needs one. */
export function unreadOrUnfiled(
  captures: DigestCapture[],
  filter: UnreadFilter = 'either',
): DigestCapture[] {
  return captures
    .filter((c) => c.state === 'new' || c.state === 'deferred')
    .filter((c) => {
      const unread = !c.seen
      const unfiled = !c.filed
      if (filter === 'unread') return unread
      if (filter === 'unfiled') return unfiled
      if (filter === 'both') return unread && unfiled
      return unread || unfiled
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id)
}

const AR_DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g

/** Fold for matching: lower-case, Arabic diacritics and tatweel removed, alef and ya variants joined. */
export function foldCaptureText(s: string): string {
  return s
    .normalize('NFKC')
    .replace(AR_DIACRITICS, '')
    .replace(/[\u0622\u0623\u0625]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .toLocaleLowerCase()
}

/** Search inside a digest (DGS-008): every word must match the preview text, optional tag filter. */
export function searchDigest(
  captures: DigestCapture[],
  digest: Digest,
  query: string,
  tag?: string,
): { matches: DigestCapture[]; count: number } {
  const ids = new Set(digest.groups.flatMap((g) => g.items.map((i) => i.id)))
  const words = foldCaptureText(query).split(/\s+/).filter(Boolean)
  const tagKey = tag ? foldCaptureText(tag) : null
  const matches = captures.filter((c) => {
    if (!ids.has(c.id)) return false
    if (tagKey && !c.tags.some((t) => foldCaptureText(t) === tagKey)) return false
    const hay = foldCaptureText(c.text)
    return words.every((w) => hay.includes(w))
  })
  return { matches, count: matches.length }
}

const SOURCE_NAME: Record<CaptureSource, string> = {
  extension: 'Browser extension',
  share: 'Share sheet',
  composer: 'Composer',
  voice: 'Voice',
  import: 'Import',
  other: 'Other',
}

export const sourceName = (s: CaptureSource): string => SOURCE_NAME[s]

/**
 * Render a digest as Markdown for export (DGS-005): one heading per course group, a count in each
 * heading, a list of items, and a short summary of sources and top tags. Plain text, no tables,
 * so a screen reader and a text editor both read it in order (DGS-007).
 */
export function digestToMarkdown(d: Digest): string {
  const range = d.from === d.to ? d.from : `${d.from} to ${d.to}`
  const lines: string[] = [`# Capture digest, ${range}`, '']
  if (d.empty) {
    lines.push('No captures in this period.')
    return `${lines.join('\n')}\n`
  }
  lines.push(`${d.total} ${d.total === 1 ? 'capture' : 'captures'}.`, '')
  for (const g of d.groups) {
    lines.push(`## ${g.course} (${g.count})`, '')
    for (const i of g.items) lines.push(`- ${i.preview || '(empty)'}`)
    lines.push('')
  }
  lines.push('## Sources', '')
  for (const s of d.bySource) lines.push(`- ${SOURCE_NAME[s.source]}: ${s.count}`)
  if (d.topTags.length > 0) {
    lines.push('', '## Top tags', '')
    for (const t of d.topTags) lines.push(`- ${t.tag}: ${t.count}`)
  }
  return `${lines.join('\n')}\n`
}

export type StaleError = 'bad-threshold'

/** Clamp and validate the stale threshold setting (RNW-001 rule 1). */
export function normalizeStaleDays(
  days: number,
): { ok: true; days: number } | { ok: false; error: StaleError } {
  if (!Number.isFinite(days) || !Number.isInteger(days))
    return { ok: false, error: 'bad-threshold' }
  if (days < MIN_STALE_DAYS || days > MAX_STALE_DAYS) return { ok: false, error: 'bad-threshold' }
  return { ok: true, days }
}

export interface StaleItem {
  id: number
  ageDays: number
}

/** Inbox items older than the threshold, oldest first. Deferred items are stale only after their date. */
export function findStale(
  captures: (DigestCapture & { deferredUntil?: string | null })[],
  now: Date,
  days = DEFAULT_STALE_DAYS,
): StaleItem[] {
  const out: StaleItem[] = []
  for (const c of captures) {
    if (c.state === 'accepted' || c.state === 'discarded') continue
    if (c.state === 'deferred' && c.deferredUntil && Date.parse(c.deferredUntil) > now.getTime())
      continue
    const age = Math.floor((now.getTime() - Date.parse(c.createdAt)) / DAY_MS)
    if (Number.isNaN(age) || age < days) continue
    out.push({ id: c.id, ageDays: age })
  }
  return out.sort((a, b) => b.ageDays - a.ageDays || a.id - b.id)
}

export interface ArchivePlan {
  ids: number[]
  count: number
  /** Oldest age in days, shown in the confirmation. */
  oldestDays: number
}

/**
 * What a bulk archive of stale items would touch (RNW-003). `olderThanDays` selects by age; the
 * result is never a delete, only the ids to move to the archive list, so search and undo still find
 * them.
 */
export function planArchiveStale(
  captures: (DigestCapture & { deferredUntil?: string | null })[],
  now: Date,
  olderThanDays = DEFAULT_STALE_DAYS,
): ArchivePlan {
  const stale = findStale(captures, now, olderThanDays)
  return { ids: stale.map((s) => s.id), count: stale.length, oldestDays: stale[0]?.ageDays ?? 0 }
}
