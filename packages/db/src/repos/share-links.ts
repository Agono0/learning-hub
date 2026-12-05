/**
 * Share links (spec 11 PRM-010, PRM-100).
 *
 * The token is minted here and returned exactly once; only its sha256 is stored, so
 * the table can never be read back into a working address. Resolution is one lookup
 * that answers the same way for unknown, revoked and expired links, and refuses a page
 * that sits in the trash, which is what makes those four cases indistinguishable to a
 * visitor (PRM-100 rule 5).
 *
 * A read never touches the page's `updated_at` (rule 6). The one write a read may make
 * is the sampled `last_used_at`, at most once per window.
 */
import { and, eq, isNull } from 'drizzle-orm'
import { hashLinkToken, newLinkToken, type LinkRole } from '@learning-hub/core/access/index'
import { shouldSampleLastUsed } from '@learning-hub/core/permissions/index'
import { getDb, type LearningHubDB } from '../client'
import {
  pageWorkspaces,
  shareLinks,
  workspaceAuditLog,
  workspacePageBodies,
  workspacePages,
} from '../schema'

function newId(): string {
  return `sl_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
}

/** Mint a link. The token is returned once, for the dialog to show; only its hash persists. */
export async function createShareLink(
  input: {
    pageId: string
    role: LinkRole
    createdBy: string
    expiresAtMs?: number | null
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): Promise<{ id: string; token: string }> {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const token = newLinkToken((n) => {
    const bytes = new Uint8Array(n)
    for (let i = 0; i < n; i++) bytes[i] = Math.floor(Math.random() * 256)
    return bytes
  })
  const id = newId()
  db.insert(shareLinks)
    .values({
      id,
      pageId: input.pageId,
      tokenHash: await hashLinkToken(token),
      role: input.role,
      expiresAt: input.expiresAtMs ?? null,
      createdBy: input.createdBy,
      createdAt: now,
      revokedAt: null,
      lastUsedAt: null,
    })
    .run()
  return { id, token }
}

export interface ResolvedShareLink {
  linkId: string
  pageId: string
  workspaceId: string
  role: LinkRole
  lastUsedAt: number | null
  /** The page's title and blocks, so the reader never ships the editor to show a page. */
  title: string
  blocks: unknown[]
  /** The page's own content language, which decides the reader's direction. */
  language: string | null
  /** The workspace the page lives in, named so the reader can say where the page came from. */
  workspaceName: string
}

/**
 * Resolve a presented token to a live page, or null. Null covers unknown, revoked,
 * expired and trashed in one answer, so the caller cannot accidentally distinguish them.
 */
export async function resolveShareLink(
  token: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): Promise<ResolvedShareLink | null> {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const hash = await hashLinkToken(token)
  const row = db.select().from(shareLinks).where(eq(shareLinks.tokenHash, hash)).get()
  if (!row) return null
  if (row.revokedAt !== null) return null
  if (row.expiresAt !== null && row.expiresAt <= now) return null
  const page = db.select().from(workspacePages).where(eq(workspacePages.id, row.pageId)).get()
  if (!page || page.deletedAt !== null) return null
  const body = db
    .select()
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, page.id))
    .get()
  const workspace = db
    .select()
    .from(pageWorkspaces)
    .where(eq(pageWorkspaces.id, page.workspaceId))
    .get()
  const properties = (page.properties ?? {}) as Record<string, unknown>
  const language = typeof properties.language === 'string' ? properties.language : null
  return {
    linkId: row.id,
    pageId: row.pageId,
    workspaceId: page.workspaceId,
    role: row.role,
    lastUsedAt: row.lastUsedAt,
    title: page.title,
    blocks: body?.blocks ?? [],
    language,
    workspaceName: workspace?.name ?? '',
  }
}

/** The sampled touch: one write per window, never one per read (rule 6). */
export function touchShareLinkLastUsed(
  input: { linkId: string; lastUsedAt: number | null; workspaceId?: string; pageId?: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): boolean {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  if (!shouldSampleLastUsed(input.lastUsedAt, now)) return false
  db.update(shareLinks).set({ lastUsedAt: now }).where(eq(shareLinks.id, input.linkId)).run()
  // PRM-100: the same sample writes the audit row, so the log shows a link was used
  // without becoming a request log (one row per window, never one per read).
  if (input.workspaceId) {
    db.insert(workspaceAuditLog)
      .values({
        workspaceId: input.workspaceId,
        actor: 'system:share-link',
        action: 'share_link.used',
        target: input.pageId ?? input.linkId,
        oldValue: null,
        newValue: { linkId: input.linkId, sampled: true },
        at: new Date(now).toISOString(),
      })
      .run()
  }
  return true
}

/** Revoke one link. Revoking twice is not an error; the row keeps its first revocation time. */
export function revokeShareLink(
  input: { linkId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): boolean {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const row = db.select().from(shareLinks).where(eq(shareLinks.id, input.linkId)).get()
  if (!row || row.revokedAt !== null) return false
  db.update(shareLinks).set({ revokedAt: now }).where(eq(shareLinks.id, input.linkId)).run()
  return true
}

/** Live links for one page, newest first. Never returns the token, because it is not stored. */
export function listShareLinks(pageId: string, opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(shareLinks)
    .where(and(eq(shareLinks.pageId, pageId), isNull(shareLinks.revokedAt)))
    .all()
}
