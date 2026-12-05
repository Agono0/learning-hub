/**
 * Mentions in comments (spec PGS-315).
 *
 * Typing the mention trigger opens a picker of people, ranked by recent
 * interaction and matched with Arabic letter form folding, so a name typed
 * without its hamza still finds the person. Mentioning someone without access
 * asks first: nothing is shared without a choice. A mention notifies once, and
 * an edit notifies only for a mention that was removed and added again. A group
 * mention notifies each member once and states the member count at the time. A
 * removed person keeps their last known name in a muted style. A comment holds
 * at most 20 mentions. Muting a page keeps only direct mentions, and the mute
 * list lives once in `./discussion.ts`.
 */

/** A comment holds at most this many mentions. */
export const MAX_MENTIONS_PER_COMMENT = 20

/** The character that opens the picker. */
export const MENTION_TRIGGER = '@'

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g

/**
 * Fold a name for matching: compatibility form, no Arabic diacritics, unified
 * alef, alef maqsura as ya, ta marbuta as ha, hamza carriers as their seat, and
 * collapsed spaces. Latin names fold by case only.
 */
export function foldName(name: string): string {
  return name
    .normalize('NFKC')
    .replace(TASHKEEL, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export interface MentionPerson {
  id: string
  displayName: string
  /** Name kept on the mention after the person loses access, shown muted. */
  lastKnownName: string
  hasPageAccess: boolean
  /** Epoch ms of the last interaction with this person, newest first in the picker. */
  lastInteractionAt: number
}

/**
 * The query behind the caret, or null when the picker should stay closed. The
 * trigger only counts at the start of the comment or after a space.
 */
export function mentionQuery(text: string, caret: number): string | null {
  const chars = [...text]
  let index = Math.min(Math.max(0, caret), chars.length)
  let query = ''
  while (index > 0) {
    const char = chars[index - 1] ?? ''
    if (char === MENTION_TRIGGER) {
      const before = chars[index - 2]
      if (index - 2 < 0 || /\s/.test(before ?? '')) return query
      return null
    }
    if (/\s/.test(char)) return null
    query = char + query
    index -= 1
  }
  return null
}

/**
 * Picker order: a name that starts with the query first, then the most recent
 * interaction, with people who already have access ahead of people who do not.
 */
export function rankCandidates(
  people: readonly MentionPerson[],
  query: string,
  limit = 8,
): MentionPerson[] {
  const folded = foldName(query)
  return people
    .map((person) => ({ person, name: foldName(person.displayName) }))
    .filter((entry) => folded === '' || entry.name.includes(folded))
    .sort((a, b) => {
      const aStart = a.name.startsWith(folded) ? 0 : 1
      const bStart = b.name.startsWith(folded) ? 0 : 1
      if (aStart !== bStart) return aStart - bStart
      if (a.person.hasPageAccess !== b.person.hasPageAccess) {
        return a.person.hasPageAccess ? -1 : 1
      }
      return b.person.lastInteractionAt - a.person.lastInteractionAt
    })
    .slice(0, Math.max(0, limit))
    .map((entry) => entry.person)
}

export interface MentionToken {
  userId: string
  /** Display name as written in the comment, kept for a person who later loses access. */
  displayName: string
}

const MENTION_PATTERN = /@\[([^\]]*)\]\(([^)\s]+)\)/g

/** Mentions as stored in a body: `@[Display Name](user-id)`. */
export function parseMentions(body: string): MentionToken[] {
  const out: MentionToken[] = []
  for (const match of body.matchAll(MENTION_PATTERN)) {
    const displayName = match[1] ?? ''
    const userId = match[2] ?? ''
    if (!userId) continue
    out.push({ userId, displayName })
  }
  return out
}

/** Render mentions as display names, with a removed person in the muted style. */
export function renderMentions(
  body: string,
  people: readonly MentionPerson[],
  lastKnownNames: ReadonlyMap<string, string> = new Map(),
): Array<{ text: string; muted: boolean }> {
  return parseMentions(body).map((token) => mentionDisplay(token, people, lastKnownNames))
}

