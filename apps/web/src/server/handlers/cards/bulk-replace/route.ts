/**
 * /api/cards/bulk-replace — find and replace across the cards the browser is showing (spec 10.99).
 *
 * The find string is literal. The first call without `confirm` is the preview: the match count, the
 * first few before-and-after pairs and the refused cards. The call with `confirm: true` runs the same
 * plan in one transaction and answers the journal id the undo takes, so a hundred-card replacement is
 * one reversible step. Nothing but the stated text field changes: no scheduling column, no tags, no
 * note. Media and generated fields are refused, and a match that would rewrite a cloze marker is
 * refused with the card listed.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { planReplace, replaceLogLine, writeField } from '@learning-hub/core/cards/find-replace'
import { applyCardReplace, cardsForReplace } from '@learning-hub/db/repos/card-replace'
import { recordCardVersion } from '@learning-hub/db/repos/card-versions'
import { recordDeckChange } from '@learning-hub/db/repos/deck-change-log'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const replaceSchema = z
  .object({
    /** The browser's own selection: one deck, or everything visible when omitted (FNR-002). */
    deckId: z.number().int().positive().nullable().optional(),
    field: z.string().min(1).max(40),
    find: z.string().min(1).max(200),
    replace: z.string().max(200),
    caseSensitive: z.boolean().optional(),
    normalizeArabic: z.boolean().optional(),
    confirm: z.boolean().optional(),
    limit: z.number().int().positive().max(2000).optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, replaceSchema)
  // A named deck is the caller's, or the run is refused: this replaces the cards of that deck (#2421).
  if (body.deckId !== undefined && body.deckId !== null)
    requireDeckInWorkspace(body.deckId, principal.workspaceId)
  const cards = cardsForReplace({ deckId: body.deckId ?? null, limit: body.limit })
  const plan = planReplace(cards, {
    field: body.field,
    find: body.find,
    replace: body.replace,
    caseSensitive: body.caseSensitive ?? true,
    normalizeArabic: body.normalizeArabic ?? false,
  })
  if (!plan.ok) throw new ApiError(422, plan.refusal ?? 'invalid', undefined, plan.refusal)

  const preview = {
    ok: true,
    field: plan.field,
    count: plan.count,
    sample: plan.matches.slice(0, 5),
    refused: plan.refused,
    scope: body.deckId ? 'deck' : 'visible',
  }
  if (!body.confirm) return Response.json({ ...preview, ran: false })

  const logLine = replaceLogLine({
    field: plan.field,
    count: plan.count,
    findLength: body.find.length,
    replaceLength: body.replace.length,
  })
  const entries = plan.matches.map((match) => {
    const content = cards.find((card) => card.id === match.cardId)?.content ?? {}
    return {
      cardId: match.cardId,
      field: plan.field,
      before: writeField(content, plan.field, match.before),
      after: writeField(content, plan.field, match.after),
    }
  })
  // One version per changed card, attributed to the bulk run (spec 10.106 CVH-001.5): the history
  // says "changed by find-and-replace on <date>" instead of pretending a person retyped forty cards.
  for (const card of cards) {
    if (!plan.matches.some((match) => match.cardId === card.id)) continue
    recordCardVersion({
      cardId: card.id,
      content: card.content,
      format: card.type ?? 'basic',
      source: 'bulk',
      author: null,
    })
  }

  const undoId = applyCardReplace({ field: plan.field, logLine, entries })
  // One line for the run, not one per card (spec 10.52 CHS-001 rule 1: a bulk edit is a change to
  // the deck's shape). Only a deck-scoped run can name a deck; a visible-scope run spans decks.
  if (body.deckId) {
    recordDeckChange({
      deckId: body.deckId,
      kind: 'bulk-edit',
      facts: { count: plan.count },
    })
  }
  return Response.json({ ...preview, ran: true, undoId, logLine })
})
