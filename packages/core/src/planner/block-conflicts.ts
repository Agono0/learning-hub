/**
 * Two devices editing the same plan block (19.12, PLN-213): versioned saves, a refusal that returns
 * the current version, a field diff of only what differs, a resolution that always keeps the block,
 * and a seven day auto-resolve to the server version. Pure rules over rows that mirror the
 * `blocks.version` column and the `plan_conflicts` table the spec asks for; neither exists yet.
 */

export type FieldValue = string | number | boolean | null

export interface VersionedBlock {
  id: string
  /** Starts at 1 and goes up by one on every accepted save. */
  version: number
  fields: Readonly<Record<string, FieldValue>>
  updatedAt: number
  /** Label of the device that made this version. */
  deviceLabel: string
}

export interface BlockSave {
  /** The version the client based its edit on (PLN-213 rule 1). */
  baseVersion: number
  fields: Readonly<Record<string, FieldValue>>
  deviceLabel: string
  now: number
}

/** A conflict goes stale after this long unanswered (`proposal` in the spec). */
export const CONFLICT_AUTO_RESOLVE_MS = 7 * 24 * 60 * 60_000

export interface FieldDiff {
  field: string
  server: FieldValue
  mine: FieldValue
}

export interface BlockConflict {
  blockId: string
  /** The version the edit was based on, and the server's version at refusal. */
  mineBaseVersion: number
  serverVersion: number
  serverDeviceLabel: string
  serverUpdatedAt: number
  mineDeviceLabel: string
  mineAttemptedAt: number
  /** Only the fields that differ (PLN-213 rule 3). */
  diffs: FieldDiff[]
  /** The edit the user made, kept on the client so it can be chosen. */
  mineFields: Readonly<Record<string, FieldValue>>
  openedAt: number
}

export type SaveResult =
  | { ok: true; block: VersionedBlock; conflict: false }
  | { ok: false; conflict: true; current: VersionedBlock; conflictRecord: BlockConflict }
  | { ok: false; conflict: false; refusal: 'wrong-block' | 'base-ahead' }

/** The fields on which two field sets differ, in a stable order. */
export function diffFields(
  server: Readonly<Record<string, FieldValue>>,
  mine: Readonly<Record<string, FieldValue>>,
): FieldDiff[] {
  const keys = [...new Set([...Object.keys(server), ...Object.keys(mine)])].sort()
  const out: FieldDiff[] = []
  for (const field of keys) {
    const s = field in server ? server[field]! : null
    const m = field in mine ? mine[field]! : null
    if (s !== m) out.push({ field, server: s, mine: m })
  }
  return out
}

/**
 * Save an edit to a block. A save based on the current version is accepted and makes version + 1.
 * A save based on an older version is refused with the current version and a conflict record, and
 * nothing is written (PLN-213 rule 2). A block edited on one device only never gets here
 * (rule 8). A base ahead of the server is a client bug and is refused without a conflict.
 */
export function saveBlock(current: VersionedBlock, blockId: string, save: BlockSave): SaveResult {
  if (current.id !== blockId) return { ok: false, conflict: false, refusal: 'wrong-block' }
  if (save.baseVersion > current.version)
    return { ok: false, conflict: false, refusal: 'base-ahead' }
  if (save.baseVersion === current.version) {
    return {
      ok: true,
      conflict: false,
      block: {
        id: current.id,
        version: current.version + 1,
        fields: { ...save.fields },
        updatedAt: save.now,
        deviceLabel: save.deviceLabel,
      },
    }
  }
  return {
    ok: false,
    conflict: true,
    current,
    conflictRecord: {
      blockId: current.id,
      mineBaseVersion: save.baseVersion,
      serverVersion: current.version,
      serverDeviceLabel: current.deviceLabel,
      serverUpdatedAt: current.updatedAt,
      mineDeviceLabel: save.deviceLabel,
      mineAttemptedAt: save.now,
      diffs: diffFields(current.fields, save.fields),
      mineFields: { ...save.fields },
      openedAt: save.now,
    },
  }
}

