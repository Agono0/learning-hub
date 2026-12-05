/**
 * Comment reactions (spec 09 COL-027): a small fixed set — like, love and
 * question — plus a workspace set of at most ten, one reaction per person per
 * comment per emoji, toggled on and off. Counts aggregate per emoji and the
 * first three reactors' names show on hover. A reaction never notifies the
 * author, except the question emoji, which sends one in-app notice. Reactions
 * are a set per emoji per person, so a three-device merge cannot duplicate one,
 * and they never reach the digest or email.
 */

/** The fixed set, in display order. */
export const REACTION_EMOJIS = ['👍', '❤️', '❓'] as const
export type FixedReactionEmoji = (typeof REACTION_EMOJIS)[number]

/** The question emoji, the only one that notifies the author. */
export const QUESTION_EMOJI: FixedReactionEmoji = '❓'

/** A workspace may add at most this many of its own. */
export const MAX_CUSTOM_EMOJIS = 10

/** Names shown on hover before the rest are counted. */
export const HOVER_REACTOR_NAMES = 3

export interface ReactionRow {
  commentId: string
  userId: string
  emoji: string
  createdAt: number
}

export type ReactionToggle =
  | { ok: true; action: 'added' | 'removed'; notifyAuthor: boolean }
  | { ok: false; key: 'comments.reaction.emoji' | 'comments.reaction.forbidden' }

/** The allowed set: the fixed three plus the workspace's own, capped at ten. */
export function allowedEmojis(custom: readonly string[] = []): string[] {
  return [...REACTION_EMOJIS, ...custom.slice(0, MAX_CUSTOM_EMOJIS)]
}

/**
 * Toggle one person's reaction. Adding twice removes, and the question emoji
 * alone asks for the author notice (and only when it was added).
 */
export function toggleReaction(input: {
  existing: readonly ReactionRow[]
  commentId: string
  userId: string
  emoji: string
  custom?: readonly string[]
  canReact: boolean
}): ReactionToggle {
  if (!input.canReact) return { ok: false, key: 'comments.reaction.forbidden' }
  if (!allowedEmojis(input.custom).includes(input.emoji)) {
    return { ok: false, key: 'comments.reaction.emoji' }
  }
  const present = input.existing.some(
    (row) =>
      row.commentId === input.commentId && row.userId === input.userId && row.emoji === input.emoji,
  )
  if (present) return { ok: true, action: 'removed', notifyAuthor: false }
  return {
    ok: true,
    action: 'added',
    notifyAuthor: input.emoji === QUESTION_EMOJI,
  }
}

export interface ReactionCount {
  emoji: string
  count: number
  /** First three reactors' names, for the hover text. */
  names: string[]
  /** True when more reactors exist than the hover shows. */
  more: boolean
  /** The viewer reacted with this emoji. */
  mine: boolean
}

/** Counts per emoji in display order, with the first three names each. */
export function aggregateReactions(input: {
  rows: readonly ReactionRow[]
  commentId: string
  viewerId: string
  custom?: readonly string[]
  nameOf?: (userId: string) => string
}): ReactionCount[] {
  const rows = input.rows.filter((row) => row.commentId === input.commentId)
  const order = allowedEmojis(input.custom)
  const byEmoji = new Map<string, ReactionRow[]>()
  for (const row of rows) {
    const list = byEmoji.get(row.emoji) ?? []
    list.push(row)
    byEmoji.set(row.emoji, list)
  }
  const known = [...byEmoji.keys()].filter((emoji) => !order.includes(emoji)).sort()
  return [...order.filter((emoji) => byEmoji.has(emoji)), ...known].map((emoji) => {
    const reactors = (byEmoji.get(emoji) ?? []).sort((a, b) => a.createdAt - b.createdAt)
    return {
      emoji,
      count: reactors.length,
      names: reactors
        .slice(0, HOVER_REACTOR_NAMES)
        .map((row) => input.nameOf?.(row.userId) ?? row.userId),
      more: reactors.length > HOVER_REACTOR_NAMES,
      mine: reactors.some((row) => row.userId === input.viewerId),
    }
  })
}

/** A merge is a set union per (comment, person, emoji), so no duplicate survives. */
export function mergeReactions(
  a: readonly ReactionRow[],
  b: readonly ReactionRow[],
): ReactionRow[] {
  const seen = new Set<string>()
  const out: ReactionRow[] = []
  for (const row of [...a, ...b]) {
    const key = `${row.commentId}\u0000${row.userId}\u0000${row.emoji}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(row)
  }
  return out
}
