/**
 * Hidden and pinned widget states (DSG-904).
 *
 * Hiding keeps the placement, its settings and its position, and the designer shows a ghost. Hidden
 * state lives either in the shared layout document or per device; the device wins when both exist,
 * and per device state is never written to the shared document. A pinned widget is placed first at
 * every breakpoint. Hiding every widget shows the empty state, never a blank page.
 */

export interface VisibilityState {
  /** Ids hidden in the shared layout document. */
  layoutHidden: readonly string[]
  /** Per device overrides: true hides on this device, false shows even if the layout hides it. */
  deviceHidden: Readonly<Record<string, boolean>>
}

/** Per device wins when both exist (rule 2). */
export function resolveHidden(state: VisibilityState): Set<string> {
  const hidden = new Set(state.layoutHidden)
  for (const [id, value] of Object.entries(state.deviceHidden)) {
    if (value) hidden.add(id)
    else hidden.delete(id)
  }
  return hidden
}

export interface Ghost {
  id: string
  ghost: true
  /** Position and settings survive a hide (rule 1, rule 5). */
  keepsPosition: true
  keepsSettings: true
}

/** In the designer a hidden widget is a ghost, not a missing widget (rule 1). */
export function ghostFor(id: string, hidden: ReadonlySet<string>): Ghost | null {
  return hidden.has(id) ? { id, ghost: true, keepsPosition: true, keepsSettings: true } : null
}

/** A pinned widget is placed first at every breakpoint (rule 3). */
export function pinnedFirst(order: readonly string[], pinned: readonly string[]): string[] {
  const pinnedSet = new Set(pinned)
  return [...pinned.filter((id) => order.includes(id)), ...order.filter((id) => !pinnedSet.has(id))]
}

/** The same widget cannot hold two pinned positions; the first is kept and the rest are reported. */
export function duplicatePinned(pinned: readonly string[]): string[] {
  const seen = new Set<string>()
  const duplicates = new Set<string>()
  for (const id of pinned) {
    if (seen.has(id)) duplicates.add(id)
    seen.add(id)
  }
  return [...duplicates]
}

/** Hiding every widget on a surface shows the empty state (rule 4). */
export function allHidden(placements: readonly string[], hidden: ReadonlySet<string>): boolean {
  return placements.length > 0 && placements.every((id) => hidden.has(id))
}

export interface Position {
  x: number
  y: number
}

export interface RestorePlan {
  id: string
  position: Position
  /** `stored` when the old spot was free, `first-free` when it was taken (rule 7). */
  placement: 'stored' | 'first-free'
}

function occupied(positions: ReadonlyMap<string, Position>, target: Position): boolean {
  return [...positions.values()].some((p) => p.x === target.x && p.y === target.y)
}

/** First free grid position, scanning rows top to bottom. */
export function firstFreePosition(
  positions: ReadonlyMap<string, Position>,
  columns = 12,
): Position {
  for (let y = 0; y < 500; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      if (!occupied(positions, { x, y })) return { x, y }
    }
  }
  return { x: 0, y: 0 }
}

/** Restoring a hidden widget returns it to its stored spot when free, else the first free slot. */
export function restorePosition(input: {
  id: string
  stored: Position
  positions: ReadonlyMap<string, Position>
}): RestorePlan {
  if (!occupied(input.positions, input.stored)) {
    return { id: input.id, position: input.stored, placement: 'stored' }
  }
  return { id: input.id, position: firstFreePosition(input.positions), placement: 'first-free' }
}

/** Per device hidden state never enters the shared document (rule 6). */
export function sharedDocumentHidden(state: VisibilityState): string[] {
  return [...state.layoutHidden]
}
