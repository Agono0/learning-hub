/**
 * The versions a private vault item keeps (spec 27.39 ENC-380 to ENC-389, spec 27.110 ENC-1076 to
 * ENC-1083; table `vault_item_versions`, migration 732).
 *
 * ## What this file holds, and what it cannot hold
 *
 * One row per saved version: the whole body sealed under a content key of its own, that content key
 * wrapped by the item key, and the metadata a version list is allowed to show (ENC-384 rule 1). Every
 * column is a count, a time, a name from the version's signature or ciphertext. There is no field
 * value, no preview and no plaintext length here, and this file never opens a row: it cannot, because
 * the key that unwraps a version never reaches the server.
 *
 * ## Why a server copy is not a hole in the vault
 *
 * The device seals before it uploads (`sealVersion` in `@learning-hub/core/private-vault/versions`),
 * so what lands here is ciphertext plus a wrapped 32-byte content key. A restore on a new device
 * fetches the body on demand (ENC-388) and opens it with the item key it already had; a device
 * without that key gets a row it cannot open and says so. The vault's own comment on the device-local
 * store says the history is as local as the item; this table is what makes it survive the device,
 * and the sentence it keeps true is that no key leaves.
 *
 * ## The rules are the core module's, not this file's
 *
 * The count, the pin limit, the dedupe and the prune are decided by
 * `@learning-hub/core/private-vault/versions` (`appendVersion`, `pinVersion`, `normalizeVersionLimit`),
 * which is the same policy the panel switches on. This file applies those decisions to rows so a
 * second surface cannot invent a different answer: the route, the headless server and the panel all
 * end up with the same refusal, the same key and the same number.
 */
import { and, desc, eq, inArray } from 'drizzle-orm'
import {
  PINNED_VERSIONS_LIMIT,
  normalizeVersionLimit,
  pinVersion,
  type PinRefusal,
  type VersionLimitRefusal,
  type VersionRecord,
} from '@learning-hub/core/private-vault/versions'
import { getDb, type LearningHubDB } from '../client'
import { readActorPreference, writeActorPreferences } from './actor-preferences'
import { vaultItemVersions } from '../schema'
import { withTransaction } from '../transaction'

export type VaultVersionRow = typeof vaultItemVersions.$inferSelect

type Opts = { db?: LearningHubDB }

/** The item a version belongs to. A vault is one vault id per device, and a workspace owns both. */
export interface VaultItemRef {
  workspaceId: string
  vaultId: string
  itemId: string
}

/**
 * One version as a device hands it over: the sealed body plus the metadata the list may show.
 *
 * `fingerprint` is the keyed hash of the plaintext the device computed before sealing (ENC-380
 * rule 4), so identical content is stored once. It is keyed per vault, so it is not a hash of
 * anything this server could reverse or compare across vaults.
 */
export interface SealedVersionInput {
  version: number
  savedAt: number
  /**
   * Who saved it, as the device named them. Absent and null mean the same thing here: nothing on the
   * device could name the person. Both request schemas treat it as optional, so the store does too.
   */
  author?: string | null
  authorUnverified?: boolean
  pinned?: boolean
  restoredFrom?: number | null
  fingerprint: string
  bytes: number
  iv: string
  ciphertext: string
  wrappedKeyIv: string
  wrappedKey: string
}

/** The row as the version policy sees it: metadata and the stored size, never a body. */
export function toVersionRecord(row: VaultVersionRow): VersionRecord {
  return {
    itemId: row.itemId,
    version: row.version,
    savedAt: row.savedAt,
    author: row.authorName ?? null,
    authorUnverified: row.authorUnverified === 1,
    pinned: row.pinned === 1,
    restoredFrom: row.restoredFrom ?? null,
    fingerprint: row.fingerprint,
    bytes: row.bytes,
  }
}

/** Every version of one item, newest first. Metadata only: the body stays in its column. */
export function listItemVersions(ref: VaultItemRef, opts: Opts = {}): VaultVersionRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(vaultItemVersions)
    .where(
      and(
        eq(vaultItemVersions.workspaceId, ref.workspaceId),
        eq(vaultItemVersions.vaultId, ref.vaultId),
        eq(vaultItemVersions.itemId, ref.itemId),
      ),
    )
    .orderBy(desc(vaultItemVersions.version))
    .all()
}

/** How many versions one item holds. */
export function countItemVersions(ref: VaultItemRef, opts: Opts = {}): number {
  return listItemVersions(ref, opts).length
}

/**
 * One version with its sealed body, for the on-demand fetch a restored device makes the first time
 * it opens or compares a version (ENC-388). Null when the item never had that version.
 */
