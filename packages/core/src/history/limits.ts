/**
 * Storage limits for document history (VRS-007). Pure: the caller passes the
 * lines and the cap, and gets back what to keep, what to remove and the counts a
 * notice needs. Nothing here deletes anything; the caller removes the `removed`
 * lines after it has offered an export (rule 4).
 */

/** Default history cap per document, in bytes (5 MB, proposal in the spec). */
export const HISTORY_CAP_BYTES = 5 * 1024 * 1024
/** Smallest and largest cap a person can choose (proposal bounds). */
export const MIN_HISTORY_CAP_BYTES = 1024 * 1024
export const MAX_HISTORY_CAP_BYTES = 100 * 1024 * 1024

/** One history line as the limits see it. `at` orders lines; `bytes` is its stored size. */
export interface HistoryLine {
  id: string
  at: number
  bytes: number
  /** A pinned line is never removed by the cap (rule 3). */
  pinned?: boolean
}

export interface HistoryCapPlan<T extends HistoryLine> {
  /** Lines that stay, oldest first. */
  kept: T[]
  /** Lines the cap removes, oldest first. Export these before deleting (rule 4). */
  removed: T[]
  totalBytes: number
  keptBytes: number
  /** True when the kept lines fit under the cap. False only when pinned lines alone exceed it. */
  withinCap: boolean
}

/**
 * Plan which lines go when the history is over its cap. Oldest unpinned lines
 * go first until the total fits (rule 1 and the acceptance box "oldest removed
 * first"). Pinned lines stay even over the cap; `withinCap` then reports it.
 * Ties on `at` break on `id`, so two reads give the same answer.
 */
export function planHistoryCap<T extends HistoryLine>(
  lines: readonly T[],
  capBytes: number = HISTORY_CAP_BYTES,
): HistoryCapPlan<T> {
  const cap = normaliseCap(capBytes)
  const ordered = [...lines].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const totalBytes = ordered.reduce((sum, line) => sum + safeBytes(line.bytes), 0)

  const removedIds = new Set<string>()
  let remaining = totalBytes
  for (const line of ordered) {
    if (remaining <= cap) break
    if (line.pinned) continue
    removedIds.add(line.id)
    remaining -= safeBytes(line.bytes)
  }

  const kept = ordered.filter((line) => !removedIds.has(line.id))
  const removed = ordered.filter((line) => removedIds.has(line.id))
  const keptBytes = kept.reduce((sum, line) => sum + safeBytes(line.bytes), 0)
  return { kept, removed, totalBytes, keptBytes, withinCap: keptBytes <= cap }
}

/** The notice text's numbers: how many lines went and how many bytes they freed (rule 2 and VRS-008 box 5). */
export function historyCapNotice<T extends HistoryLine>(
  plan: HistoryCapPlan<T>,
): {
  removedCount: number
  freedBytes: number
} | null {
  if (plan.removed.length === 0) return null
  return {
    removedCount: plan.removed.length,
    freedBytes: plan.removed.reduce((sum, line) => sum + safeBytes(line.bytes), 0),
  }
}

export interface HistoryStats {
  lineCount: number
  pinnedCount: number
  totalBytes: number
  capBytes: number
  /** Share of the cap in use, 0 to 100, rounded down. */
  percentUsed: number
}

/** Numbers for the stats screen (rule 5). */
export function historyStats<T extends HistoryLine>(
  lines: readonly T[],
  capBytes: number = HISTORY_CAP_BYTES,
): HistoryStats {
  const cap = normaliseCap(capBytes)
  const totalBytes = lines.reduce((sum, line) => sum + safeBytes(line.bytes), 0)
  return {
    lineCount: lines.length,
    pinnedCount: lines.filter((line) => line.pinned === true).length,
    totalBytes,
    capBytes: cap,
    percentUsed: Math.min(100, Math.floor((totalBytes / cap) * 100)),
  }
}

export type HistoryCapSetting =
  | { ok: true; capBytes: number }
  | { ok: false; reason: 'not_a_number' | 'below_minimum' | 'above_maximum' }

/** Check a cap the person typed or chose (rule 1). Refuses rather than clamps, so the screen can say why. */
export function resolveHistoryCapSetting(input: unknown): HistoryCapSetting {
  if (typeof input !== 'number' || !Number.isFinite(input))
    return { ok: false, reason: 'not_a_number' }
  const bytes = Math.floor(input)
  if (bytes < MIN_HISTORY_CAP_BYTES) return { ok: false, reason: 'below_minimum' }
  if (bytes > MAX_HISTORY_CAP_BYTES) return { ok: false, reason: 'above_maximum' }
  return { ok: true, capBytes: bytes }
}

function normaliseCap(capBytes: number): number {
  if (!Number.isFinite(capBytes) || capBytes <= 0) return HISTORY_CAP_BYTES
  return Math.floor(capBytes)
}

function safeBytes(bytes: number): number {
  return Number.isFinite(bytes) && bytes > 0 ? bytes : 0
}
