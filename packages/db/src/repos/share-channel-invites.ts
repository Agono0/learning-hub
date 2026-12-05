/**
 * Host-side invite allowlist for invite-only channels.
 *
 * The host stores SHA-256 hashes of the tokens it should accept, never the
 * tokens themselves and never the creator's secret. That makes one invite
 * revocable on its own and keeps a database leak from producing working
 * invite links.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import { hashInviteToken, isInviteTokenFormat } from '@learning-hub/core/share-channels/invites'

import { getDb, type LearningHubDB } from '../client'
import { shareChannelInvites } from '../schema'

export interface ChannelInviteRow {
  channelId: string
  tokenHash: string
  label: string
  createdAt: string
  revokedAt: string | null
}

/** Register (or re-activate) one invite token for a hosted channel. */
export function registerChannelInvite(input: {
  channelId: string
  token: string
  label?: string
  now?: string
  database?: LearningHubDB
}): { ok: boolean; error?: string; tokenHash?: string } {
  const token = input.token.trim()
  if (!isInviteTokenFormat(token)) {
    return { ok: false, error: 'invite token is not in the lh2 format' }
  }
  const channelId = input.channelId.trim()
  if (channelId === '') return { ok: false, error: 'channelId is required' }
  const tokenHash = hashInviteToken(token)
  const now = input.now ?? new Date().toISOString()
  const database = input.database ?? getDb()
  const existing = database
    .select()
    .from(shareChannelInvites)
    .where(
      and(
        eq(shareChannelInvites.channelId, channelId),
        eq(shareChannelInvites.tokenHash, tokenHash),
      ),
    )
    .get()
  if (existing) {
    database
      .update(shareChannelInvites)
      .set({ revokedAt: null, label: input.label ?? existing.label })
      .where(
        and(
          eq(shareChannelInvites.channelId, channelId),
          eq(shareChannelInvites.tokenHash, tokenHash),
        ),
      )
      .run()
    return { ok: true, tokenHash }
  }
  database
    .insert(shareChannelInvites)
    .values({ channelId, tokenHash, label: input.label ?? '', createdAt: now })
    .run()
  return { ok: true, tokenHash }
}

/** Invites for one channel, newest first. Hashes and labels only. */
export function listChannelInvites(
  channelId: string,
  database: LearningHubDB = getDb(),
): ChannelInviteRow[] {
  return database
    .select()
    .from(shareChannelInvites)
    .where(eq(shareChannelInvites.channelId, channelId))
    .orderBy(desc(shareChannelInvites.createdAt))
    .all()
    .map((row) => ({
      channelId: row.channelId,
      tokenHash: row.tokenHash,
      label: row.label,
      createdAt: row.createdAt,
      revokedAt: row.revokedAt,
    }))
}

/** Revoke one invite by its hash. Already-revoked rows are left alone. */
export function revokeChannelInvite(input: {
  channelId: string
  tokenHash: string
  now?: string
  database?: LearningHubDB
}): { ok: boolean; revoked: number } {
  const database = input.database ?? getDb()
  const now = input.now ?? new Date().toISOString()
  const result = database
    .update(shareChannelInvites)
    .set({ revokedAt: now })
    .where(
      and(
        eq(shareChannelInvites.channelId, input.channelId),
        eq(shareChannelInvites.tokenHash, input.tokenHash),
        isNull(shareChannelInvites.revokedAt),
      ),
    )
    .run()
  return { ok: true, revoked: result.changes }
}

/** Revoke every active invite for a channel. */
export function revokeAllChannelInvites(input: {
  channelId: string
  now?: string
  database?: LearningHubDB
}): { ok: boolean; revoked: number } {
  const database = input.database ?? getDb()
  const now = input.now ?? new Date().toISOString()
  const result = database
    .update(shareChannelInvites)
    .set({ revokedAt: now })
    .where(
      and(
        eq(shareChannelInvites.channelId, input.channelId),
        isNull(shareChannelInvites.revokedAt),
      ),
    )
    .run()
  return { ok: true, revoked: result.changes }
}

/** True when the token is a current-format token with an active invite row. */
export function hasActiveInvite(
  channelId: string,
  token: string,
  database: LearningHubDB = getDb(),
): boolean {
  if (!isInviteTokenFormat(token)) return false
  const tokenHash = hashInviteToken(token)
  const row = database
    .select({ tokenHash: shareChannelInvites.tokenHash })
    .from(shareChannelInvites)
    .where(
      and(
        eq(shareChannelInvites.channelId, channelId),
        eq(shareChannelInvites.tokenHash, tokenHash),
        isNull(shareChannelInvites.revokedAt),
      ),
    )
    .get()
  return row !== undefined
}
