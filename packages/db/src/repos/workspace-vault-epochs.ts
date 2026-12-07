/**
 * The workspace vault epoch and its key wraps (spec 27 ENC-294, migrations 616 and 622).
 *
 * The rules live in `@learning-hub/core/private-vault/vault-epoch`: an epoch only moves forward, a
 * wrap made under an older epoch is behind content written after it, and a removal deletes one
 * person's wraps. This file owns the rows and nothing else. Every write takes the transaction it is
 * given, because the epoch bump, the wrap deletion and the removal itself have to land together or
 * not at all: an epoch that moved without the removal, or a removal whose wraps survived, is exactly
 * the state this exists to prevent.
 *
 * The service never holds a usable key. A wrap is bytes it cannot open, so it can delete one and
 * cannot read one, and nothing here touches content.
 *
 * What a wrap is today: the private vault's wrapped key for the device that reported it, not a
 * workspace key. No workspace key is ever created in this tree, workspace content is plain text, and
 * nothing reads a wrap to open anything. The epoch is a record of what was written after a removal
 * and of which devices have reported since; the revocation itself is the removal's own session
 * revocation and grant deletion.
 *
 * ## Who a wrap belongs to
 *
 * `custodianId` is the caller's **workspace member row id** (`workspace_members.id`), never the auth
 * actor id. The removal flow already passes `input.memberId` to `deleteWrapsForCustodian`, and
 * `resolveBillingWorkspace` records the same distinction in this tree ("the caller's member row id:
 * capability checks and audits name this, not the auth actor"). If a wrap were written under the actor
 * id, a removal would delete nothing and the audit row would say zero — which is the defect this file
 * was extended to close.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  FIRST_EPOCH,
  nextEpoch,
  wrapAtUnlock,
  type ContentEpochCount,
  type EpochBumpReason,
} from '@learning-hub/core/private-vault/vault-epoch'
import { getDb, type LearningHubDB } from '../client'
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

/** Every wrap in a workspace, for the owner's screen: who holds one, for which device, at which epoch. */
export function listWraps(workspaceId: string, opts: Opts = {}): WorkspaceKeyWrapRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(workspaceKeyWraps)
    .where(eq(workspaceKeyWraps.workspaceId, workspaceId))
    .orderBy(workspaceKeyWraps.custodianId, workspaceKeyWraps.deviceId, workspaceKeyWraps.epoch)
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
  // The bytes are not re-wrapped: the workspace key is the same key, so only the epoch label moves.
  // (Rotating the key itself is `key-rotation.ts`, a separate approved decision.)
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

/**
 * The caller `saveWrap` never had (ENC-294). A device that unlocks the workspace vault writes the
 * bytes it holds at the epoch in force, so a later removal has something to delete and something to
 * move, and the audit row it writes counts real rows instead of zeros.
 *
 * The bytes are whatever the device serialized, which today is the private vault's wrapped key from
 * `apps/web/src/lib/vault-epoch-reporter.ts`, not a workspace key. The service stores them and never
 * parses them: it cannot open a wrap, and nothing here tries.
 */
export function recordUnlockWrap(
  input: {
    id: string
    workspaceId: string
    custodianId: string
    deviceId: string
    wrapped: string
    at: string
  },
  opts: Opts = {},
): { epoch: number; created: boolean } {
  const db = opts.db ?? getDb()
  const epoch = currentEpoch(input.workspaceId, { db })
  const wrap = wrapAtUnlock({
    custodianId: input.custodianId,
    deviceId: input.deviceId,
    epoch,
  })
  const existing = db
    .select({ id: workspaceKeyWraps.id })
    .from(workspaceKeyWraps)
    .where(
      and(
        eq(workspaceKeyWraps.workspaceId, input.workspaceId),
        eq(workspaceKeyWraps.custodianId, input.custodianId),
        eq(workspaceKeyWraps.deviceId, input.deviceId),
        eq(workspaceKeyWraps.epoch, wrap.epoch),
      ),
    )
    .all()[0]
  saveWrap(
    {
      id: input.id,
      workspaceId: input.workspaceId,
      custodianId: input.custodianId,
      deviceId: input.deviceId,
      epoch: wrap.epoch,
      wrapped: input.wrapped,
      pending: wrap.pending,
      createdAt: input.at,
    },
    { db },
  )
  return { epoch: wrap.epoch, created: !existing }
}

/**
 * How much content sits under each epoch (migration 622). Counts only: the screen states how much was
 * written after a removal, and never what any of it is.
 *
 * The column is written by the triggers migration 622 installs, not by each content writer, so this
 * reads a number every writer produces rather than one a few of them remembered to fill.
 */
export function contentEpochCounts(workspaceId: string, opts: Opts = {}): ContentEpochCount[] {
  const db = opts.db ?? getDb()
  const rows = db.$client
    .prepare(
      `SELECT epoch, SUM(n) AS n FROM (
         SELECT b.vault_epoch AS epoch, COUNT(*) AS n
           FROM workspace_page_bodies b JOIN workspace_pages p ON p.id = b.page_id
          WHERE p.workspace_id = ?
          GROUP BY b.vault_epoch
         UNION ALL
         SELECT bl.vault_epoch AS epoch, COUNT(*) AS n
           FROM workspace_blocks bl JOIN workspace_pages p2 ON p2.id = bl.page_id
          WHERE p2.workspace_id = ?
          GROUP BY bl.vault_epoch
         UNION ALL
         SELECT c.vault_epoch AS epoch, COUNT(*) AS n
           FROM workspace_canvases c WHERE c.workspace_id = ? GROUP BY c.vault_epoch
         UNION ALL
         SELECT f.vault_epoch AS epoch, COUNT(*) AS n
           FROM workspace_files f WHERE f.workspace_id = ? GROUP BY f.vault_epoch
       ) GROUP BY epoch ORDER BY epoch`,
    )
    .all(workspaceId, workspaceId, workspaceId, workspaceId) as { epoch: number; n: number }[]
  return rows.map((row) => ({ epoch: Number(row.epoch), rows: Number(row.n) }))
}