export function getItemVersion(
  ref: VaultItemRef,
  version: number,
  opts: Opts = {},
): VaultVersionRow | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(vaultItemVersions)
    .where(
      and(
        eq(vaultItemVersions.workspaceId, ref.workspaceId),
        eq(vaultItemVersions.vaultId, ref.vaultId),
        eq(vaultItemVersions.itemId, ref.itemId),
        eq(vaultItemVersions.version, version),
      ),
    )
    .all()[0]
  return row ?? null
}

/** What one sync wrote, kept and refused. */
export interface SyncOutcome {
  /** Versions the server already holds under that number with a different body. Nothing was written. */
  conflicted: readonly number[]
  /** Versions this sync wrote. */
  imported: readonly number[]
  /** Versions the server already held, so nothing was written for them. */
  skipped: readonly number[]
  /** Versions this sync pinned, in the order the pin landed (ENC-381 rule 5). */
  pinned: readonly number[]
  /** Versions the device sent pinned that the pin limit refused; they are stored unpinned. */
  pinRefused: readonly number[]
  /** Versions destroyed by the count this sync applied, oldest first (ENC-381 rule 2). */
  dropped: readonly number[]
  /** True when the item is over its count with versions that cannot be dropped (all pinned). */
  overLimit: boolean
  /** The count in force after this sync. */
  limit: number
  /** Why the count was not the one that was asked for, when it was not (ENC-1079 rule 1). */
  limitRefusal: VersionLimitRefusal | null
  /** Every version the item holds after this sync, newest first. */
  count: number
}

/**
 * Write the versions a device holds that this item does not, then apply the count.
 *
 * A sync is a device saying "this is my history". It is idempotent by version number: a version the
 * table already holds is skipped, so a retry after a dropped connection writes nothing twice and a
 * second device with the same numbering cannot fork the list. Version numbers the device pruned are
 * simply absent; nothing here requires a contiguous range, because a device that dropped its oldest
 * version is telling the truth about what it kept.
 *
 * The count is the server's to apply (ENC-381 rule 1): a device that asks for 500 gets the nearest
 * edge of the range and the refusal that says so, and the oldest unpinned versions beyond the count
 * are destroyed here rather than left for a later request to notice.
 *
 * A version that arrives pinned is pinned here rather than trusted: the rows go in unpinned, the pins
 * are applied against the pin limit, and only then does the count prune, so a pinned version is kept
 * past the count because a pin landed and not because a client asked for it (ENC-381 rule 5).
 */
