/**
 * WFD-006: removing a watch and cleaning up after it. One question with two choices, counts stated
 * before anything happens, edited documents kept and named, file records deleted with the watch, and
 * items from other sources never touched (spec 17.12).
 */
export interface RemovalCounts {
  items: number
  edited: number
}

/** Rule 5: the counts the dialog must show, with edited items named separately. */
export function watchRemovalCounts(items: readonly { edited: boolean }[]): RemovalCounts {
  return {
    items: items.length,
    edited: items.filter((item) => item.edited).length,
  }
}

export type RemovalChoice = 'keep' | 'remove'

/** Rules 1, 2, 4 and 7: the plan for either choice, and what removal leaves alone. */
export function watchRemovalPlan(
  choice: RemovalChoice,
  items: readonly { id: string; edited: boolean; source: 'watch' | 'email' | 'manual' }[],
): {
  deleteItems: string[]
  keepItems: string[]
  deleteRecords: true
  clearHandle: true
  stopScan: true
  untouched: string[]
} {
  const fromWatch = items.filter((item) => item.source === 'watch')
  const untouched = items.filter((item) => item.source !== 'watch').map((item) => item.id)
  const deleteItems =
    choice === 'remove' ? fromWatch.filter((item) => !item.edited).map((item) => item.id) : []
  return {
    deleteItems,
    keepItems: items.map((item) => item.id).filter((id) => !deleteItems.includes(id)),
    deleteRecords: true,
    clearHandle: true,
    stopScan: true,
    untouched,
  }
}

/** Rule 3: records go with the watch, so a re-added folder imports the files again as new. */
export function afterRemoval(
  records: readonly { watchId: string }[],
  watchId: string,
): {
  remaining: number
  reimportAsNew: true
} {
  return {
    remaining: records.filter((record) => record.watchId !== watchId).length,
    reimportAsNew: true,
  }
}
