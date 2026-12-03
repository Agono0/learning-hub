/**
 * Tag management for capture (spec 17.07, CST-003).
 *
 * Rename updates every item and shows the count first. Merge keeps the target tag and says how many
 * items move. Delete takes the tag off items and never deletes an item. A tag on more than a hundred
 * items asks for a typed confirmation, and the counts refresh at most once a minute.
 */

export const TAG_TYPED_CONFIRM_OVER = 100
export const TAG_COUNT_REFRESH_MS = 60_000

/** Rename shows the count before it happens (rule 1). */
export function renamePlan(
  tag: string,
  items: number,
  next: string,
): {
  from: string
  to: string
  items: number
  asksFirst: true
} {
  return { from: tag, to: next.trim(), items, asksFirst: true }
}

/** Merge keeps the target and reports how many items move (rule 2). */
export function mergePlan(
  from: string,
  into: string,
  items: number,
): {
  from: string
  into: string
  moves: number
  keeps: string
} {
  return { from, into, moves: items, keeps: into }
}

/** Delete takes the tag off items and never deletes them (rule 3). */
export function deletePlan(
  tag: string,
  items: number,
): {
  tag: string
  itemsUntagged: number
  itemsDeleted: 0
} {
  return { tag, itemsUntagged: items, itemsDeleted: 0 }
}

/** A big tag asks for a typed confirmation, and only above the threshold (rule 4). */
export function typedConfirmation(
  tag: string,
  items: number,
  typed: string,
): {
  required: boolean
  accepted: boolean
} {
  const required = items > TAG_TYPED_CONFIRM_OVER
  return { required, accepted: !required || typed.trim() === tag }
}

/** Counts refresh at most once a minute (rule 5). */
export function countsFresh(lastAt: number, now: number): { refresh: boolean; waitMs: number } {
  const elapsed = now - lastAt
  if (elapsed >= TAG_COUNT_REFRESH_MS) return { refresh: true, waitMs: 0 }
  return { refresh: false, waitMs: TAG_COUNT_REFRESH_MS - elapsed }
}
