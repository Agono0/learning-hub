/**
 * Habit stacking and cues (AMB-303).
 *
 * A habit may be stacked after another habit or after an anchor the user opted
 * into. A cycle is rejected and names the two habits involved. A stacked habit
 * shows after its parent is complete and sits in a "later" group until then.
 * Anchors are a fixed list the user turns on: nothing is ever inferred from
 * location, language or religion. Stacking changes ordering only; it never
 * changes which days a habit counts on.
 */

/** The anchors a user may opt into. Nothing outside this list exists. */
export const HABIT_ANCHORS = ['waking', 'first-study-session', 'after-lunch', 'evening'] as const

export type HabitAnchor = (typeof HABIT_ANCHORS)[number]

export type StackAfter =
  { kind: 'habit'; habitId: string } | { kind: 'anchor'; anchor: HabitAnchor }

export interface StackNode {
  habitId: string
  name: string
  stackAfter: StackAfter | null
}

export const STACK_CYCLE_KEY = 'ambient.habit.stack-cycle'
export const STACK_REMOVED_PARENT_KEY = 'ambient.habit.stack-parent-removed'

export type StackResult =
  | { ok: true }
  | { ok: false; reason: 'cycle'; habitNames: [string, string] }
  | { ok: false; reason: 'unknown-parent' }

/** True when adding this stack would close a loop (rule 1). */
export function wouldCycle(
  nodes: readonly StackNode[],
  habitId: string,
  stackAfter: StackAfter,
): { cycle: boolean; names: [string, string] | null } {
  if (stackAfter.kind !== 'habit') return { cycle: false, names: null }
  const byId = new Map(nodes.map((node) => [node.habitId, node]))
  let current: string | null = stackAfter.habitId
  const seen = new Set<string>()
  while (current !== null) {
    if (current === habitId) {
      const self = byId.get(habitId)?.name ?? habitId
      const parent = byId.get(stackAfter.habitId)?.name ?? stackAfter.habitId
      return { cycle: true, names: [self, parent] }
    }
    if (seen.has(current)) break
    seen.add(current)
    const node = byId.get(current)
    current = node && node.stackAfter?.kind === 'habit' ? node.stackAfter.habitId : null
  }
  return { cycle: false, names: null }
}

/** Validates a stack change before it is saved. */
export function validateStack(
  nodes: readonly StackNode[],
  habitId: string,
  stackAfter: StackAfter,
): StackResult {
  if (stackAfter.kind === 'habit' && !nodes.some((node) => node.habitId === stackAfter.habitId)) {
    return { ok: false, reason: 'unknown-parent' }
  }
  const cycle = wouldCycle(nodes, habitId, stackAfter)
  if (cycle.cycle && cycle.names) return { ok: false, reason: 'cycle', habitNames: cycle.names }
  return { ok: true }
}

/** Today's list split into what is ready and what waits for a parent (rule 2). */
export function stackGroups(
  nodes: readonly StackNode[],
  completedIds: readonly string[],
): { ready: string[]; later: string[] } {
  const done = new Set(completedIds)
  const ready: string[] = []
  const later: string[] = []
  for (const node of nodes) {
    const waiting = node.stackAfter?.kind === 'habit' && !done.has(node.stackAfter.habitId)
    if (waiting) later.push(node.habitId)
    else ready.push(node.habitId)
  }
  return { ready, later }
}

/** A habit without a cue shows its schedule instead (rule 4). */
export function cueLine(cue: string | null, scheduleText: string): string {
  const trimmed = cue?.trim()
  return trimmed ? trimmed : scheduleText
}

/** Removing a parent re-parents its children to no stack, with one notice (rule 6). */
export function removeParent(
  nodes: readonly StackNode[],
  parentId: string,
): { nodes: StackNode[]; noticeKey: string | null } {
  const affected = nodes.filter(
    (node) => node.stackAfter?.kind === 'habit' && node.stackAfter.habitId === parentId,
  )
  const next = nodes.map((node) =>
    node.stackAfter?.kind === 'habit' && node.stackAfter.habitId === parentId
      ? { ...node, stackAfter: null }
      : node,
  )
  return { nodes: next, noticeKey: affected.length > 0 ? STACK_REMOVED_PARENT_KEY : null }
}
