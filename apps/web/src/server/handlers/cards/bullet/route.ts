/**
 * /api/cards/bullet — CONTRACT with the notes page — the notes page posts here.
 * Turns a note bullet into a card (RemNote pattern) and links bullet→card.
 *
 * Body: { noteId, bulletId, content, deckId, format? }
 * The card content is derived from the bullet text itself (syncBulletCard:
 * cloze markers → cloze, Q:/A: or :: / | separators → basic), so editing the
 * bullet and re-posting regenerates the card. Response: { ok, card, lint }.
 */
import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { linkNoteBulletCard } from '@learning-hub/db/repos/notes'
import { cards, decks, noteBullets } from '@learning-hub/db/schema/01-content'
import { lintCard, type LintResult } from '@learning-hub/core/linter'
import { syncBulletCard, validateCardContent } from '@learning-hub/core/cards'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inCallerWorkspace, requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  // The deck the card is written into is checked with requireDeckInWorkspace, a workspace gate.
  scope: 'workspace-member',
  capability: 'content.create',
} as const

const bulletCardSchema = z.object({
  noteId: z.number().int().positive('noteId required'),
  bulletId: z.number().int().positive('bulletId required'),
  deckId: z.number().int().positive('deckId required'),
  content: z.string().trim().min(1, 'content required'),
  format: z.string().optional(), // accepted for contract compatibility; content shape wins
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, bulletCardSchema)

  // Both ids come from the body (#2421): the deck the card is written into, and the bullet whose
  // text becomes the card. A bullet in another workspace would be read and its card rewritten, so
  // the lookup carries the caller's workspace rather than trusting the id.
  requireDeckInWorkspace(body.deckId, principal.workspaceId)
  const [bullet] = await db
    .select()
    .from(noteBullets)
    .where(
      and(
        eq(noteBullets.id, body.bulletId),
        inCallerWorkspace(noteBullets.workspaceId, principal.workspaceId),
      ),
    )
    .limit(1)
  if (!bullet) return Response.json({ error: 'bullet not found' }, { status: 404 })

  // Derive format+content from the bullet text; the existing card (if any) is
  // regenerated rather than duplicated.
  const derived = syncBulletCard(body.content, 0)
  const type = derived.type
  const validated = validateCardContent(type, derived.content)
  if (!validated.ok) {
    return Response.json(
      { error: 'invalid derived content', issues: validated.errors },
      { status: 400 },
    )
  }

  let card: typeof cards.$inferSelect | undefined
  if (bullet.cardId) {
    ;[card] = await db
      .update(cards)
      .set({ type, content: validated.data })
      .where(eq(cards.id, bullet.cardId))
      .returning()
  }
  if (!card) {
    // The card's workspace is its deck's, the same rule the repo applies in `addBasicCard`. The
    // deck is read here rather than assumed from the body: `body.deckId` says which deck, not which
    // workspace, and an unknown deck still reaches the insert's foreign key exactly as before.
    const deck = db
      .select({ workspaceId: decks.workspaceId })
      .from(decks)
      .where(eq(decks.id, body.deckId))
      .get()
    ;[card] = await db
      .insert(cards)
      .values({
        deckId: body.deckId,
        workspaceId: deck?.workspaceId ?? null,
        noteId: body.noteId,
        bulletId: body.bulletId,
        type,
        content: validated.data,
        source: 'note-bullet',
        due: new Date().toISOString(),
      })
      .returning()
  }

  linkNoteBulletCard(body.bulletId, card!.id, { scope: { workspaceId: principal.workspaceId } })

  const siblings = await db
    .select()
    .from(cards)
    .where(and(eq(cards.deckId, body.deckId), ne(cards.id, card!.id)))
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

  return Response.json({ ok: true, card, lint }, { status: 201 })
})