/**
 * The name a mention shows. A person who still has access shows their current
 * display name; a removed person shows their last known name in a muted style.
 */
export function mentionDisplay(
  token: MentionToken,
  people: readonly MentionPerson[],
  lastKnownNames: ReadonlyMap<string, string> = new Map(),
): { text: string; muted: boolean } {
  const person = people.find((entry) => entry.id === token.userId)
  if (!person) {
    return { text: lastKnownNames.get(token.userId) ?? token.displayName, muted: true }
  }
  return { text: person.displayName, muted: false }
}

export type MentionCheck =
  | { ok: true; userIds: string[] }
  | { ok: false; key: 'comments.mentions.limit'; params: { limit: number } }

/** Mentions are deduplicated, and the 21st distinct person is refused. */
export function checkMentions(userIds: readonly string[]): MentionCheck {
  const unique = [...new Set(userIds.filter((id) => id.length > 0))]
  if (unique.length > MAX_MENTIONS_PER_COMMENT) {
    return {
      ok: false,
      key: 'comments.mentions.limit',
      params: { limit: MAX_MENTIONS_PER_COMMENT },
    }
  }
  return { ok: true, userIds: unique }
}

export type AccessWarning =
  | { needsChoice: true; userIds: string[]; key: 'comments.mentions.no-access' }
  | { needsChoice: false; shareUserIds: string[]; continueUserIds: string[] }

/**
 * A mention of someone without access asks first. Nothing is shared without a
 * choice: `share` shares exactly the people named, `continue` posts without
 * sharing, and a null choice keeps the warning open.
 */
export function accessWarning(input: {
  mentionedIds: readonly string[]
  people: readonly MentionPerson[]
  choice: 'share' | 'continue' | null
}): AccessWarning {
  const noAccess = [...new Set(input.mentionedIds)].filter((id) => {
    const person = input.people.find((entry) => entry.id === id)
    return person ? !person.hasPageAccess : true
  })
  if (noAccess.length === 0) {
    return { needsChoice: false, shareUserIds: [], continueUserIds: [] }
  }
  if (input.choice === null) {
    return { needsChoice: true, userIds: noAccess, key: 'comments.mentions.no-access' }
  }
  if (input.choice === 'share') {
    return { needsChoice: false, shareUserIds: noAccess, continueUserIds: [] }
  }
  return { needsChoice: false, shareUserIds: [], continueUserIds: noAccess }
}

export interface MentionNotification {
  userId: string
  at: number
  /** Member count when the mention names a group, null for one person. */
  memberCount: number | null
}

/**
 * A mention notifies once. Comparing the mentions before and after an edit means
 * an edit that keeps a mention sends nothing, while removing and adding it again
 * counts as new. A muted page sends nothing here.
 */
export function mentionNotifications(input: {
  previousMentions: readonly string[]
  currentMentions: readonly string[]
  at: number
  muted: boolean
}): MentionNotification[] {
  if (input.muted) return []
  const before = new Set(input.previousMentions)
  return [...new Set(input.currentMentions)]
    .filter((userId) => !before.has(userId))
    .map((userId) => ({ userId, at: input.at, memberCount: null }))
}

/** A group mention notifies each member once and states the member count at the time. */
export function groupMentionNotifications(input: {
  memberIds: readonly string[]
  at: number
  muted: boolean
}): MentionNotification[] {
  if (input.muted) return []
  const members = [...new Set(input.memberIds)]
  return members.map((userId) => ({ userId, at: input.at, memberCount: members.length }))
}

export interface PendingMention extends MentionNotification {
  commentId: string
  /** Set once the notification went out; a delivered notification is never recalled. */
  notifiedAt: number | null
}

/** Deleting a comment cancels its pending mentions; ones already sent stay. */
export function cancelPendingForComment(
  pending: readonly PendingMention[],
  commentId: string,
): PendingMention[] {
  return pending.filter((mention) => mention.commentId !== commentId || mention.notifiedAt !== null)
}