export type BlockConflictChoice =
  | { kind: 'server' }
  | { kind: 'mine' }
  | { kind: 'per-field'; picks: Readonly<Record<string, 'server' | 'mine'>> }

/** What is stored about a resolved conflict: counts only, never content (PLN-213 rule 7). */
export interface ConflictRecord {
  blockId: string
  aVersion: number
  bVersion: number
  resolution: 'server' | 'mine' | 'mixed' | 'auto-server'
  fieldsFromServer: number
  fieldsFromMine: number
  resolvedAt: number
}

export type BlockResolveResult =
  | { ok: true; block: VersionedBlock; record: ConflictRecord; notice: null | 'auto-resolved' }
  | { ok: false; refusal: 'stale-conflict' | 'wrong-block' | 'unknown-field' | 'missing-pick' }

/**
 * Apply the user's choice. The chosen result is a new version, never a deletion (rule 4 and 5). If
 * the server version moved on since the conflict opened, the conflict is stale and the screen
 * must reopen it against the new version. A per-field choice must name every differing field.
 */
export function resolveBlockConflict(
  current: VersionedBlock,
  conflict: BlockConflict,
  choice: BlockConflictChoice,
  deviceLabel: string,
  now: number,
): BlockResolveResult {
  if (current.id !== conflict.blockId) return { ok: false, refusal: 'wrong-block' }
  if (current.version !== conflict.serverVersion) return { ok: false, refusal: 'stale-conflict' }
  const known = new Set(conflict.diffs.map((d) => d.field))
  const fields: Record<string, FieldValue> = { ...current.fields }
  let fromServer = 0
  let fromMine = 0
  let resolution: ConflictRecord['resolution']
  if (choice.kind === 'server') {
    fromServer = conflict.diffs.length
    resolution = 'server'
  } else if (choice.kind === 'mine') {
    for (const d of conflict.diffs) fields[d.field] = d.mine
    fromMine = conflict.diffs.length
    resolution = 'mine'
  } else {
    for (const f of Object.keys(choice.picks))
      if (!known.has(f)) return { ok: false, refusal: 'unknown-field' }
    for (const d of conflict.diffs) {
      const pick = choice.picks[d.field]
      if (!pick) return { ok: false, refusal: 'missing-pick' }
      if (pick === 'mine') {
        fields[d.field] = d.mine
        fromMine += 1
      } else {
        fromServer += 1
      }
    }
    resolution = fromMine === 0 ? 'server' : fromServer === 0 ? 'mine' : 'mixed'
  }
  return {
    ok: true,
    notice: null,
    block: { id: current.id, version: current.version + 1, fields, updatedAt: now, deviceLabel },
    record: {
      blockId: current.id,
      aVersion: conflict.mineBaseVersion,
      bVersion: conflict.serverVersion,
      resolution,
      fieldsFromServer: fromServer,
      fieldsFromMine: fromMine,
      resolvedAt: now,
    },
  }
}

export function conflictIsExpired(conflict: BlockConflict, now: number): boolean {
  return now - conflict.openedAt >= CONFLICT_AUTO_RESOLVE_MS
}

/**
 * An unanswered conflict older than seven days resolves to the server version, with a notice,
 * because an open conflict holds the block back from syncing (PLN-213 rule 6). The block keeps its
 * server version and number: nothing of the server's is changed and nothing is deleted.
 */
export function autoResolveExpired(
  current: VersionedBlock,
  conflict: BlockConflict,
  now: number,
):
  | { resolved: false }
  | { resolved: true; block: VersionedBlock; record: ConflictRecord; notice: 'auto-resolved' } {
  if (!conflictIsExpired(conflict, now) || current.id !== conflict.blockId)
    return { resolved: false }
  return {
    resolved: true,
    notice: 'auto-resolved',
    block: current,
    record: {
      blockId: current.id,
      aVersion: conflict.mineBaseVersion,
      bVersion: conflict.serverVersion,
      resolution: 'auto-server',
      fieldsFromServer: conflict.diffs.length,
      fieldsFromMine: 0,
      resolvedAt: now,
    },
  }
}