export function syncItemVersions(
  ref: VaultItemRef,
  versions: readonly SealedVersionInput[],
  opts: Opts & { limit?: unknown } = {},
): SyncOutcome {
  const db = opts.db ?? getDb()
  const limitState = normalizeVersionLimit(opts.limit)
  const limit = limitState.limit
  const imported: number[] = []
  const skipped: number[] = []
  const conflicted: number[] = []
  const pinnedApplied: number[] = []
  const pinRefused: number[] = []
  const dropped: number[] = []
  let overLimit = false

  withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const existing = handle
      .select({
        version: vaultItemVersions.version,
        pinned: vaultItemVersions.pinned,
        fingerprint: vaultItemVersions.fingerprint,
      })
      .from(vaultItemVersions)
      .where(
        and(
          eq(vaultItemVersions.workspaceId, ref.workspaceId),
          eq(vaultItemVersions.vaultId, ref.vaultId),
          eq(vaultItemVersions.itemId, ref.itemId),
        ),
      )
      .all()
    const held = new Set(existing.map((row) => row.version))
    const heldFingerprints = new Map(existing.map((row) => [row.version, row.fingerprint]))
    const alreadyPinned = new Set(
      existing.filter((row) => row.pinned === 1).map((row) => row.version),
    )
    let pinCount = alreadyPinned.size
    for (const input of [...versions].sort((a, b) => a.version - b.version)) {
      if (held.has(input.version)) {
        // The number belongs to the device. If the body it now sends under that number is not the one
        // the store holds, the store keeps its copy and says which number disagreed. A sync that
        // rewrote the row would let any client - a renumbering device, a buggy one, a hostile one -
        // replace history the server already accepted, a pinned version included. Reported, never
        // resolved: which body is right is a question only the person holding the vault can answer.
        if (heldFingerprints.get(input.version) !== input.fingerprint) {
          conflicted.push(input.version)
        } else {
          skipped.push(input.version)
        }
        continue
      }
      handle
        .insert(vaultItemVersions)
        .values({
          id: globalThis.crypto.randomUUID(),
          workspaceId: ref.workspaceId,
          vaultId: ref.vaultId,
          itemId: ref.itemId,
          version: input.version,
          savedAt: input.savedAt,
          authorName: input.author ?? null,
          authorUnverified: input.authorUnverified ? 1 : 0,
          // Pins are applied below, against the pin limit, and never taken from the request.
          pinned: 0,
          restoredFrom: input.restoredFrom ?? null,
          fingerprint: input.fingerprint,
          bytes: input.bytes,
          iv: input.iv,
          ciphertext: input.ciphertext,
          wrappedKeyIv: input.wrappedKeyIv,
          wrappedKey: input.wrappedKey,
        })
        .onConflictDoNothing()
        .run()
      held.add(input.version)
      imported.push(input.version)
    }

    // The pins first, so a pinned version is outside the count below it. A pin past the limit is
    // refused and the version stays unpinned rather than the whole sync failing: the body is what
    // matters, and a device that sent eleven pins gets ten pins and the rest kept.
    for (const wanted of [...versions]
      .filter((v) => v.pinned === true && !conflicted.includes(v.version))
      .sort((a, b) => a.version - b.version)) {
      if (alreadyPinned.has(wanted.version)) continue
      if (pinCount >= PINNED_VERSIONS_LIMIT) {
        pinRefused.push(wanted.version)
        continue
      }
      handle
        .update(vaultItemVersions)
        .set({ pinned: 1 })
        .where(
          and(
            eq(vaultItemVersions.workspaceId, ref.workspaceId),
            eq(vaultItemVersions.vaultId, ref.vaultId),
            eq(vaultItemVersions.itemId, ref.itemId),
            eq(vaultItemVersions.version, wanted.version),
          ),
        )
        .run()
      pinnedApplied.push(wanted.version)
      pinCount += 1
    }

    // The count, applied the way `appendVersion` applies it: all pins are kept, the newest `limit`
    // unpinned versions are kept, and the rest are destroyed oldest first. `limit` and not
    // `limit - 1`, because a sync carries the version in force as well: `appendVersion` reserves a
    // slot for a version it is about to write, and here the newest row already is that version.
    const rows = handle
      .select()
      .from(vaultItemVersions)
      .where(
        and(
          eq(vaultItemVersions.workspaceId, ref.workspaceId),
          eq(vaultItemVersions.vaultId, ref.vaultId),
          eq(vaultItemVersions.itemId, ref.itemId),
        ),
      )
      .orderBy(desc(vaultItemVersions.version))
      .all()
    const pinned = rows.filter((row) => row.pinned === 1)
    const unpinned = rows.filter((row) => row.pinned !== 1)
    const keep = Math.max(0, limit)
    const doomed = unpinned.slice(keep).map((row) => row.version)
    if (doomed.length > 0) {
      handle
        .delete(vaultItemVersions)
        .where(
          and(
            eq(vaultItemVersions.workspaceId, ref.workspaceId),
            eq(vaultItemVersions.vaultId, ref.vaultId),
            eq(vaultItemVersions.itemId, ref.itemId),
            inArray(vaultItemVersions.version, doomed),
          ),
        )
        .run()
      dropped.push(...doomed.reverse())
    }
    // Over the count only when the pins themselves put it there: every version that could be
    // dropped has been, so what is left is the count plus the pins that are outside it.
    overLimit = pinned.length + Math.min(unpinned.length, keep) > limit
  }, db)

  const after = listItemVersions(ref, { db })
  return {
    imported,
    skipped,
    conflicted,
    pinned: pinnedApplied,
    pinRefused,
    dropped,
    overLimit,
    limit,
    limitRefusal: limitState.refusal,
    count: after.length,
  }
}

/** What a pin attempt answered, in the shape the panel already switches on. */
export interface PinOutcome {
  pinned: boolean
  refusal: PinRefusal | null
  key: 'vaultitems.history.pinned' | 'vaultitems.history.pinLimit' | 'vaultitems.history.unopenable'
  /** The pin limit the copy names, from the constant the refusal uses (ENC-381 rule 5). */
  params: { max: number }
  /** The versions pinned after this attempt, so a surface can show the count without a second read. */
  pinnedCount: number
}

/**
 * Pin or unpin one version, with the pin limit enforced here rather than only in the panel
 * (ENC-381 rule 5).
 *
 * A pin past the limit is refused and writes nothing. The decision comes from `pinVersion` over the
 * rows this item holds, so a device that never loaded the panel, or one that pinned ten versions in
 * parallel, still gets the same answer as the panel would give. Unpinning is always allowed: a pin
 * limit that trapped a person would be worse than the count it protects.
 */
