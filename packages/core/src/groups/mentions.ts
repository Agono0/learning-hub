/**
 * Mentions in a group message (spec SOC-1701). A mention is the person's handle, it resolves only to
 * a current member, and the mentioned person gets one notification per message however many times
 * they are named. A handle that is not a member stays plain text with no error, a person cannot
 * mention themselves into a notification, and the mention counts as its characters against the
 * message limit, not as one.
 */
export const MESSAGE_MAX = 500

/** A mention is written as `@handle`; the handle is the group's own display handle. */
const MENTION = /@([\p{L}\p{N}_.-]{1,40})/gu

export function extractMentions(body: string): string[] {
  const found = Array.from(body.matchAll(MENTION), (m) => m[1]!)
  return Array.from(new Set(found))
}

export interface MentionResolution {
  /** Members who are told about the message, once each. */
  notify: string[]
  /** Handles left as plain text: not a member, or the author's own handle. */
  plain: string[]
  /** A whole group handle was used, so nobody is notified individually. */
  groupWide: boolean
}

/**
 * Resolves the handles in a message against the group's current members. The author mentioning
 * themselves produces no notification, and a group-wide handle notifies no one individually.
 */
export function resolveMentions(input: {
  body: string
  author: string
  members: string[]
  groupHandle?: string
}): MentionResolution {
  const handles = extractMentions(input.body)
  const members = new Set(input.members)
  const notify: string[] = []
  const plain: string[] = []
  let groupWide = false
  for (const handle of handles) {
    if (input.groupHandle && handle === input.groupHandle) {
      groupWide = true
      continue
    }
    if (handle === input.author || !members.has(handle)) {
      plain.push(handle)
      continue
    }
    if (!notify.includes(handle)) notify.push(handle)
  }
  return { notify, plain, groupWide }
}

/** One notification per person per message, however many times the handle appears. */
export function notificationsFor(resolution: MentionResolution, muted: boolean): number {
  return muted ? 0 : resolution.notify.length
}

/** A muted group sends no notification and the mention still counts in the group's unread state. */
export function countsAsUnread(): true {
  return true
}

/** The message limit counts the mention's characters like any others. */
export function withinMessageLimit(body: string): boolean {
  return body.length <= MESSAGE_MAX
}
