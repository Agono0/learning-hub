/**
 * Collaboration digest (spec 09 COL-039): one summary of what happened on a
 * person's pages, instead of a stream of pings.
 *
 * Rules this module owns:
 *  - a digest runs hourly, daily, or both, at the person's local hour;
 *  - it is never sent empty, so a quiet period produces no message at all;
 *  - each section lists at most five items and links to the rest;
 *  - resolved and declined items collapse into one line each rather than a list;
 *  - an event is delivered once: whatever a digest carried is marked and never
 *    appears in the next one;
 *  - quiet hours push delivery to the end of the window instead of dropping it;
 *  - an event about a page the recipient can no longer open is left out, and no
 *    page content beyond a short preview ever enters the digest.
 */

export const DIGEST_SECTIONS = [
  'mentions',
  'replies',
  'reviewRequests',
  'resolutions',
  'accessChanges',
] as const
export type DigestSection = (typeof DIGEST_SECTIONS)[number]

export type DigestFrequency = 'hourly' | 'daily'

/** At most this many items per section; the rest are behind "see all". */
export const DIGEST_SECTION_LIMIT = 5

/** No page content beyond this many characters reaches a digest. */
export const DIGEST_PREVIEW_LENGTH = 140

/** A digest email stays under this many lines. */
export const DIGEST_LINE_BUDGET = 100

export interface DigestEvent {
  id: string
  section: DigestSection
  pageId: string
  /** One line the person reads, already written for them. */
  summary: string
  /** Page text preview; trimmed to {@link DIGEST_PREVIEW_LENGTH}. */
  preview?: string | null
  /** True when the item was resolved or declined, so it is summarized, not listed. */
  settled?: boolean
  /** True once a digest carried it. */
  delivered?: boolean
  at: number
}

export interface DigestSectionView {
  section: DigestSection
  items: { id: string; pageId: string; summary: string; preview: string | null }[]
  /** How many items the section had in total, so the page can offer "see all". */
  total: number
  /** One line for the settled items of this section, or null when there were none. */
  settledLine: string | null
}

export interface DigestView {
  periodStart: number
  periodEnd: number
  sections: DigestSectionView[]
  /** Items the digest carried; these get marked delivered. */
  deliveredIds: string[]
  /** The whole digest as plain lines, which the line budget applies to. */
  lines: string[]
}

/** Events that no digest has carried yet. */
export function pendingDigestEvents(events: readonly DigestEvent[]): DigestEvent[] {
  return events.filter((event) => event.delivered !== true)
}

/** Page text preview, cut at the limit without splitting a word where it can be helped. */
export function digestPreview(text: string | null | undefined): string | null {
  if (!text) return null
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return null
  if (clean.length <= DIGEST_PREVIEW_LENGTH) return clean
  const cut = clean.slice(0, DIGEST_PREVIEW_LENGTH)
  const lastSpace = cut.lastIndexOf(' ')
  return `${lastSpace > DIGEST_PREVIEW_LENGTH / 2 ? cut.slice(0, lastSpace) : cut}…`
}

/**
 * Build the digest for one period. `visiblePageIds` is what the recipient can
 * still open; an event about any other page is dropped. Returns null when there
 * is nothing to say, because an empty digest is never sent.
 */
export function buildDigest(input: {
  events: readonly DigestEvent[]
  visiblePageIds: ReadonlySet<string>
  periodStart: number
  periodEnd: number
}): DigestView | null {
  const usable = pendingDigestEvents(input.events).filter(
    (event) =>
      input.visiblePageIds.has(event.pageId) &&
      event.at >= input.periodStart &&
      event.at < input.periodEnd,
  )
  if (usable.length === 0) return null
  const sections: DigestSectionView[] = []
  const lines: string[] = []
  const deliveredIds: string[] = []
  for (const section of DIGEST_SECTIONS) {
    const events = usable.filter((event) => event.section === section)
    if (events.length === 0) continue
    const open = events.filter((event) => event.settled !== true)
    const settled = events.filter((event) => event.settled === true)
    const items = open.slice(0, DIGEST_SECTION_LIMIT).map((event) => ({
      id: event.id,
      pageId: event.pageId,
      summary: event.summary,
      preview: digestPreview(event.preview),
    }))
    const settledLine =
      settled.length === 0
        ? null
        : `${settled.length} ${section === 'reviewRequests' ? 'request' : 'item'}${settled.length === 1 ? '' : 's'} settled`
    sections.push({ section, items, total: open.length, settledLine })
    lines.push(section)
    for (const item of items) {
      lines.push(`- ${item.summary}`)
      if (item.preview) lines.push(`  ${item.preview}`)
    }
    if (open.length > items.length) lines.push(`see all ${open.length}`)
    if (settledLine) lines.push(settledLine)
    // Everything the digest mentions is delivered: the listed items, the rest
    // behind "see all", and the settled ones summarized in one line.
    deliveredIds.push(...events.map((event) => event.id))
  }
  return {
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    sections,
    deliveredIds,
    lines: lines.slice(0, DIGEST_LINE_BUDGET),
  }
}

