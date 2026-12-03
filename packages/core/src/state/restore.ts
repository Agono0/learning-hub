/**
 * Putting settings back to their defaults (BIN-007).
 *
 * Restoring defaults is a destructive action on a page of forty switches, so it says how many will
 * change, asks first, keeps an undo, and can export the current values before it writes.
 *
 * What it does not do: it does not store or export. It plans the restore and describes it.
 */

/** A plan for one restore. */
export interface RestorePlan {
  /** Keys whose value would actually change. */
  changed: string[]
  /** The values to write, which are only the changed ones. */
  writes: Record<string, string>
  /** A copy of the values before the restore, for the undo. */
  snapshot: Record<string, string>
}

/**
 * Plan a restore (rules 1, 3 and 4).
 *
 * A key already at its default is not written, so a second restore changes nothing and says so rather
 * than reporting forty writes that did not happen.
 */
export function planRestore(
  current: Readonly<Record<string, string>>,
  defaults: Readonly<Record<string, string>>,
): RestorePlan {
  const changed: string[] = []
  const writes: Record<string, string> = {}
  for (const [key, value] of Object.entries(defaults)) {
    const before = current[key]
    if (before === undefined) continue
    if (before === value) continue
    changed.push(key)
    writes[key] = value
  }
  return { changed, writes, snapshot: { ...current } }
}

/** What the confirmation says before the restore runs (rule 2). */
export function restoreConfirmation(plan: RestorePlan): {
  key: string
  params: { changed: number }
} {
  return { key: 'a16.state.restoreConfirm', params: { changed: plan.changed.length } }
}

/** What the report says afterwards (rule 1). */
export function restoreSummary(plan: RestorePlan): { key: string; params: { changed: number } } {
  return { key: 'a16.state.restoreDone', params: { changed: plan.changed.length } }
}

/** Undo a restore by writing the snapshot back (rule 3). */
export function undoRestore(plan: RestorePlan): Record<string, string> {
  return { ...plan.snapshot }
}

/** The export the reader can take before the restore (rule 4). */
export function exportBefore(plan: RestorePlan): string {
  return JSON.stringify(plan.snapshot, null, 2)
}
