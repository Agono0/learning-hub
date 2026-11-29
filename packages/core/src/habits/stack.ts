/**
 * Habit stacking and cues (spec 08 file 04, AMB-303). A habit can sit
 * after one other habit or one fixed anchor. Anchors are a fixed list the
 * user opts into; nothing is inferred from location, language or name.
 */

export const HABIT_ANCHORS = ['waking', 'first-study-session', 'prayer-time'] as const
export type HabitAnchor = (typeof HABIT_ANCHORS)[number]

/** Stack target: another habit id, or an anchor key (AMB-303 rule 3). */
export interface StackNode {
  id: string
  name: string
  /** A habit id, an anchor key, or undefined for no stack. */
  stackAfter?: string | null
}

export function isHabitAnchor(key: string): key is HabitAnchor {
  return (HABIT_ANCHORS as readonly string[]).includes(key)
}

/**
 * Finds a cycle in the stack graph. Returns the habits on it in order
 * (so the message can name them) or null (AMB-303 rule 1).
 */
export function findStackCycle(nodes: StackNode[]): StackNode[] | null {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  for (const start of nodes) {
    const seen: StackNode[] = []
    let cur: StackNode | undefined = start
    while (cur && !seen.includes(cur)) {
      seen.push(cur)
      cur = cur.stackAfter ? byId.get(cur.stackAfter) : undefined
    }
    if (cur) return seen.slice(seen.indexOf(cur))
  }
  return null
}

/** Message naming the habits on a cycle, or null. */
export function stackCycleMessage(nodes: StackNode[]): string | null {
  const cycle = findStackCycle(nodes)
  if (!cycle) return null
  const names = cycle.map((n) => n.name)
  return `These habits would stack on each other: ${names.join(' and ')}.`
}

/**
 * Validates setting `habitId` to stack after `target`. Returns an error
 * or null. An unknown anchor key or habit id is rejected.
 */
export function validateStackAfter(
  nodes: StackNode[],
  habitId: string,
  target: string | null,
  enabledAnchors: readonly HabitAnchor[] = [],
): string | null {
  if (target === null) return null
  if (target === habitId) return 'A habit cannot stack after itself.'
  if (isHabitAnchor(target)) {
    // prayer-time only when the user added it (rule 3).
    if (target === 'prayer-time' && !enabledAnchors.includes('prayer-time')) {
      return 'That anchor is not turned on.'
    }
    return null
  }
  if (!nodes.some((n) => n.id === target)) return 'The habit to stack after was not found.'
  const next = nodes.map((n) => (n.id === habitId ? { ...n, stackAfter: target } : n))
  return stackCycleMessage(next)
}

/**
 * Today's list split (AMB-303 rule 2): a stacked habit waits in "later"
 * until its parent habit is complete. Anchors do not gate the list.
 * Order inside each group is the input order.
 */
export function splitToday<T extends StackNode>(
  habits: T[],
  completedIds: ReadonlySet<string>,
): { now: T[]; later: T[] } {
  const ids = new Set(habits.map((h) => h.id))
  const now: T[] = []
  const later: T[] = []
  for (const h of habits) {
    const gated = h.stackAfter && ids.has(h.stackAfter) && !completedIds.has(h.stackAfter)
    ;(gated ? later : now).push(h)
  }
  return { now, later }
}

/**
 * Removing a habit un-stacks its children (AMB-303 rule 6). Returns the
 * updated list and the ids that were re-parented, for a one-time notice.
 */
export function reparentOnDelete<T extends StackNode>(
  habits: T[],
  deletedId: string,
): { habits: T[]; reparented: string[] } {
  const reparented: string[] = []
  const out = habits
    .filter((h) => h.id !== deletedId)
    .map((h) => {
      if (h.stackAfter === deletedId) {
        reparented.push(h.id)
        return { ...h, stackAfter: null }
      }
      return h
    })
  return { habits: out, reparented }
}

/** The cue line: the cue when there is one, otherwise the schedule text (AMB-303 rule 4). */
export function cueLine(cue: string | null | undefined, scheduleText: string): string {
  const c = (cue ?? '').trim()
  return c === '' ? scheduleText : c.slice(0, 120)
}