export function setVersionPin(
  ref: VaultItemRef,
  version: number,
  pinned: boolean,
  opts: Opts = {},
): PinOutcome {
  const db = opts.db ?? getDb()
  const rows = listItemVersions(ref, { db })
  if (!pinned) {
    db.update(vaultItemVersions)
      .set({ pinned: 0 })
      .where(
        and(
          eq(vaultItemVersions.workspaceId, ref.workspaceId),
          eq(vaultItemVersions.vaultId, ref.vaultId),
          eq(vaultItemVersions.itemId, ref.itemId),
          eq(vaultItemVersions.version, version),
        ),
      )
      .run()
    const count = rows.filter((row) => row.pinned === 1 && row.version !== version).length
    return {
      pinned: false,
      refusal: null,
      key: 'vaultitems.history.pinned',
      params: { max: PINNED_VERSIONS_LIMIT },
      pinnedCount: count,
    }
  }
  const decision = pinVersion({ versions: rows.map(toVersionRecord), version })
  if (!decision.pinned) {
    return {
      pinned: false,
      refusal: decision.refusal,
      key: decision.key,
      params: decision.params,
      pinnedCount: rows.filter((row) => row.pinned === 1).length,
    }
  }
  db.update(vaultItemVersions)
    .set({ pinned: 1 })
    .where(
      and(
        eq(vaultItemVersions.workspaceId, ref.workspaceId),
        eq(vaultItemVersions.vaultId, ref.vaultId),
        eq(vaultItemVersions.itemId, ref.itemId),
        eq(vaultItemVersions.version, version),
      ),
    )
    .run()
  return {
    pinned: true,
    refusal: null,
    key: decision.key,
    params: decision.params,
    pinnedCount: rows.filter((row) => row.pinned === 1 || row.version === version).length,
  }
}

/**
 * Delete every version of one item, in the operation that deletes the item (ENC-380 rule 6).
 *
 * There is no hidden history afterwards: the rows are gone, so a restore of the item cannot reach a
 * version the person believed they deleted. The count is returned so the caller can say what went.
 */
export function deleteItemHistory(ref: VaultItemRef, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const before = countItemVersions(ref, { db })
  if (before === 0) return 0
  db.delete(vaultItemVersions)
    .where(
      and(
        eq(vaultItemVersions.workspaceId, ref.workspaceId),
        eq(vaultItemVersions.vaultId, ref.vaultId),
        eq(vaultItemVersions.itemId, ref.itemId),
      ),
    )
    .run()
  return before
}

/** The preference key the count in force is kept under, beside the other actor settings. */
export const HISTORY_LIMIT_PREFERENCE = 'vault.history.limit'

/** The count this person asks an item to keep, and why it is not the one they asked for. */
export interface StoredHistoryLimit {
  limit: number
  defaulted: boolean
  clamped: boolean
  refusal: VersionLimitRefusal | null
  key: 'vaultitems.history.limit' | 'vaultitems.history.limitRange'
  params: { min: number; max: number }
  /** True when the value came from a stored row rather than the registry default. */
  stored: boolean
}

/**
 * The count in force for this person's vault history.
 *
 * The number lives with the actor's other settings so every surface that enforces it reads the same
 * one: a route that trusted the count in the request body would let a client keep 500 versions of
 * anything by asking for it. An unset value answers the registry default and says it defaulted, so a
 * surface can tell "never chosen" from "chose 200".
 */
export function historyLimit(actorId: string, opts: Opts = {}): StoredHistoryLimit {
  const raw = readActorPreference(actorId, HISTORY_LIMIT_PREFERENCE, opts)
  const state = normalizeVersionLimit(raw === undefined ? undefined : Number(raw))
  return { ...state, stored: raw !== undefined }
}

/**
 * Write the count this person asks for, clamped to the range the rules allow (ENC-1079 rule 1).
 *
 * The clamped number is what is stored, because the count in force is the one a save applies; the
 * refusal travels back in the answer so the surface that asked can say which range it left. Writing
 * the raw number instead would store a promise no save could keep.
 */
export function setHistoryLimit(
  actorId: string,
  value: unknown,
  opts: Opts = {},
): StoredHistoryLimit {
  const state = normalizeVersionLimit(value)
  writeActorPreferences(actorId, { [HISTORY_LIMIT_PREFERENCE]: String(state.limit) }, opts)
  return { ...state, stored: true }
}

/**
 * The whole history of one item as a surface needs it: the rows, the count, the pins and the count
 * in force. Composed here rather than in the route so the panel, the headless server and any later
 * surface read one shape.
 */
export function itemHistory(
  ref: VaultItemRef,
  actorId: string,
  opts: Opts = {},
): {
  rows: VaultVersionRow[]
  count: number
  pinned: number
  limit: StoredHistoryLimit
} {
  const rows = listItemVersions(ref, opts)
  return {
    rows,
    count: rows.length,
    pinned: rows.filter((row) => row.pinned === 1).length,
    limit: historyLimit(actorId, opts),
  }
}
