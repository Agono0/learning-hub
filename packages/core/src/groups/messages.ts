/**
 * Group messages: mentions, threads, per-group notification mode, unread positions and the edit
 * window (spec SOC-1701 to SOC-1705). Pure rules. The safety filter is passed in so this module
 * does not depend on the room code; callers pass `filterContentSafety` from `online`.
 */

export const MESSAGE_MAX_CHARS = 500
/** Proposal in SOC-1705: edit or delete within 15 minutes. */
export const EDIT_WINDOW_MS = 15 * 60_000
/** Proposal in SOC-1704: show 99+ above 99. */
export const UNREAD_DISPLAY_CAP = 99
/** Proposal in SOC-1701: one group handle that notifies no one individually. */
export const GROUP_HANDLE = 'group'

export type NotifyMode = 'all' | 'mentions' | 'muted'
/** The default for a new membership is mentions only. */
export const DEFAULT_NOTIFY_MODE: NotifyMode = 'mentions'

export interface GroupMemberRef {
  userId: string
  handle: string
  /** True after the person leaves; their handle then resolves to plain text. */
  left?: boolean
}

export interface ResolvedMentions {
  /** Distinct members mentioned, in order of first appearance. */
  userIds: string[]
  groupWide: boolean
  /** Handles that did not resolve and stay plain text. */
  plain: string[]
}

const MENTION_RE = /(^|[^\w])@([\w.-]{1,32})/g

/** Resolves @handles against current members. Matching ignores case. */
export function resolveMentions(
  text: string,
  members: GroupMemberRef[],
  authorId: string,
): ResolvedMentions {
  const byHandle = new Map(
    members.filter((m) => !m.left).map((m) => [m.handle.toLowerCase(), m.userId] as const),
  )
  const userIds: string[] = []
  const plain: string[] = []
  let groupWide = false
  for (const match of text.matchAll(MENTION_RE)) {
    const handle = match[2]!.toLowerCase()
    if (handle === GROUP_HANDLE) {
      groupWide = true
      continue
    }
    const id = byHandle.get(handle)
    if (!id) {
      plain.push(match[2]!)
    } else if (id !== authorId && !userIds.includes(id)) {
      userIds.push(id)
    }
  }
  return { userIds, groupWide, plain }
}

export type MessageError =
  { code: 'empty' } | { code: 'too_long'; max: number; length: number } | { code: 'unsafe' }

/** Length counts characters as typed, so a mention counts as its characters, not as one. */
export function validateMessage(
  text: string,
  filter: (t: string) => { isClean: boolean },
): MessageError | null {
  if (text.trim().length === 0) return { code: 'empty' }
  const length = [...text].length
  if (length > MESSAGE_MAX_CHARS) return { code: 'too_long', max: MESSAGE_MAX_CHARS, length }
  if (!filter(text).isClean) return { code: 'unsafe' }
  return null
}

export interface Delivery {
  userId: string
  /** OS notification sent. */
  push: boolean
  /** Entry in the app's own notification centre, which never leaves the app. */
  inApp: boolean
}

/**
 * Plans deliveries for one message. Each mentioned person gets one entry per message. A muted
 * group sends no OS notification, even for a mention, but still writes the in-app entry.
 */
export function planDeliveries(
  mentioned: string[],
  modes: Record<string, NotifyMode | undefined>,
  everyone: string[],
  authorId: string,
): Delivery[] {
  const out: Delivery[] = []
  for (const userId of everyone) {
    if (userId === authorId) continue
    const mode = modes[userId] ?? DEFAULT_NOTIFY_MODE
    const isMentioned = mentioned.includes(userId)
    if (mode === 'muted') {
      if (isMentioned) out.push({ userId, push: false, inApp: true })
    } else if (mode === 'all' || isMentioned) {
      out.push({ userId, push: true, inApp: true })
    }
  }
  return out
}

export interface ThreadMessage {
  id: string
  parentId: string | null
  deleted?: boolean
  createdAt: number
}

/** A reply to a reply attaches to the same parent, so threads stay one level deep. */
export function threadParentFor(
  target: string,
  messages: ThreadMessage[],
): { parentId: string } | { error: 'not_found' } {
  const m = messages.find((x) => x.id === target)
  if (!m) return { error: 'not_found' }
  return { parentId: m.parentId ?? m.id }
}

/** The reply count is recomputed from rows, never kept in a counter. */
export function replyCount(parentId: string, messages: ThreadMessage[]): number {
  return messages.filter((m) => m.parentId === parentId).length
}

export function threadInOrder(parentId: string, messages: ThreadMessage[]): ThreadMessage[] {
  const parent = messages.find((m) => m.id === parentId)
  const replies = messages
    .filter((m) => m.parentId === parentId)
    .sort((a, b) => a.createdAt - b.createdAt)
  return parent ? [parent, ...replies] : replies
}

/** Unread is the count of messages after the stored read position. */
export function unreadCount(messageTimes: number[], readPosition: number): number {
  if (!Number.isFinite(readPosition)) return messageTimes.length
  return messageTimes.filter((t) => t > readPosition).length
}

export function displayUnread(count: number): string {
  return count > UNREAD_DISPLAY_CAP ? `${UNREAD_DISPLAY_CAP}+` : String(Math.max(0, count))
}

/** Marking read sets the position to the newest message at that moment. */
export function markRead(messageTimes: number[], current: number): number {
  return messageTimes.length === 0 ? current : Math.max(current, ...messageTimes)
}

export type EditError =
  { code: 'window_passed'; windowMs: number } | MessageError | { code: 'deleted' }

/** Edit rules: inside the window, not deleted, and the new text passes the same checks. */
export function validateEdit(
  message: { createdAt: number; deleted?: boolean },
  newText: string,
  now: number,
  filter: (t: string) => { isClean: boolean },
): EditError | null {
  if (message.deleted) return { code: 'deleted' }
  if (now - message.createdAt > EDIT_WINDOW_MS) {
    return { code: 'window_passed', windowMs: EDIT_WINDOW_MS }
  }
  return validateMessage(newText, filter)
}

export function canDeleteOwn(message: { createdAt: number }, now: number): boolean {
  return now - message.createdAt <= EDIT_WINDOW_MS
}
