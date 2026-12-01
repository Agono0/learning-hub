/**
 * /api/nearby/session (spec 26-local-sync LSYN-002, LSYN-036/037).
 *
 * A sync session is one bounded exchange with one paired device. This route owns the session
 * lifecycle on the server: one active session per peer (`already_active` on a duplicate,
 * LSYN-002 rule 6), a cancel that stops the session immediately and records it (LSYN-002
 * acceptance), and a read model for the progress UI.
 *
 * Sessions live in memory while the LAN transport driver lands (slice 3): a restart ends
 * in-flight sessions rather than resuming them. Every terminal session still produces exactly
 * one record through the core `SyncSession` state machine; the records are kept in a small
 * in-memory ring here and persistence to the `sync_sessions` table arrives with migration
 * 220. A completed session marks the peer's last sync time right away.
 *
 * GET                                    active session snapshots plus recent session records.
 * POST { action: 'start', pairId, role?, transport? }
 *                                        starts a session with a paired, not-revoked device.
 * POST { action: 'cancel', sessionId }   cancels the session; safe to repeat while it is
 *                                        still on screen (idempotent on a terminal session).
 */
import { z } from 'zod'
import { SessionRegistry, SyncSession, peerLabel } from '@learning-hub/core'
import type {
  LocalSyncSessionEvent,
  SessionRecorder,
  SessionSummary,
  SyncSessionRecord,
} from '@learning-hub/core'
import { trustedPeersRepo } from '@learning-hub/db'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '../access'

/** One active session per peer; the core registry refuses duplicates (LSYN-002 rule 6). */
const registry = new SessionRegistry()

/**
 * Sessions by id for cancel and snapshots. Terminal sessions stay for a short grace so the
 * UI's next poll still sees the final state, then they are pruned.
 */
const sessionsById = new Map<string, SyncSession>()
const TERMINAL_SESSION_GRACE_MS = 10 * 60_000

/**
 * Terminal records, newest first. The `sync_sessions` table (migration 220) replaces this
 * ring; the read shape below already matches the row shape so the UI does not change.
 */
const recentRecords: PresentedRecord[] = []
const RECENT_RECORDS_LIMIT = 50

/** Completion counts from the `done` event, kept for the success notice (LSYN-037 rule 1). */
const doneSummaries = new Map<string, SessionSummary>()

function labelFor(pairId: string): string {
  const peer = trustedPeersRepo.getTrustedPeer(pairId)
  return peer ? peerLabel(peer) : pairId
}

interface PresentedRecord extends SyncSessionRecord {
  peerLabel: string
  summary?: SessionSummary
}

const recorder: SessionRecorder = {
  record(entry) {
    if (entry.state === 'done') {
      // A finished sync updates the device list's "last synced" line immediately.
      trustedPeersRepo.markPeerSynced(entry.peerId, entry.endedAt)
    }
    const presented: PresentedRecord = { ...entry, peerLabel: labelFor(entry.peerId) }
    const summary = doneSummaries.get(entry.id)
    if (summary) presented.summary = summary
    recentRecords.unshift(presented)
    if (recentRecords.length > RECENT_RECORDS_LIMIT) recentRecords.pop()
  },
}

function track(session: SyncSession): void {
  sessionsById.set(session.id, session)
  session.onEvent((event: LocalSyncSessionEvent) => {
    if (event.type === 'done') doneSummaries.set(session.id, event.summary)
    if (event.type === 'state_change' && (event.state === 'done' || event.state === 'failed')) {
      // The grace window is enforced on read; nothing to do here beyond keeping the reference.
    }
  })
}

function pruneTerminal(now: number): void {
  for (const [id, session] of sessionsById) {
    const endedAt = session.snapshot().endedAt
    if (session.isTerminal && endedAt !== null && endedAt + TERMINAL_SESSION_GRACE_MS < now) {
      sessionsById.delete(id)
      doneSummaries.delete(id)
    }
  }
}

function present(session: SyncSession) {
  const snapshot = session.snapshot()
  return {
    ...snapshot,
    pairId: snapshot.peerId,
    peerLabel: labelFor(snapshot.peerId),
  }
}

function activeSessions() {
  return [...sessionsById.values()].filter((session) => !session.isTerminal).map(present)
}

const startSchema = z.object({
  action: z.literal('start'),
  pairId: z.string().min(1).max(64),
  /** Who drives this exchange; the initiating device is the host by default (LSYN-002 rule 3). */
  role: z.enum(['host', 'guest']).default('host'),
  transport: z.string().min(1).max(32).default('lan'),
})

const cancelSchema = z.object({
  action: z.literal('cancel'),
  sessionId: z.string().min(1).max(64),
})

const bodySchema = z.discriminatedUnion('action', [startSchema, cancelSchema])

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  pruneTerminal(Date.now())
  return Response.json({ ok: true, sessions: activeSessions(), records: recentRecords })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  pruneTerminal(Date.now())

  if (body.action === 'start') {
    const peer = trustedPeersRepo.getTrustedPeer(body.pairId)
    if (!peer) throw new ApiError(404, 'no such paired device')
    if (peer.revokedAt !== null) {
      return jsonError(
        422,
        'the pairing with this device was revoked',
        { pairId: body.pairId },
        'peer_revoked',
      )
    }
    const session = new SyncSession({
      id: crypto.randomUUID(),
      peerId: peer.pairId,
      transport: body.transport,
      role: body.role,
      recorder,
    })
    const started = registry.tryStart(session)
    if (!started.ok) {
      // LSYN-002 rule 6: a duplicate session is refused, never queued.
      return jsonError(
        409,
        'a sync session with this device is already active',
        { pairId: body.pairId },
        started.code,
      )
    }
    track(session)
    return Response.json({ ok: true, session: present(session) })
  }

  const session = sessionsById.get(body.sessionId)
  if (!session) throw new ApiError(404, 'session not found or already closed')
  if (!session.isTerminal) session.cancel()
  return Response.json({ ok: true, session: present(session) })
})
