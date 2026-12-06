'use client'

/**
 * Arrangement maths for one system, kept pure so the seeding rule is testable without a browser.
 *
 * The rule main set: seeding a new system from what the person already has must not produce
 * nonsense. Filter to what the system shows, keep their relative order, pin what the system pins,
 * and if nothing survives fall back to the system's own default rather than an empty page.
 */
import type { Arrangement, BlockId, DashboardSystem } from './types'

export function defaultArrangement(system: DashboardSystem): Arrangement {
  return { order: [...system.items], hidden: [] }
}

/** First open of a system: the person's current order, filtered, pinned, completed. */
export function seedArrangement(
  system: DashboardSystem,
  savedOrder: readonly string[],
): Arrangement {
  const allowed = new Set(system.items)
  const seen = new Set<string>()
  const kept: BlockId[] = []
  for (const id of savedOrder) {
    if (!allowed.has(id) || seen.has(id)) continue
    seen.add(id)
    kept.push(id)
  }
  for (const id of system.items) {
    if (seen.has(id)) continue
    seen.add(id)
    kept.push(id)
  }
  const pinned = system.pinned.filter((id) => kept.includes(id))
  const rest = kept.filter((id) => !pinned.includes(id))
  const order = [...pinned, ...rest]
  return { order: order.length > 0 ? order : [...system.items], hidden: [] }
}

/** Drop ids this system no longer has, add ones it gained, and keep pinned blocks first. */
export function sanitize(system: DashboardSystem, arrangement: Arrangement): Arrangement {
  const allowed = new Set(system.items)
  const seen = new Set<string>()
  const order: BlockId[] = []
  for (const id of [...system.pinned, ...arrangement.order]) {
    if (!allowed.has(id) || seen.has(id)) continue
    seen.add(id)
    order.push(id)
  }
  for (const id of system.items) {
    if (seen.has(id)) continue
    seen.add(id)
    order.push(id)
  }
  const hidden = arrangement.hidden.filter((id) => allowed.has(id) && !system.pinned.includes(id))
  return { order, hidden }
}

export function moveBlock(
  system: DashboardSystem,
  arrangement: Arrangement,
  id: BlockId,
  dir: -1 | 1,
): Arrangement {
  if (system.pinned.includes(id)) return arrangement
  const order = [...arrangement.order]
  const from = order.indexOf(id)
  if (from < 0) return arrangement
  let to = from + dir
  while (to >= 0 && to < order.length && system.pinned.includes(order[to]!)) to += dir
  if (to < 0 || to >= order.length) return arrangement
  ;[order[from], order[to]] = [order[to]!, order[from]!]
  return { ...arrangement, order }
}

export function toggleHidden(
  system: DashboardSystem,
  arrangement: Arrangement,
  id: BlockId,
): Arrangement {
  if (system.pinned.includes(id)) return arrangement
  const hidden = arrangement.hidden.includes(id)
    ? arrangement.hidden.filter((x) => x !== id)
    : [...arrangement.hidden, id]
  return { ...arrangement, hidden }
}

/** Blocks to draw, in order, with the hidden ones kept aside for the editor. */
export function blocksFor(
  system: DashboardSystem,
  arrangement: Arrangement,
): { visible: BlockId[]; hidden: BlockId[] } {
  const clean = sanitize(system, arrangement)
  return {
    visible: clean.order.filter((id) => !clean.hidden.includes(id)),
    hidden: clean.hidden,
  }
}
