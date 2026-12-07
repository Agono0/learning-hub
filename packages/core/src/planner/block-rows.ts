/**
 * Mapping between the stored planned-block rows (`planned_blocks`) and the pure reschedule model (PLN-112).
 *
 * The reschedule functions work on `PlanBlockRow`. The store keeps label, course, exam and source too, and
 * row ids are not stable across a write (a day is replaced in one transaction), so a block's id here is its
 * own geometry, `<startMinute>-<endMinute>`. A day never holds two blocks with the same start (unique index),
 * so the id is unique within the day. Split pieces carry the label, course and source of the block they came from.
 */
import type { PlanBlockRow } from './reschedule'

export interface PlanStoredBlock {
  date: string
  startMinute: number
  endMinute: number
  minutes: number
  courseId: number | null
  examId?: number | null
  label: string
  source?: string
  /**
   * The slot this block was moved out of, `date:startMinute` (#5598). Carried through the reschedule
   * model unchanged: a block the learner moved stays the learner's block wherever a later re-place
   * puts it, so the slot it came from is still the one a template rebuild must not fill again.
   */
  movedFrom?: string | null
  /** How the block went (F13): null or absent reads as planned. */
  status?: string | null
  /** Seconds banked by a session that ended early. */
  partialSeconds?: number | null
  /** Seconds actually focused on the block. */
  actualSeconds?: number | null
}

/** The geometric id of a stored block. */
export function blockGeometryId(b: { startMinute: number; endMinute: number }): string {
  return `${b.startMinute}-${b.endMinute}`
}

/**
 * Stored blocks to the reschedule model. `taskId` is the course (0 when none): it only labels summary lines.
 * No stored block is pinned today (there is no pinned column); a caller that knows better passes `pinnedIds`.
 */
export function storedToRows(
  blocks: readonly PlanStoredBlock[],
  pinnedIds: ReadonlySet<string> = new Set(),
  /** Give one block a fixed id (the one the learner moved), so it cannot collide with a block it now overlaps. */
  idOverride: ReadonlyMap<PlanStoredBlock, string> = new Map(),
): { rows: PlanBlockRow[]; meta: Map<string, PlanStoredBlock> } {
  const meta = new Map<string, PlanStoredBlock>()
  const rows = blocks.map((b) => {
    const id = idOverride.get(b) ?? blockGeometryId(b)
    meta.set(id, b)
    return {
      id,
      taskId: b.courseId ?? 0,
      date: b.date,
      startMinute: b.startMinute,
      endMinute: b.endMinute,
      pinned: pinnedIds.has(id),
    }
  })
  return { rows, meta }
}

/**
 * Reschedule rows back to stored blocks. A piece's metadata comes from the stored block whose id is the piece's
 * base id (`<id>#<n>` split pieces use the part before `#`), looked up in the `meta` map `storedToRows` returned; when the base is gone, the nearest earlier block of
 * the same course supplies it, and a row with no match is dropped from the output and returned in `orphans`.
 */
export function rowsToStored(
  rows: readonly PlanBlockRow[],
  meta: ReadonlyMap<string, PlanStoredBlock>,
): { blocks: PlanStoredBlock[]; orphans: string[] } {
  const originals = [...meta.values()]
  const byId = meta
  const out: PlanStoredBlock[] = []
  const orphans: string[] = []
  for (const r of rows) {
    const baseId = r.id.split('#')[0]!
    const meta =
      byId.get(baseId) ??
      originals
        .filter((o) => (o.courseId ?? 0) === r.taskId)
        .sort((a, b) => b.startMinute - a.startMinute)
        .find((o) => o.startMinute <= r.startMinute) ??
      originals.find((o) => (o.courseId ?? 0) === r.taskId)
    if (!meta) {
      orphans.push(r.id)
      continue
    }
    // State follows the slot, not the label: a block that still starts where its source did on the
    // same day keeps its state; a moved one comes back as planned, the same rule the store applies.
    const sameSlot = meta.date === r.date && meta.startMinute === r.startMinute
    out.push({
      date: r.date,
      startMinute: r.startMinute,
      endMinute: r.endMinute,
      minutes: r.endMinute - r.startMinute,
      courseId: meta.courseId,
      examId: meta.examId ?? null,
      label: meta.label,
      source: meta.source ?? 'study-plan',
      movedFrom: meta.movedFrom ?? null,
      status: sameSlot ? (meta.status ?? null) : null,
      partialSeconds: sameSlot ? (meta.partialSeconds ?? null) : null,
      actualSeconds: sameSlot ? (meta.actualSeconds ?? null) : null,
    })
  }
  out.sort((a, b) => a.startMinute - b.startMinute)
  return { blocks: out, orphans }
}