/** The next digest time for a frequency and a local hour, given the last run. */
export function nextDigestAt(input: {
  frequency: DigestFrequency
  localHour: number
  now: number
  lastRunAt: number | null
}): number {
  const hour = Math.max(0, Math.min(23, Math.round(input.localHour)))
  const step = input.frequency === 'hourly' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000
  const base = input.lastRunAt ?? input.now
  const candidate = base + step
  if (input.frequency === 'hourly') return candidate
  // A daily digest lands at the person's local hour, so keep pushing forward by a
  // day until the candidate falls on that hour.
  let next = candidate
  for (let guard = 0; guard < 3; guard += 1) {
    const local = new Date(next).getHours()
    if (local === hour) return next
    next += ((hour - local + 24) % 24) * 60 * 60 * 1000
  }
  return next
}

/**
 * Quiet hours shift delivery to the end of the window; they never drop a digest.
 * `quietUntil` is the end of the window, or null when the moment is not quiet.
 */
export function shiftForQuietHours(input: { at: number; quietUntil: number | null }): number {
  if (input.quietUntil === null) return input.at
  return Math.max(input.at, input.quietUntil)
}

/** Whether a person gets a digest at all, and by which channels. */
export function digestEnabled(input: {
  frequency: DigestFrequency | null
  emailEnabled: boolean
}): { send: boolean; inApp: boolean; email: boolean } {
  if (!input.frequency) return { send: false, inApp: false, email: false }
  // Someone with email off still gets the in-app digest entry.
  return { send: true, inApp: true, email: input.emailEnabled }
}

/** The reader's digest choice as stored in the notification prefs. */
export interface DigestPrefs {
  frequency: 'off' | DigestFrequency
  hour: number
}

/** The stored choice as the engine's frequency: `off` becomes null. */
export function digestFrequency(prefs: DigestPrefs): DigestFrequency | null {
  return prefs.frequency === 'off' ? null : prefs.frequency
}

/**
 * Whether a digest is due now. A person who never had one is due as soon as the
 * schedule allows (a daily digest still waits for its local hour). Quiet hours and
 * Do-Not-Disturb hold a due digest back; it goes out when they end, never dropped.
 */
export function digestDue(input: {
  prefs: DigestPrefs
  now: number
  lastRunAt: number | null
  held: boolean
}): { due: boolean; nextAt: number | null } {
  const frequency = digestFrequency(input.prefs)
  if (!frequency) return { due: false, nextAt: null }
  const step = frequency === 'hourly' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000
  const nextAt = nextDigestAt({
    frequency,
    localHour: input.prefs.hour,
    now: input.now,
    lastRunAt: input.lastRunAt ?? input.now - step,
  })
  return { due: !input.held && input.now >= nextAt, nextAt }
}

/** One comment-inbox entry, reduced to what the digest needs. */
export interface DigestInboxEntry {
  threadId: string
  pageId: string
  pageTitle: string
  commentCount: number
  resolved: boolean
  unread: boolean
  lastActivityAt: number
  memberships: readonly string[]
  preview: string
}

/**
 * Turn the reader's comment inbox into digest events. Only threads the reader has
 * not read count. A resolved thread is a settled resolution, a mention is a
 * mention, and any other thread the reader is in is a reply.
 */
export function inboxToDigestEvents(entries: readonly DigestInboxEntry[]): DigestEvent[] {
  const events: DigestEvent[] = []
  for (const entry of entries) {
    if (!entry.unread) continue
    const id = `${entry.threadId}:${entry.lastActivityAt}`
    const base = { id, pageId: entry.pageId, at: entry.lastActivityAt }
    if (entry.resolved) {
      events.push({
        ...base,
        section: 'resolutions',
        summary: `Resolved on ${entry.pageTitle}`,
        settled: true,
      })
    } else if (entry.memberships.includes('mentions')) {
      events.push({
        ...base,
        section: 'mentions',
        summary: `You were mentioned on ${entry.pageTitle}`,
        preview: entry.preview,
      })
    } else if (entry.memberships.includes('replies')) {
      events.push({
        ...base,
        section: 'replies',
        summary: `New reply on ${entry.pageTitle}`,
        preview: entry.preview,
      })
    }
  }
  return events
}

/** The notice a delivered digest shows: a count line and the first lines of the digest. */
export function digestNotice(view: DigestView): { title: string; body: string } {
  const total = view.sections.reduce((sum, s) => sum + s.total + (s.settledLine ? 1 : 0), 0)
  return {
    title: 'Your collaboration digest',
    body: `${total} update${total === 1 ? '' : 's'}. ${view.lines.slice(1, 3).join(' ')}`.slice(
      0,
      200,
    ),
  }
}
