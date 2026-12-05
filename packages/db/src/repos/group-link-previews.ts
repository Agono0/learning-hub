/**
 * Link previews on group messages (spec 21 SOC-1707). The rules live in `@learning-hub/core/groups`
 * (`previews.ts`): the host is checked before any fetch, the fetch carries no cookies, redirects are
 * walked with the host re-checked each hop, and the text is filtered before it is stored.
 *
 * This file stores what the rules produced and reads it back. It never stores a raw page: only the
 * filtered title and description, or the reason a link could not be previewed. A stored preview can be
 * removed on its own, without touching the message it belongs to, by whoever may remove a message in
 * that group, which is the moderation path for a preview whose text should not be there.
 */
import { and, eq, inArray } from 'drizzle-orm'
import { can, previewCard, type GroupRole, type LinkPreview } from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { guildMembers, groupLinkPreviews } from '../schema'

/** The actor's role in the group, read the same way the report queue reads it. */
function roleOf(guildId: number, alias: string, db: LearningHubDB): GroupRole | null {
  return (
    (db
      .select({ role: guildMembers.role })
      .from(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
      .get()?.role as GroupRole | undefined) ?? null
  )
}

export type PreviewRepoError = { code: 'not_found' } | { code: 'forbidden' }

function toPreview(row: typeof groupLinkPreviews.$inferSelect): LinkPreview {
  return {
    url: row.url,
    host: row.host ?? '',
    title: row.title ?? '',
    description: row.description ?? '',
    fetchedAt: row.fetchedAt ?? '',
    state: row.state,
    filtered: row.filtered === 1,
    refusal: (row.refusal as LinkPreview['refusal']) ?? null,
  }
}

/** Stores what the rules produced for a message, replacing an earlier preview for the same message. */
export function storePreview(
  messageId: string,
  guildId: number,
  preview: LinkPreview,
  database?: LearningHubDB,
): void {
  const db = database ?? getDb()
  db.delete(groupLinkPreviews).where(eq(groupLinkPreviews.messageId, messageId)).run()
  db.insert(groupLinkPreviews)
    .values({
      messageId,
      guildId,
      url: preview.url,
      host: preview.host || null,
      title: preview.title,
      description: preview.description,
      state: preview.state,
      refusal: preview.refusal,
      filtered: preview.filtered ? 1 : 0,
      fetchedAt: preview.fetchedAt || null,
    })
    .run()
}

/** The stored preview for one message, or null when the message had no link. */
export function previewFor(messageId: string, database?: LearningHubDB): LinkPreview | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(groupLinkPreviews)
    .where(eq(groupLinkPreviews.messageId, messageId))
    .get()
  return row ? toPreview(row) : null
}

/** The stored previews for a room's messages, keyed by message id, so a list costs one query. */
export function previewsFor(
  messageIds: string[],
  database?: LearningHubDB,
): Record<string, LinkPreview> {
  if (messageIds.length === 0) return {}
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(groupLinkPreviews)
    .where(inArray(groupLinkPreviews.messageId, messageIds))
    .all()
  const out: Record<string, LinkPreview> = {}
  for (const row of rows) out[row.messageId] = toPreview(row)
  return out
}

/**
 * Takes a preview down. The message stays; only the card goes, which is what a moderator needs when
 * the fetched text is the problem rather than the message body.
 */
export function removePreview(
  messageId: string,
  actor: string,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: PreviewRepoError } {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(groupLinkPreviews)
    .where(eq(groupLinkPreviews.messageId, messageId))
    .get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (!can(roleOf(row.guildId, actor, db), 'remove_message')) {
    return { ok: false, error: { code: 'forbidden' } }
  }
  db.delete(groupLinkPreviews).where(eq(groupLinkPreviews.messageId, messageId)).run()
  return { ok: true }
}

/** The card a reader sees: the preview when ready and fresh, otherwise the plain link with its host. */
export function cardFor(messageId: string, database?: LearningHubDB): LinkPreview | null {
  const stored = previewFor(messageId, database)
  if (!stored) return null
  const card = previewCard(stored)
  return 'kind' in card ? stored : card
}
