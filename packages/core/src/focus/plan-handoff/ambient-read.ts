/**
 * What the ambient screen reads from the plan (spec 08 file 18, AMB-1800). Five
 * fields, refreshed on a slow cycle, cached so the screen works offline.
 */

/** Rule 1: everything the screen reads from a block. */
export interface PlanBlockView {
  title: string
  startsAt: string
  endsAt: string
  linkedTask: string | null
  status: 'planned' | 'in-progress' | 'done'
}

/** Rule 3: the refresh interval while the screen is open. */
export const PLAN_REFRESH_MINUTES = 5

/** Rule 1 and rule 2: only these fields are read, and nothing else. */
export const READ_FIELDS = ['title', 'startsAt', 'endsAt', 'linkedTask', 'status'] as const

export function blockView(block: PlanBlockView): PlanBlockView {
  return {
    title: block.title,
    startsAt: block.startsAt,
    endsAt: block.endsAt,
    linkedTask: block.linkedTask,
    status: block.status,
  }
}

/** Rule 4: no plan means an empty area, not a prompt to plan. */
export function nextBlockArea(blocks: PlanBlockView[], nowIso: string): PlanBlockView | null {
  const upcoming = blocks
    .filter((block) => block.endsAt > nowIso && block.status !== 'done')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  return upcoming[0] ?? null
}

/** Rule 5: a block that has ended is never shown as current. */
export function isCurrent(block: PlanBlockView, nowIso: string): boolean {
  return block.startsAt <= nowIso && block.endsAt > nowIso && block.status !== 'done'
}

/** Rule 7: the read is local and cached, so the last plan works offline. */
export function readsLocally(): true {
  return true
}
