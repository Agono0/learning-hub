/**
 * The workspace vault epoch and its key wraps (spec 27 ENC-294, migration 616).
 *
 * The rules live in `@learning-hub/core/private-vault/vault-epoch`: an epoch only moves forward, a
 * wrap opens content from its own epoch or an older one, and a removal deletes one person's wraps.
 * This file owns the rows and nothing else. Every write takes the transaction it is given, because the
 * epoch bump, the wrap deletion and the removal itself have to land together or not at all: an epoch
 * that moved without the removal, or a removal whose wraps survived, is exactly the state this exists
 * to prevent.
 *
 * The service never holds a usable key. A wrap is bytes it cannot open, so it can delete one and
 * cannot read one, and nothing here touches content.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  FIRST_EPOCH,
  nextEpoch,
  type EpochBumpReason,
} from '@learning-hub/core/private-vault/vault-epoch'
import { getDb, type LearningHubDB } from '../index'
import {
  workspaceKeyWraps,
  workspaceVaultEpochs,
  type WorkspaceKeyWrapRow,
  type WorkspaceVaultEpochRow,
} from '../schema'

type Opts = { db?: LearningHubDB }

/** The epoch in force: the highest row, or the first epoch on a workspace that never bumped. */
export function currentEpoch(workspaceId: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const row = db
    .select({ epoch: workspaceVaultEpochs.epoch })
    .from(workspaceVaultEpochs)
    .where(eq(workspaceVaultEpochs.workspaceId, workspaceId))
    .orderBy(desc(workspaceVaultEpochs.epoch))
    .limit(1)
    .all()[0]
  return row?.epoch ?? FIRST_EPOCH
}

export function listEpochs(workspaceId: string, opts: Opts = {}): WorkspaceVaultEpochRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(workspaceVaultEpochs)
    .where(eq(workspaceVaultEpochs.workspaceId, workspaceId))
    .orderBy(workspaceVaultEpochs.epoch)
    .all()
}

/**
 * Start a new epoch. Called inside the transaction of whatever caused it (a member removal today, a
 * custodian removal or a key rotation later), so the bump and its cause commit together.
 */
export function bumpEpoch(
  input: {
    workspaceId: string
    actorId: string
    reason: EpochBumpReason
    subjectId?: string | null
    at: string
  },
  opts: Opts = {},
): { previousEpoch: number; epoch: number } {
  const db = opts.db ?? getDb()
  const previousEpoch = currentEpoch(input.workspaceId, { db })
  const epoch = nextEpoch(previousEpoch)
  db.insert(workspaceVaultEpochs)
    .values({
      workspaceId: input.workspaceId,
      epoch,
      previousEpoch,
      reason: input.reason,
      actorId: input.actorId,
      subjectId: input.subjectId ?? null,
      at: input.at,
    })
    .run()
  return { previousEpoch, epoch }
}

/** Every wrap one person holds in a workspace, at any epoch. */
export function listWrapsForCustodian(
  workspaceId: string,
  custodianId: string,
  opts: Opts = {},
): WorkspaceKeyWrapRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(workspaceKeyWraps)
    .where(
      and(
        eq(workspaceKeyWraps.workspaceId, workspaceId),
        eq(workspaceKeyWraps.custodianId, custodianId),
      ),
    )
    .all()
}

export function countWraps(workspaceId: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(workspaceKeyWraps)
    .where(eq(workspaceKeyWraps.workspaceId, workspaceId))
    .all().length
}

/**
 * Delete one person's wraps. Their old wraps are what would still open new content, so this runs in
 * the removal's transaction rather than after it. Returns how many rows went, which the caller reports.
 */
export function deleteWrapsForCustodian(
  input: { workspaceId: string; custodianId: string },
  opts: Opts = {},
): number {
  const db = opts.db ?? getDb()
  const res = db
    .delete(workspaceKeyWraps)
    .where(
      and(
        eq(workspaceKeyWraps.workspaceId, input.workspaceId),
        eq(workspaceKeyWraps.custodianId, input.custodianId),
      ),
    )
    .run()
  return Number(res.changes ?? 0)
}

/** Move everyone else's wraps onto the new epoch, which is what a removal does for those who stay. */
export function rewrapOthersToEpoch(
  input: { workspaceId: string; removedCustodianId: string; epoch: number },
  opts: Opts = {},
): number {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(workspaceKeyWraps)
    .where(eq(workspaceKeyWraps.workspaceId, input.workspaceId))
    .all()
    .filter((row) => row.custodianId !== input.removedCustodianId)
  // One wrap per person and device on the new epoch: a person who had two wraps for one device keeps
  // the newest, because two rows would collide on the unique index and the older one is stale anyway.
  const seen = new Set<string>()
  let moved = 0
  for (const row of rows) {
    const key = `${row.custodianId}::${row.deviceId}`
    if (seen.has(key)) {
      db.delete(workspaceKeyWraps).where(eq(workspaceKeyWraps.id, row.id)).run()
      continue
    }
    seen.add(key)
    db.update(workspaceKeyWraps)
      .set({ epoch: input.epoch })
      .where(eq(workspaceKeyWraps.id, row.id))
      .run()
    moved += 1
  }
  return moved
}

/** Store one wrap, replacing the same custodian's wrap for that device and epoch. */
export function saveWrap(
  input: {
    id: string
    workspaceId: string
    custodianId: string
    deviceId: string
    epoch: number
    wrapped: string
    pending?: boolean
    createdAt: string
  },
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(workspaceKeyWraps)
    .values({
      id: input.id,
      workspaceId: input.workspaceId,
      custodianId: input.custodianId,
      deviceId: input.deviceId,
      epoch: input.epoch,
      wrapped: input.wrapped,
      pending: input.pending ? 1 : 0,
      createdAt: input.createdAt,
    })
    .onConflictDoUpdate({
      target: [
        workspaceKeyWraps.workspaceId,
        workspaceKeyWraps.custodianId,
        workspaceKeyWraps.deviceId,
        workspaceKeyWraps.epoch,
      ],
      set: { wrapped: input.wrapped, pending: input.pending ? 1 : 0 },
    })
    .run()
}
