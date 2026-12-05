/**
 * Calendar feed subscriptions (CAL-006).
 *
 * `ics.ts` already parses and exports ICS text. This module owns the parts
 * around it: what a feed URL may be, when a feed refreshes and backs off,
 * what the import report says it left out, and how a feed event becomes a
 * read-only planner layer item.
 *
 * Feed URLs are secrets (many calendar providers put a token in the path).
 * They are stored with the feed row only. `redactFeedUrl` is the one form
 * that may go into logs, analytics or an error message.
 */
import type { CalendarFeedEvent } from '../ics'

export const FEED_SCHEMES = ['https:', 'webcal:'] as const

/** Default refresh interval, hourly (a proposal in the spec). */
export const FEED_REFRESH_MINUTES = 60
/** Backoff ceiling after repeated failures. */
export const FEED_MAX_BACKOFF_MINUTES = 24 * 60
/** After this many failures in a row the feed is shown as needing attention. */
export const FEED_ATTENTION_FAILS = 5
/** Most feeds one user may subscribe to. */
export const MAX_FEEDS = 20
/** Largest feed body the importer reads, in bytes. */
export const MAX_FEED_BYTES = 5 * 1024 * 1024

export type FeedUrlProblem = 'empty' | 'not-a-url' | 'scheme' | 'private-host' | 'credentials'

export type FeedUrlCheck = { ok: true; url: string } | { ok: false; problem: FeedUrlProblem }

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true
  }
  if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) {
    // The fc/fd/fe80 prefixes only mean IPv6 private ranges when the host has a colon.
    if (h.includes(':')) return true
  }
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h)
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])]
    if (a === 10 || a === 127 || a === 0) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
  }
  return false
}

/**
 * A feed URL the server may fetch. `webcal:` is rewritten to `https:`.
 * Private and loopback hosts are refused so a feed cannot turn the server
 * into a probe of its own network, and a URL with embedded credentials is
 * refused so they never land in a log.
 */
export function checkFeedUrl(raw: string): FeedUrlCheck {
  const text = raw.trim()
  if (!text) return { ok: false, problem: 'empty' }
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return { ok: false, problem: 'not-a-url' }
  }
  if (!(FEED_SCHEMES as readonly string[]).includes(url.protocol)) {
    return { ok: false, problem: 'scheme' }
  }
  if (url.username || url.password) return { ok: false, problem: 'credentials' }
  if (isPrivateHost(url.hostname)) return { ok: false, problem: 'private-host' }
  if (url.protocol === 'webcal:') url = new URL(`https://${url.host}${url.pathname}${url.search}`)
  return { ok: true, url: url.toString() }
}

/** The only form of a feed URL that may be logged: host plus a hint of the path. */
export function redactFeedUrl(raw: string): string {
  try {
    const url = new URL(raw)
    const tail = url.pathname.length > 1 ? '/…' : '/'
    return `${url.protocol}//${url.hostname}${tail}`
  } catch {
    return '(invalid feed url)'
  }
}

export interface FeedState {
  lastOkAt: string | null
  lastError: string | null
  failCount: number
}

/**
 * Minutes until the next scheduled refresh. Success waits the normal
 * interval; each failure doubles the wait up to a day, so a dead feed stops
 * costing requests but a transient error recovers within an hour or two.
 */
export function refreshDelayMinutes(failCount: number, baseMinutes = FEED_REFRESH_MINUTES): number {
  const fails = Math.max(0, Math.trunc(failCount))
  return Math.min(FEED_MAX_BACKOFF_MINUTES, baseMinutes * 2 ** Math.min(fails, 10))
}

/** When the feed is next due, as an ISO instant. A never-fetched feed is due now. */
export function nextRefreshAt(state: FeedState, lastAttemptAt: string | null, now: Date): string {
  if (!lastAttemptAt) return now.toISOString()
  const due = new Date(lastAttemptAt).getTime() + refreshDelayMinutes(state.failCount) * 60_000
  return new Date(Number.isFinite(due) ? due : now.getTime()).toISOString()
}

export function isFeedDue(state: FeedState, lastAttemptAt: string | null, now: Date): boolean {
  return new Date(nextRefreshAt(state, lastAttemptAt, now)).getTime() <= now.getTime()
}

export type FeedHealth = 'ok' | 'stale' | 'failing' | 'attention' | 'never'

/** The one word the feeds list shows next to each feed (CAL-025 states). */
export function feedHealth(state: FeedState, now: Date): FeedHealth {
  if (state.failCount >= FEED_ATTENTION_FAILS) return 'attention'
  if (state.failCount > 0) return 'failing'
  if (!state.lastOkAt) return 'never'
  const age = now.getTime() - new Date(state.lastOkAt).getTime()
  return age > 3 * FEED_REFRESH_MINUTES * 60_000 ? 'stale' : 'ok'
}

/* ---------------------------------------------------------------------- */
/* Import report                                                          */
/* ---------------------------------------------------------------------- */

export const UNSUPPORTED_FEED_FEATURES = [
  'attendee',
  'attachment',
  'alarm',
  'recurrence',
  'free-busy',
  'journal',
] as const
export type UnsupportedFeedFeature = (typeof UNSUPPORTED_FEED_FEATURES)[number]

