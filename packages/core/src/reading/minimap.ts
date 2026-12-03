/**
 * Annotation minimap (spec 18/30 PRG-007).
 *
 * A vertical strip showing where a document's marks are dense. Ten thousand marks cannot be drawn one per pixel, so
 * positions are binned into fixed slots and each slot reports its count and its dominant kind; the strip is a map of
 * density, not a list of marks. Kinds are told apart by pattern as well as colour, because colour alone fails for a
 * reader who cannot separate the hues. The strip is reachable and usable by keyboard, and sits on the trailing side,
 * so it is on the right in Arabic and on the left in English.
 */

export type MarkKind = 'highlight' | 'note' | 'ink'

export const MARK_KINDS: readonly MarkKind[] = ['highlight', 'note', 'ink']

/** Slots in the strip. A taller strip gets more slots, never more than this. */
export const MAX_SLOTS = 240

export interface Mark {
  /** Position in the document, 0 to 1. */
  at: number
  kind: MarkKind
}

export interface Slot {
  index: number
  count: number
  /** The kind with the most marks in this slot; ties go to the earlier kind in MARK_KINDS. */
  dominant: MarkKind | null
}

export interface Minimap {
  slots: Slot[]
  total: number
  /** The strip's side, which follows the interface direction. */
  side: 'start' | 'end'
  /** Pattern per kind, so colour is never the only difference. */
  patterns: Record<MarkKind, string>
}

export const KIND_PATTERNS: Record<MarkKind, string> = {
  highlight: 'solid',
  note: 'dashed',
  ink: 'dotted',
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

export function buildMinimap(
  marks: readonly Mark[],
  opts: { slots?: number; direction?: 'ltr' | 'rtl'; compact?: boolean } = {},
): Minimap {
  const slots = Math.max(1, Math.min(MAX_SLOTS, Math.floor(opts.slots ?? 120)))
  const counts: Array<Map<MarkKind, number>> = []
  for (let i = 0; i < slots; i += 1) counts.push(new Map<MarkKind, number>())
  for (const mark of marks) {
    const index = Math.min(slots - 1, Math.floor(clamp01(mark.at) * slots))
    const bucket = counts[index] as Map<MarkKind, number>
    bucket.set(mark.kind, (bucket.get(mark.kind) ?? 0) + 1)
  }
  const built: Slot[] = counts.map((bucket, index) => {
    let dominant: MarkKind | null = null
    let best = 0
    let total = 0
    for (const kind of MARK_KINDS) {
      const count = bucket.get(kind) ?? 0
      total += count
      if (count > best) {
        best = count
        dominant = kind
      }
    }
    return { index, count: total, dominant }
  })
  return {
    slots: built,
    total: marks.length,
    side: opts.direction === 'rtl' ? 'end' : 'start',
    patterns: KIND_PATTERNS,
  }
}

/** Tapping a slot jumps to the position it covers. */
export function jumpTargetFor(minimap: Minimap, index: number): number | null {
  if (!Number.isInteger(index) || index < 0 || index >= minimap.slots.length) return null
  return (index + 0.5) / minimap.slots.length
}

/** The keyboard walks the strip one slot at a time, and stops at the ends rather than wrapping. */
export function stepSlot(current: number, key: 'ArrowUp' | 'ArrowDown', total: number): number {
  if (total <= 0) return 0
  if (key === 'ArrowUp') return Math.max(0, current - 1)
  return Math.min(total - 1, current + 1)
}

/** Below the compact breakpoint the strip is not shown; the counts stay available in text. */
export function visibleOn(compact: boolean): boolean {
  return !compact
}
