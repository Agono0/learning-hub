/**
 * Block-scoped restore (spec 12 HIS-026 rule 3). Pure: no storage, no clock.
 *
 * The selection is a set of block ids from the chosen version. The restore replaces each selected
 * block and every descendant it had in that version, and touches nothing else. A current block
 * that sat under a selected block but is not in the version is soft-deleted, so the result of a
 * restore never silently loses text: the block stays in the stored body with `deletedAt` set.
 */
import {
  HistoryError,
  documentOrder,
  stableBlock,
  stableStringify,
  type StoredBlock,
} from './snapshots'

export interface BlockRestoreResult {
  blocks: StoredBlock[]
  added: string[]
  replaced: string[]
  removed: string[]
  /** Selected ids that are in the version. A selected id that is not there is an error, not a skip. */
  selected: string[]
}

const isLive = (b: StoredBlock) => (b.deletedAt ?? null) === null

function descendants(blocks: readonly StoredBlock[], roots: Iterable<string>): Set<string> {
  const children = new Map<string, string[]>()
  for (const b of blocks) {
    const parent = typeof b.parentId === 'string' ? b.parentId : null
    if (parent !== null) children.set(parent, [...(children.get(parent) ?? []), b.id])
  }
  const out = new Set<string>()
  const stack = [...roots]
  while (stack.length > 0) {
    const id = stack.pop()!
    if (out.has(id)) continue
    out.add(id)
    for (const child of children.get(id) ?? []) stack.push(child)
  }
  return out
}

export function restoreSelectedBlocks(
  current: readonly StoredBlock[],
  version: readonly StoredBlock[],
  blockIds: readonly string[],
  now: number,
): BlockRestoreResult {
  const wanted = [...new Set(blockIds)]
  if (wanted.length === 0)
    throw new HistoryError('invalid_version', 'Select at least one block to restore')
  const inVersion = new Map(version.filter(isLive).map((b) => [b.id, b]))
  const missing = wanted.filter((id) => !inVersion.has(id))
  if (missing.length > 0)
    throw new HistoryError('not_found', `Block ${missing[0]} is not in that version`)
  // What the version had under the selection, and what the page has under it today.
  const fromVersion = descendants([...inVersion.values()], wanted)
  const today = descendants(current.filter(isLive), wanted)
  const next = new Map(current.map((b) => [b.id, b]))
  const added: string[] = []
  const replaced: string[] = []
  const removed: string[] = []
  const liveNow = new Set(current.filter(isLive).map((b) => b.id))
  for (const id of fromVersion) {
    const old = inVersion.get(id)!
    const here = next.get(id)
    // A parent that no longer exists today sends the block to the root rather than orphaning it.
    const parent = typeof old.parentId === 'string' ? old.parentId : null
    const parentId =
      parent !== null && (liveNow.has(parent) || fromVersion.has(parent)) ? parent : null
    const restored: StoredBlock = { ...old, parentId, deletedAt: null }
    if (!here || !isLive(here)) added.push(id)
    else if (stableStringify(stableBlock(here)) !== stableStringify(stableBlock(restored)))
      replaced.push(id)
    next.set(id, restored)
  }
  for (const id of today) {
    if (fromVersion.has(id)) continue
    const here = next.get(id)
    if (!here) continue
    removed.push(id)
    next.set(id, { ...here, deletedAt: now })
  }
  return { blocks: documentOrder(next.values()), added, replaced, removed, selected: wanted }
}
