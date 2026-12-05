/**
 * The comment inbox (spec 09 COL-029): one place for the threads that need the
 * reader — mentions, threads they started, replies to threads they take part
 * in, and resolved threads — plus every thread on a page they watch.
 *
 * The store layer gathers the facts; this module decides membership, ordering,
 * previews, read state and pagination, so the handler and the panel never
 * invent their own rule.
 *
 * Rules it owns:
 *  - filters are `mentions`, `mine`, `replies`, `assigned`, `resolved`, `all`;
 *    `assigned` is empty until review requests (COL-036) land, and the panel
 *    says so instead of guessing;
 *  - entries are threads, not comments, newest activity first;
 *  - a page is 50 entries, with "load more" asking for the next 50, never the
 *    whole list at once;
 *  - a thread is unread when its newest comment is someone else's and newer
 *    than the reader's mark; clearing the inbox marks everything read and
 *    deletes nothing;
 *  - a thread on a page the reader can no longer open never reaches the list,
 *    because the store only loads pages the workspace still shows them.
 */

export const INBOX_FILTERS = ['mentions', 'mine', 'replies', 'assigned', 'resolved', 'all'] as const
export type InboxFilter = (typeof INBOX_FILTERS)[number]

/** The inbox opens on `all`, the one filter that never hides an unread thread. */
export const DEFAULT_INBOX_FILTER: InboxFilter = 'all'

/** Entries per page; "load more" asks for the next slice. */
export const INBOX_PAGE_SIZE = 50

/** Longest comment preview in an entry. */
export const INBOX_PREVIEW_CHARS = 140

/** The badge stops counting at this number and shows `99+`. */
export const INBOX_COUNT_CAP = 99

/** What the store knows about one thread. */
export interface InboxThreadFacts {
  threadId: string
  pageId: string
  createdBy: string
  resolvedAt: number | null
  /** Distinct authors of non-deleted comments. */
  commenters: readonly string[]
  /** People mentioned anywhere in the thread. */
  mentionedUserIds: readonly string[]
  /** Newest non-deleted comment time; the thread's creation time when it has none. */
  lastActivityAt: number
  /** Author of that newest comment, or null when the thread has no comments. */
  lastCommentAuthorId: string | null
}

/**
 * The filters a thread belongs to for one reader. Watching a page puts its
 * threads under `all` without needing a mention. `assigned` stays empty until
 * COL-036: no rule here invents an assignment.
 */
export function inboxMembership(
  facts: InboxThreadFacts,
  viewerId: string,
  watchedPageIds: readonly string[],
): InboxFilter[] {
  const mentioned = facts.mentionedUserIds.includes(viewerId)
  const mine = facts.createdBy === viewerId
  const participates = mine || mentioned || facts.commenters.includes(viewerId)
  // A reply answers a thread the reader started or commented in; a bare mention is not a reply.
  const replied =
    (mine || facts.commenters.includes(viewerId)) &&
    facts.commenters.some((commenter) => commenter !== viewerId)
  const watched = watchedPageIds.includes(facts.pageId)
  const out: InboxFilter[] = []
  if (mentioned) out.push('mentions')
  if (mine) out.push('mine')
  if (replied) out.push('replies')
  if (facts.resolvedAt !== null && participates) out.push('resolved')
  if (mentioned || mine || replied || watched) out.push('all')
  return out
}

/**
 * A thread is unread when its newest comment is someone else's and newer than
 * the reader's mark. A thread with no comments, or whose newest comment is the
 * reader's own, is read.
 */
export function inboxUnread(
  facts: InboxThreadFacts,
  viewerId: string,
  readAt: number | null,
): boolean {
  if (facts.lastCommentAuthorId === null || facts.lastCommentAuthorId === viewerId) return false
  return facts.lastActivityAt > (readAt ?? 0)
}

/** A comment preview capped at 140 code points with an ellipsis. */
export function inboxPreview(body: string, cap = INBOX_PREVIEW_CHARS): string {
  const chars = [...body.replace(/\s+/g, ' ').trim()]
  if (chars.length <= cap) return chars.join('')
  return `${chars.slice(0, cap - 1).join('')}…`
}

/** One inbox row. */
export interface InboxEntry {
  facts: InboxThreadFacts
  pageTitle: string
  preview: string
  commentCount: number
  readAt: number | null
  memberships: readonly InboxFilter[]
  unread: boolean
}

/** Newest activity first, ties broken by thread id so paging is stable. */
export function sortInbox(entries: readonly InboxEntry[]): InboxEntry[] {
  return [...entries].sort(
    (a, b) =>
      b.facts.lastActivityAt - a.facts.lastActivityAt ||
      a.facts.threadId.localeCompare(b.facts.threadId),
  )
}

export interface InboxPage {
  items: InboxEntry[]
  hasMore: boolean
  nextOffset: number
}

/** One page of entries; the panel never loads the whole list at once. */
export function inboxPage(
  entries: readonly InboxEntry[],
  offset = 0,
  size = INBOX_PAGE_SIZE,
): InboxPage {
  const start = Math.max(0, offset)
  const items = entries.slice(start, start + size)
  const nextOffset = start + items.length
  return { items, hasMore: nextOffset < entries.length, nextOffset }
}

/** Per-filter counts for the tabs, computed over the same entries. */
export function inboxCounts(entries: readonly InboxEntry[]): Record<InboxFilter, number> {
  const counts = Object.fromEntries(INBOX_FILTERS.map((filter) => [filter, 0])) as Record<
    InboxFilter,
    number
  >
  for (const entry of entries) {
    for (const filter of entry.memberships) counts[filter] += 1
  }
  return counts
}

/** The badge text: the count, or `99+` above the cap. */
export function inboxCountBadge(total: number): string {
  const live = Math.max(0, Math.trunc(total))
  return live > INBOX_COUNT_CAP ? `${INBOX_COUNT_CAP}+` : String(live)
}

/** The unread total across every entry, for the bell and the sidebar badge. */
export function inboxUnreadTotal(entries: readonly InboxEntry[]): number {
  return entries.filter((entry) => entry.unread).length
}
