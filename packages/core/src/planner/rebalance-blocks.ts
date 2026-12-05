/**
 * PLN-182 on stored blocks: the rebalance rules (`previewRebalance`) work on items; the planner stores blocks.
 * This module turns the blocks from today onward into items, and places each accepted move on its target day
 * at the earliest free time that fits the block's whole length, inside the study window.
 *
 * A block has no done flag, so only blocks on or after `today` are items: nothing in the past is rebalanced,
 * and a block that already happened is never moved. A move that finds no room on its target day is not applied
 * and is counted, so the learner is told, and the block stays where it was.
 *
 * It also maps stored history rows to the pure `PlanHistory` and back (PLN-186).
 */
import { freeGapsBetween } from './reschedule'
import type { PlanStoredBlock } from './block-rows'
import type { ItemMove, RebalanceItem } from './rebalance'
import type { HistoryCounts, PlanHistoryEntry, HistoryKind, PlanHistory } from './history'

/** The item id of a block: its day and start, unique because a day never holds two blocks with one start. */
export const blockItemId = (b: { date: string; startMinute: number }): string =>
  `${b.date}@${b.startMinute}`

/** Blocks on or after `today` as rebalance items. */
export function blocksToItems(blocks: readonly PlanStoredBlock[], today: string): RebalanceItem[] {
  return blocks
    .filter((b) => b.date >= today)
    .map((b) => ({ id: blockItemId(b), day: b.date, done: false, dropped: false }))
}

export interface PlacedMoves {
  blocks: PlanStoredBlock[]
  /** Moves that were applied. */
  applied: ItemMove[]
  /** Moves with no room on the target day: not applied, the block stayed. */
  noRoom: ItemMove[]
}

/**
 * Apply `moves` to `blocks`. Moves are tried in the order given; each takes the earliest gap on its target day, in
 * `[window.startMinute, window.endMinute)`, that holds the block's full length. The result is sorted by day and start.
 */
export function placeMoves(
  blocks: readonly PlanStoredBlock[],
  moves: readonly ItemMove[],
  window: { startMinute: number; endMinute: number },
): PlacedMoves {
  const out = blocks.map((b) => ({ ...b }))
  const applied: ItemMove[] = []
  const noRoom: ItemMove[] = []
  for (const m of moves) {
    const block = out.find((b) => blockItemId(b) === m.id)
    if (!block || block.date !== m.from) {
      noRoom.push(m)
      continue
    }
    const length = block.endMinute - block.startMinute
    const occupied = out.filter((b) => b !== block && b.date === m.to)
    const gap = freeGapsBetween(window.startMinute, window.endMinute, occupied).find(
      (g) => g.endMinute - g.startMinute >= length,
    )
    if (!gap) {
      noRoom.push(m)
      continue
    }
    block.date = m.to
    block.startMinute = gap.startMinute
    block.endMinute = gap.startMinute + length
    applied.push(m)
  }
  out.sort((a, b) => (a.date === b.date ? a.startMinute - b.startMinute : a.date < b.date ? -1 : 1))
  return { blocks: out, applied, noRoom }
}

export interface HistoryRowLike {
  seq: number
  day: string
  kind: string
  summary: string
  counts: string
  linkDay: string
}

const KINDS: readonly HistoryKind[] = [
  'plan-created',
  'rebalance-accepted',
  'catch-up-started',
  'catch-up-ended',
  'deadline-changed',
  'item-deferred',
  'item-dropped',
  'ceiling-changed',
]

/** Stored rows (oldest first) to a `PlanHistory`. A row of an unknown kind or with unreadable counts is skipped. */
export function historyFromRows(rows: readonly HistoryRowLike[]): PlanHistory {
  const entries: PlanHistoryEntry[] = []
  for (const r of rows) {
    if (!KINDS.includes(r.kind as HistoryKind)) continue
    let counts: HistoryCounts
    try {
      const v = JSON.parse(r.counts)
      counts = v && typeof v === 'object' ? (v as HistoryCounts) : {}
    } catch {
      continue
    }
    entries.push({
      seq: r.seq,
      day: r.day,
      kind: r.kind as HistoryKind,
      summary: r.summary,
      counts,
      linkDay: r.linkDay,
    })
  }
  const maxSeq = rows.reduce((n, r) => Math.max(n, r.seq), 0)
  return { entries, nextSeq: maxSeq + 1 }
}

/** The row to store for an entry. */
export function entryToRow(e: PlanHistoryEntry): HistoryRowLike {
  return {
    seq: e.seq,
    day: e.day,
    kind: e.kind,
    summary: e.summary,
    counts: JSON.stringify(e.counts),
    linkDay: e.linkDay,
  }
}
