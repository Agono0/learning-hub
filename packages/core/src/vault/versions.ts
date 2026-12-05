/**
 * Version history with held-state pins (spec 11.33, PRM-372).
 *
 * A hold does not freeze edits. The version that existed when the hold was placed is pinned, so
 * the held state can be recovered. The rules this module holds:
 *
 * - A pinned version is never pruned, whatever the retention window (ENC-273).
 * - The pin is marked `held_state` and names the matter reference, so the history list can show it.
 * - Releasing the hold unpins that version, and it then ages out under the normal rules.
 */

export interface VersionRow {
  readonly id: string
  readonly recordId: string
  readonly createdAt: number
  readonly pinnedReason: 'held_state' | null
  readonly matterRef: string | null
}

/** Pins the newest version of a record as `held_state` for one matter. */
export function pinHeldState(versions: readonly VersionRow[], recordId: string, matterRef: string): VersionRow[] {
  let newest: VersionRow | null = null
  for (const row of versions) {
    if (row.recordId !== recordId) continue
    if (newest === null || row.createdAt > newest.createdAt) newest = row
  }
  if (newest === null) return [...versions]
  const target = newest.id
  return versions.map((row) =>
    row.id === target ? { ...row, pinnedReason: 'held_state', matterRef } : row,
  )
}

/** Unpins every held-state version for a matter (release, PRM-372 rule 4). */
export function unpinMatter(versions: readonly VersionRow[], matterRef: string): VersionRow[] {
  return versions.map((row) =>
    row.pinnedReason === 'held_state' && row.matterRef === matterRef
      ? { ...row, pinnedReason: null, matterRef: null }
      : row,
  )
}

/**
 * Keeps the newest `keepPerRecord` versions of each record, plus every pinned version. Pinned
 * versions are kept even when they are older than the window (PRM-372 rule 2).
 */
export function pruneVersions(versions: readonly VersionRow[], keepPerRecord: number): VersionRow[] {
  const byRecord = new Map<string, VersionRow[]>()
  for (const row of versions) {
    const list = byRecord.get(row.recordId) ?? []
    list.push(row)
    byRecord.set(row.recordId, list)
  }
  const keep = new Set<string>()
  for (const list of byRecord.values()) {
    const newestFirst = [...list].sort((a, b) => b.createdAt - a.createdAt)
    newestFirst.slice(0, keepPerRecord).forEach((row) => keep.add(row.id))
    list.forEach((row) => {
      if (row.pinnedReason === 'held_state') keep.add(row.id)
    })
  }
  return versions.filter((row) => keep.has(row.id))
}

/** The marker the history list shows for a pinned version (PRM-372 rule 3). */
export function historyMarker(row: VersionRow): { label: 'held_state'; matterRef: string } | null {
  if (row.pinnedReason !== 'held_state' || row.matterRef === null) return null
  return { label: 'held_state', matterRef: row.matterRef }
}
