/**
 * /api/cards/[id] — edit or delete a single card. Content edits re-run the
 * Wozniak linter and return its results.
 */
import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { recordCardVersion } from '@learning-hub/db/repos/card-versions'
import { clearNoteBulletCardLinksForCards } from '@learning-hub/db/repos/note-card-links'
import { cards } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import { lintCard, type LintResult } from '@learning-hub/core/linter'
import { validateCardContent } from '@learning-hub/core/cards'
import { contentChanged } from '@learning-hub/core/cards/versions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInCallerWorkspace, requireDeckInWorkspace } from '@/server/deck-scope'

const CARD_FORMATS = [
  'basic',
  'cloze',
  'mcq',
  'typein',
  'occlusion',
  'proof_step',
  'grammar',
  'matching',
] as const

const patchCardSchema = z.object({
  type: z.enum(CARD_FORMATS).optional(),
  // zod v4 makes z.unknown() keys required — .optional() keeps content omitted-able
  content: z.unknown().optional(),
  tags: z.array(z.string()).optional(),
  source: z.string().nullable().optional(),
  suspended: z.boolean().optional(),
  deckId: z.number().int().positive().optional(),
  buryUntil: z.string().nullable().optional(),
  skillId: z.number().int().positive().nullable().optional(),
})

function parseId(id: string): number {
  const cardId = Number(id)
  if (!Number.isInteger(cardId) || cardId <= 0) throw new ApiError(400, 'invalid id')
  return cardId
}

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const [card] = await db
    .select()
    .from(cards)
    .where(eq(cards.id, Number(id)))
    .limit(1)
  if (!card) return Response.json({ error: 'not found' }, { status: 404 })
  // The id in the path names the card, not a workspace: a key's pin has nothing to compare here.
  requireCardInCallerWorkspace(principal, card.deckId)
  return Response.json({ card })
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const cardId = parseId(id)
  const body = await readJson(req, patchCardSchema)
  if (body.deckId !== undefined) requireDeckInWorkspace(body.deckId, principal.workspaceId)
  const [existing] = await db.select().from(cards).where(eq(cards.id, cardId)).limit(1)
  if (!existing) return Response.json({ error: 'not found' }, { status: 404 })
  requireCardInCallerWorkspace(principal, existing.deckId)

  const nextType = body.type ?? existing.type
  let nextContent = existing.content
  if (body.content !== undefined) {
    const validated = validateCardContent(nextType, body.content)
    if (!validated.ok) {
      return Response.json({ error: 'invalid content', issues: validated.errors }, { status: 400 })
    }
    nextContent = validated.data
  }

  // Every real content edit keeps the version it replaces (spec 10.106 CVH-001.1).
  if (
    contentChanged(
      { content: existing.content, type: existing.type },
      { content: nextContent, type: nextType },
    )
  ) {
    recordCardVersion({
      cardId,
      content: existing.content,
      format: existing.type,
      source: 'edit',
      author: null,
    })
  }

  const [card] = await db
    .update(cards)
    .set({
      type: nextType,
      content: nextContent,
      tags: body.tags ?? existing.tags,
      source: body.source !== undefined ? body.source : existing.source,
      suspended: body.suspended ?? existing.suspended,
      deckId: body.deckId ?? existing.deckId,
      buryUntil: body.buryUntil !== undefined ? body.buryUntil : existing.buryUntil,
      skillId: body.skillId !== undefined ? body.skillId : existing.skillId,
    })
    .where(eq(cards.id, cardId))
    .returning()

  // re-lint edited content against same-deck siblings
  const siblings = await db
    .select()
    .from(cards)
    .where(and(eq(cards.deckId, card!.deckId), ne(cards.id, cardId)))
    .limit(100)
  const lint: LintResult[] = lintCard(
    {
      id: card!.id,
      deckId: card!.deckId,
      type: card!.type,
      content: card!.content,
      source: card!.source,
      tags: card!.tags,
    },
    siblings,
  )
  return Response.json({ ok: true, card, lint })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await ctx.params
  const cardId = parseId(id)
  const [existing] = await db.select().from(cards).where(eq(cards.id, cardId)).limit(1)
  if (existing) requireCardInCallerWorkspace(principal, existing.deckId)
  // A note bullet prints the card it became; the card is going, so the bullet stops naming it in
  // the same transaction. The column is not a foreign key, so nothing else would clear it.
  withTransaction((tx) => {
    clearNoteBulletCardLinksForCards(tx, [cardId])
    tx.delete(cards).where(eq(cards.id, cardId)).run()
  })
  if (existing) {
    const { computeRecordNaturalKey } = await import('@learning-hub/db/sync')
    const { recordDeletionTombstone } = await import('@learning-hub/db/repos/sync-meta')
    const nk = computeRecordNaturalKey('cards', {
      deck_id: existing.deckId,
      source_key: existing.sourceKey,
      type: existing.type,
      content: JSON.stringify(existing.content),
    })
    if (nk) recordDeletionTombstone('cards', nk)
  }
  return Response.json({ ok: true })
})
