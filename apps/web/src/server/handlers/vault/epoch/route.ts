/**
 * The workspace vault epoch and its key wraps (spec 27, ENC-294; migrations 616 and 622).
 *
 * GET  /api/vault/epoch?workspaceId=&deviceId=   the epoch in force, what moved it, every wrap by
 *                                                person and device, and how much content sits under
 *                                                each epoch
 * POST /api/vault/epoch { workspaceId?, deviceId, wrapped }
 *                                                record this device's wrap at the epoch in force
 *
 * Why the POST exists: until it did, `saveWrap` had no caller anywhere in the tree, so a removal
 * deleted zero wraps, moved zero, and wrote `keyWrapsDeleted: 0, keyWrapsRewrapped: 0` into the audit
 * row that says a revocation happened. A device posts the wrapped key bytes it already holds; the
 * service stores them, never parses them, and cannot open them. `pending` is false because a device
 * that unlocked has just proved it holds the key.
 *
 * What those bytes are: the device's private vault key, wrapped with its own passphrase
 * (`vault-epoch-reporter.ts`). They are not a workspace key, because no workspace key is ever
 * created; nothing encrypts workspace content with them, and a removal's protection is the session
 * revocation and grant deletion that happen in the same transaction, not this row.
 *
 * Who may read: a session whose role holds `members.remove`. This screen is the removal screen, and
 * the person who can remove a member is the person who needs to see whether the revocation reached
 * the other devices. A member is refused with its own code rather than shown an empty list, because
 * an empty list reads as "nothing to see" and that is a different claim. An API key is refused
 * `session_required`: what this route answers is this device's own wrap keyed by `deviceId`, and a
 * key has no device.
 *
 * Who may write: any member session of the workspace may record a wrap for their own member row and
 * their own device; an API key is refused `session_required` for the same reason as the read, since
 * the device is the caller here and a key has none. The custodian id is the caller's member row id, never the auth actor id, and it is never
 * taken from the request body: a wrap the caller could attribute to someone else would let them put a
 * person's access on a device that person never used.
 */
import { z } from 'zod'
import { getDb } from '@learning-hub/db/client'
import {
  memberRowForActor,
  memberWorkspaces,
  requireCapability,
} from '@learning-hub/db/repos/workspace-admin'
import * as workspaceVaultRepo from '@learning-hub/db/repos/workspace-vault-epochs'
import {
  epochView,
  readableAtEpoch,
  type EpochDeviceView,
} from '@learning-hub/core/private-vault/vault-epoch'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import type { Principal } from '@learning-hub/core/auth/principal'

const querySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    deviceId: z.string().min(1).max(120).optional(),
  })
  .strict()

const bodySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    deviceId: z.string().min(1).max(120),
    /**
     * The wrapped key bytes as the device serialized them. Opaque here: the service stores the string
     * and never reads a field out of it.
     */
    wrapped: z.string().min(1).max(8192),
  })
  .strict()

/** The workspace this route answers for, from the caller's own seats rather than a page workspace. */
function resolveWorkspace(
  principal: Principal,
  namedWorkspaceId: string | null,
): { workspaceId: string; memberId: string } {
  const seats = memberWorkspaces(principal.actorId)
  if (seats.length === 0)
    throw new ApiError(409, 'No workspace to answer for', undefined, 'vault.no_workspace')
  const chosen = namedWorkspaceId
    ? seats.find((seat) => seat.workspaceId === namedWorkspaceId)
    : seats[0]
  if (!chosen) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  const row = memberRowForActor(chosen.workspaceId, principal.actorId)
  if (!row) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  return { workspaceId: chosen.workspaceId, memberId: row.id }
}

/** This device's own wrap, when the caller names a device. */
function thisDeviceView(
  workspaceId: string,
  memberId: string,
  deviceId: string,
  currentEpoch: number,
): (EpochDeviceView & { canReadCurrent: boolean }) | null {
  const mine = workspaceVaultRepo
    .listWraps(workspaceId)
    .filter((row) => row.custodianId === memberId && row.deviceId === deviceId)
  if (mine.length === 0) return null
  const newest = mine.reduce((top, row) => (row.epoch > top.epoch ? row : top), mine[0]!)
  return {
    deviceId,
    epoch: newest.epoch,
    pending: newest.pending === 1,
    behind: newest.epoch < currentEpoch,
    canReadCurrent: readableAtEpoch(newest.epoch, currentEpoch).allowed,
  }
}

export const GET = withRoute(async (req: Request) => {
  // A session and nothing else. The payload is this device's own wrap, keyed by `deviceId`, and a
  // key has no device: there is no caller a key could be for on this route. It used to ask a key for
  // `vault.read`, which no scope in `publicapi/scopes.ts` can grant, so the refusal was real and the
  // branch dead - a check that read as a permission the system cannot have. `members.remove` below
  // still decides which session may read it.
  const principal = requireSessionOnly(req, { allowMember: true })
  const query = readQuery(req, querySchema)
  const { workspaceId, memberId } = resolveWorkspace(principal, query.workspaceId ?? null)
  try {
    requireCapability(getDb(), workspaceId, principal.actorId, 'members.remove')
  } catch {
    throw new ApiError(
      403,
      'Only a role that can remove a member can read the epoch',
      undefined,
      'vault.epoch_owner_only',
    )
  }

  const view = epochView({
    workspaceId,
    epochs: workspaceVaultRepo.listEpochs(workspaceId).map((row) => ({
      epoch: row.epoch,
      previousEpoch: row.previousEpoch ?? null,
      reason: row.reason,
      at: row.at,
      subjectId: row.subjectId ?? null,
    })),
    wraps: workspaceVaultRepo.listWraps(workspaceId).map((row) => ({
      custodianId: row.custodianId,
      deviceId: row.deviceId,
      epoch: row.epoch,
      pending: row.pending === 1,
    })),
    contentByEpoch: workspaceVaultRepo.contentEpochCounts(workspaceId),
  })

  return Response.json({
    ...view,
    thisDevice: query.deviceId
      ? thisDeviceView(workspaceId, memberId, query.deviceId, view.currentEpoch)
      : null,
  })
})

export const POST = withRoute(async (req: Request) => {
  // The write half of the same rule: the wrap is this device's, keyed by `deviceId`, and a key has
  // no device. It used to ask a key for `vault.write`, which no scope can grant, so every key was
  // refused and the branch was dead - and the day a scope named `vault.write` the check would come
  // alive and refuse the session that should have been admitted.
  const principal = requireSessionOnly(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  const { workspaceId, memberId } = resolveWorkspace(principal, body.workspaceId ?? null)
  const { epoch, created } = workspaceVaultRepo.recordUnlockWrap({
    id: globalThis.crypto.randomUUID(),
    workspaceId,
    custodianId: memberId,
    deviceId: body.deviceId,
    wrapped: body.wrapped,
    at: new Date().toISOString(),
  })
  return Response.json({ epoch, created })
})
