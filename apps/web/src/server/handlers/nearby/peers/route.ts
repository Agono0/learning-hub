/**
 * /api/nearby/peers (spec 26-local-sync DISC-034/035).
 *
 * GET    the trusted devices list: active pairs first, each with its local label.
 * PATCH  { pairId, alias } renames a peer locally; the alias never leaves the device.
 * DELETE ?pairId= revokes a pair: the key reference is dropped, later sessions with that
 *        device are refused, and synced content is left untouched (DISC-035 rules 1 and 3).
 */
import { z } from 'zod'
import { SYNC_MODES } from '@learning-hub/core/local-sync/settings'
import { peerLabel, sortPeersForDisplay } from '@learning-hub/core/local-sync/trust'
import * as syncSessionsRepo from '@learning-hub/db/repos/sync-sessions'
import * as trustedPeersRepo from '@learning-hub/db/repos/trusted-peers'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireOwnerPrincipal } from '../access'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const renameSchema = z.object({
  pairId: z.string().min(1).max(64),
  alias: z.string().max(80).nullable().optional(),
  /** How this pair syncs (LSYN-026): manual, when you meet, or on a schedule. */
  syncMode: z.enum(SYNC_MODES).optional(),
})

/**
 * What the last exchange with a device did, from the session records (LSYN-037 rule 1). The sheet
 * shows it beside "last synced", so a user sees whether the sync that ran actually moved anything.
 */
function lastSessionFor(pairId: string) {
  const row = syncSessionsRepo.latestSyncSessionFor(pairId)
  if (!row) return null
  return {
    state: row.state,
    endedAt: row.endedAt,
    inserted: row.inserted,
    updated: row.updated,
    tombstoned: row.tombstoned,
  }
}

function present(peers: ReturnType<typeof trustedPeersRepo.listTrustedPeers>) {
  return sortPeersForDisplay(peers).map((peer) => ({
    pairId: peer.pairId,
    deviceId: peer.deviceId,
    displayName: peer.displayName,
    alias: peer.alias,
    label: peerLabel(peer),
    active: peer.revokedAt === null,
    syncMode: trustedPeersRepo.trustedPeerSyncMode(peer),
    pairedAt: peer.pairedAt,
    lastSyncAt: peer.lastSyncAt,
    lastSession: lastSessionFor(peer.pairId),
    revokedAt: peer.revokedAt,
  }))
}

export const GET = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true, peers: present(trustedPeersRepo.listTrustedPeers()) })
})

export const PATCH = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, renameSchema)
  if (body.syncMode !== undefined) {
    // LSYN-026: the mode is stored per pair and decides whether a session starts on its own.
    const updated = trustedPeersRepo.setTrustedPeerSyncMode(body.pairId, body.syncMode)
    if (!updated) throw new ApiError(404, 'no such paired device')
  }
  if (body.alias !== undefined) {
    const renamed = trustedPeersRepo.renameTrustedPeer(body.pairId, body.alias)
    if (!renamed) throw new ApiError(404, 'no such paired device')
  }
  return Response.json({ ok: true, peers: present(trustedPeersRepo.listTrustedPeers()) })
})

export const DELETE = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.delete' })
  const pairId = new URL(req.url).searchParams.get('pairId')
  if (!pairId) throw new ApiError(400, 'pairId is required')
  const revoked = trustedPeersRepo.revokeTrustedPeer(pairId)
  if (!revoked) throw new ApiError(404, 'no such paired device')
  return Response.json({ ok: true, peers: present(trustedPeersRepo.listTrustedPeers()) })
})
