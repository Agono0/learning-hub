/**
 * Invitation mail events (WS-2, migration 664). Append-only storage; the state rules live in
 * `core/admin/invite-mail.ts` and this file only remembers what was reported.
 */
import { asc, eq } from 'drizzle-orm'
import type { BounceKind, MailState } from '@learning-hub/core/admin/invite-mail'
import { getDb, type LearningHubDB } from '../client'
import { inviteMailEvents, workspaceInvites, workspaces } from '../schema'

type Opts = { db?: LearningHubDB }

export interface StoredMailEvent {
  inviteId: string
  address: string
  state: MailState
  bounceKind: BounceKind | null
  actorId: string | null
  source: string
  at: string
}

export interface OpenInvite {
  id: string
  email: string
  role: string
  expiresAt: string
  lastSentAt: string | null
  createdAt: string
}

export function listMailEvents(workspaceId: string, opts: Opts = {}): StoredMailEvent[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      inviteId: inviteMailEvents.inviteId,
      address: inviteMailEvents.address,
      state: inviteMailEvents.state,
      bounceKind: inviteMailEvents.bounceKind,
      actorId: inviteMailEvents.actorId,
      source: inviteMailEvents.source,
      at: inviteMailEvents.at,
    })
    .from(inviteMailEvents)
    .where(eq(inviteMailEvents.workspaceId, workspaceId))
    .orderBy(asc(inviteMailEvents.at), asc(inviteMailEvents.id))
    .all() as StoredMailEvent[]
}

/** Invitations that are still open: not accepted, not revoked, not expired. */
export function listOpenInvites(workspaceId: string, now: string, opts: Opts = {}): OpenInvite[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      id: workspaceInvites.id,
      email: workspaceInvites.email,
      role: workspaceInvites.role,
      expiresAt: workspaceInvites.expiresAt,
      lastSentAt: workspaceInvites.lastSentAt,
      createdAt: workspaceInvites.createdAt,
      acceptedAt: workspaceInvites.acceptedAt,
      revokedAt: workspaceInvites.revokedAt,
    })
    .from(workspaceInvites)
    .where(eq(workspaceInvites.workspaceId, workspaceId))
    .all()
    .filter((i) => !i.acceptedAt && !i.revokedAt && Date.parse(i.expiresAt) > Date.parse(now))
    .map(({ acceptedAt: _a, revokedAt: _r, ...rest }) => rest)
}

export function workspaceName(workspaceId: string, opts: Opts = {}): string {
  const db = opts.db ?? getDb()
  return (
    db
      .select({ name: workspaces.name })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .get()?.name ?? 'this workspace'
  )
}

export function appendMailEvent(
  workspaceId: string,
  event: StoredMailEvent,
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(inviteMailEvents)
    .values({
      workspaceId,
      inviteId: event.inviteId,
      address: event.address,
      state: event.state,
      bounceKind: event.bounceKind,
      actorId: event.actorId,
      source: event.source,
      at: event.at,
    })
    .run()
}