export interface FeedImportReport {
  events: number
  todos: number
  /** Events the feed marked cancelled: shown, never imported as live items (ICL-001 rule 7). */
  cancelled: number
  /** Features found in the text that the planner layer does not use. Never dropped silently. */
  unsupported: Array<{ feature: UnsupportedFeedFeature; count: number }>
  /** True when the body was cut at {@link MAX_FEED_BYTES}. */
  truncated: boolean
}

const FEATURE_PATTERNS: Array<[UnsupportedFeedFeature, RegExp]> = [
  ['attendee', /^ATTENDEE[;:]/gim],
  ['attachment', /^ATTACH[;:]/gim],
  ['alarm', /^BEGIN:VALARM/gim],
  ['recurrence', /^(RRULE|RDATE|EXRULE)[;:]/gim],
  ['free-busy', /^BEGIN:VFREEBUSY/gim],
  ['journal', /^BEGIN:VJOURNAL/gim],
]

/** Count the ICS features this importer does not apply, so the report can list them. */
export function scanUnsupportedFeatures(text: string): FeedImportReport['unsupported'] {
  const out: FeedImportReport['unsupported'] = []
  for (const [feature, re] of FEATURE_PATTERNS) {
    const count = (text.match(re) ?? []).length
    if (count > 0) out.push({ feature, count })
  }
  return out
}

/** How each unsupported feature is named in the import sentence. */
const FEATURE_WORDS: Record<UnsupportedFeedFeature, string> = {
  attendee: 'attendees',
  attachment: 'attachments',
  alarm: 'alarms',
  recurrence: 'repeats',
  'free-busy': 'free/busy blocks',
  journal: 'journal entries',
}

/**
 * The one sentence an import shows (ICL-001 UI): what arrived, what was
 * skipped, and every feature that was listed rather than applied. Nothing is
 * dropped silently, so the sentence always names the repeats and attendees.
 */
export function describeImportReport(report: FeedImportReport): string {
  const parts = [
    `Imported ${report.events} ${report.events === 1 ? 'event' : 'events'}, ${report.todos} ${
      report.todos === 1 ? 'todo' : 'todos'
    }.`,
  ]
  if (report.cancelled > 0) parts.push(`Skipped ${report.cancelled} cancelled.`)
  if (report.unsupported.length > 0) {
    parts.push(
      `Not supported: ${report.unsupported.map((entry) => `${FEATURE_WORDS[entry.feature]} (${entry.count})`).join(', ')}.`,
    )
  }
  if (report.truncated) parts.push('The feed was larger than the import limit and was cut.')
  return parts.join(' ')
}

export function buildFeedImportReport(
  text: string,
  parsed: { events: readonly { status?: string | null }[]; todos: readonly unknown[] },
  bytes = text.length,
): FeedImportReport {
  return {
    events: parsed.events.length,
    todos: parsed.todos.length,
    cancelled: parsed.events.filter((event) => (event.status ?? '').toLowerCase() === 'cancelled')
      .length,
    unsupported: scanUnsupportedFeatures(text),
    truncated: bytes > MAX_FEED_BYTES,
  }
}

/* ---------------------------------------------------------------------- */
/* Read-only layer items                                                  */
/* ---------------------------------------------------------------------- */

export interface FeedLayerItem {
  /** `feed:<feedId>:<uid>`, stable across refreshes. */
  id: string
  feedId: number
  title: string
  start: string
  end: string | null
  allDay: boolean
  color: string
  /** Always true: feed events can be hidden but never edited here. */
  readOnly: true
  cancelled: boolean
}

/**
 * A feed event as a planner layer item. The description is deliberately left
 * out: feed details never get copied onto shared pages (CAL-021), and the
 * layer only needs a title and a time.
 */
export function toLayerItem(
  feed: { id: number; color: string },
  event: CalendarFeedEvent,
): FeedLayerItem {
  return {
    id: `feed:${feed.id}:${event.uid}`,
    feedId: feed.id,
    title: event.title,
    start: event.start,
    end: event.end,
    allDay: event.allDay,
    color: feed.color,
    readOnly: true,
    cancelled: event.status === 'cancelled',
  }
}

/** Day keys (`YYYY-MM-DD`) in [fromKey, toKey] that a layer item touches. */
export function layerItemDays(item: FeedLayerItem, fromKey: string, toKey: string): string[] {
  const startKey = item.start.slice(0, 10)
  let lastKey = (item.end ?? item.start).slice(0, 10)
  // All-day DTEND is exclusive (RFC 5545): the last shown day is the day before it.
  if (item.allDay && item.end && lastKey > startKey) {
    const d = new Date(`${lastKey}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() - 1)
    lastKey = d.toISOString().slice(0, 10)
  }
  const days: string[] = []
  const from = startKey > fromKey ? startKey : fromKey
  const to = lastKey < toKey ? lastKey : toKey
  for (let k = from; k <= to;) {
    days.push(k)
    const d = new Date(`${k}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + 1)
    k = d.toISOString().slice(0, 10)
  }
  return days
}
