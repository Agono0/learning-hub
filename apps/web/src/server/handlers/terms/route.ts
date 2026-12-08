/**
 * The glossary (spec 18.57, TXM-001 to TXM-008).
 *
 * GET  /api/terms?workspaceId=&text=&courseId=&documentId=&tag=   the terms a reader may see, with
 *                                                                  TXM-008's filters and counts
 * GET  /api/terms?workspaceId=&view=course&courseId=                one course's glossary merged
 *                                                                  across its documents (TXM-004)
 * GET  /api/terms?workspaceId=&export=csv                           the glossary as a CSV file (TXM-007)
 * GET  /api/terms?workspaceId=&lookup=<word>&language=              one word looked up in the
 *                                                                  workspace's dictionary (TXM-003)
 * POST /api/terms?workspaceId= { action: ... }
 *   add     { term, definition?, documentId?, courseId?, tags?, anchor? }   add one term
 *   edit    { id, definition?, tags?, courseId?, anchor? }                  change its own fields
 *   delete  { id }                                                          drop it and its links
 *   link    { aId, bId }                                                    link two terms both ways
 *   unlink  { aId, bId }                                                    take that link back
 *   card    { ids }                                                         one review card per term,
 *                                                                          once (TXM-005)
 *   import  { csv, courseId?, documentId? }                                 a CSV file read back in
 *                                                                          (TXM-007)
 *
 * Every handler asks `requirePrincipal` first and then proves the caller holds a seat in the
 * workspace the request names, so a term list is never read across workspaces. The rules (one term
 * per folded spelling, a second add never overwriting a definition, deleting dropping links) live in
 * `@learning-hub/core/terms`; this handler only reads the workspace and writes back what changed.
 */
import { z } from 'zod'
import { findOrCreateDeck } from '@learning-hub/db/repos/cards'
import {
  addWorkspaceTerm,
  createCardsFromTerms,
  deleteWorkspaceTerm,
  editWorkspaceTerm,
  findTerms,
  getTerm,
  linkWorkspaceTerms,
  listTerms,
  unlinkWorkspaceTerms,
} from '@learning-hub/db/repos/terms'
import {
  csvToTerms,
  mergeCourseGlossary,
  planDictionaryLookup,
  termKey,
  termToCard,
  termsToCsv,
} from '@learning-hub/core/terms'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The deck a term's card lands in, so the reader finds every glossary card in one place. */
const GLOSSARY_DECK = 'Glossary'
const GLOSSARY_DECK_EMOJI = '\u{1F4D6}'

const WORKSPACE_ID = /^[0-9A-HJKMNP-TV-Z]{26}$/

const querySchema = z
  .object({
    workspaceId: z.string().regex(WORKSPACE_ID),
    text: z.string().max(200).optional(),
    courseId: z.string().max(128).optional(),
    documentId: z.string().max(128).optional(),
    tag: z.string().max(80).optional(),
    /** `course` answers TXM-004's merged course glossary instead of the flat list. */
    view: z.literal('course').optional(),
    /** `csv` answers TXM-007's export as a file. */
    export: z.literal('csv').optional(),
    /** TXM-003: the word a reader selected, looked up in the workspace's own dictionary. */
    lookup: z.string().max(120).optional(),
    language: z.string().max(16).optional(),
  })
  .strict()

const anchorSchema = z
  .object({
    start: z.number().int().min(0),
    end: z.number().int().min(0),
    quote: z.string().max(400).optional(),
  })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('add'),
      term: z.string().trim().min(1).max(120),
      definition: z.string().max(2000).optional(),
      documentId: z.string().max(128).nullable().optional(),
      courseId: z.string().max(128).nullable().optional(),
      tags: z.array(z.string().max(40)).max(20).optional(),
      anchor: anchorSchema.nullable().optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('edit'),
      id: z.string().min(1).max(80),
      term: z.string().trim().min(1).max(120).optional(),
      definition: z.string().max(2000).optional(),
      courseId: z.string().max(128).nullable().optional(),
      tags: z.array(z.string().max(40)).max(20).optional(),
      anchor: anchorSchema.nullable().optional(),
    })
    .strict(),
  z.object({ action: z.literal('delete'), id: z.string().min(1).max(80) }).strict(),
  z
    .object({
      action: z.literal('link'),
      aId: z.string().min(1).max(80),
      bId: z.string().min(1).max(80),
    })
    .strict(),
  z
    .object({
      action: z.literal('unlink'),
      aId: z.string().min(1).max(80),
      bId: z.string().min(1).max(80),
    })
    .strict(),
  // TXM-005: the reader picked one or more terms and asked for review cards.
  z
    .object({
      action: z.literal('card'),
      ids: z.array(z.string().min(1).max(80)).min(1).max(100),
    })
    .strict(),
  // TXM-007: a CSV file the reader chose, pasted in as text.
  z
    .object({
      action: z.literal('import'),
      csv: z.string().min(1).max(500_000),
      courseId: z.string().max(128).nullable().optional(),
      documentId: z.string().max(128).nullable().optional(),
    })
    .strict(),
])

function workspaceFor(req: Request, principal: ReturnType<typeof requirePrincipal>): string {
  const url = new URL(req.url)
  const workspaceId = url.searchParams.get('workspaceId') ?? ''
  if (!WORKSPACE_ID.test(workspaceId)) throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, workspaceId)
  return workspaceId
}

/*
 * Reading a glossary and writing to it are different acts, so the gate is named by the method that
 * asks for it: `content.read` for the GET, `content.edit` for the POST. One gate for both would have
 * to name the weaker of the two. It is named at the call site rather than inside a per-method helper,
 * because a gate two calls deep is a gate the route tables cannot see: `scripts/gen-key-route-policy.mjs`
 * reads the handler's own body one hop down, and `writeScope(req)` hid the capability behind a second
 * hop, so `POST /api/terms` was measured as a mutating method that reads nothing of the key's scopes
 * and `check-key-route-ratchet.mjs` refused it (the pair arrived against the baseline on main).
 */

export const GET = withRoute(async (req: Request) => {
  const workspaceId = workspaceFor(req, requirePrincipal(req, { capability: 'content.read' }))
  const query = readQuery(req, querySchema)
  const filter = {
    text: query.text,
    courseId: query.courseId,
    documentId: query.documentId,
    tag: query.tag,
  }

  // TXM-004: one course's glossary, merged across every document that names the course. The merge
  // rule (one entry per folded spelling, every source kept, two definitions reported as a conflict)
  // is the module's, so the handler only hands it the terms it already read.
  if (query.view === 'course') {
    if (!query.courseId) throw new ApiError(400, 'A courseId is required for the course glossary')
    const merged = mergeCourseGlossary(findTerms(workspaceId, { courseId: query.courseId }).items)
    return Response.json({
      courseId: query.courseId,
      entries: merged.entries,
      conflicts: merged.conflicts,
    })
  }

  // TXM-007: the glossary as CSV, so a round trip keeps every field.
  if (query.export === 'csv') {
    return new Response(termsToCsv(findTerms(workspaceId, filter).items), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="glossary.csv"',
      },
    })
  }

  // TXM-003: one word, looked up in the platform dictionary. The platform dictionary is this
  // workspace's own glossary: no paid service is called (rule 1), and a workspace with no terms
  // has no dictionary to answer from, which is the fallback message and never a blank panel.
  if (query.lookup !== undefined) {
    const plan = planDictionaryLookup(query.lookup, {
      language: query.language ?? 'en',
      available: listTerms(workspaceId).length > 0,
    })
    const wanted = termKey(plan.term)
    const matches =
      plan.status === 'lookup'
        ? findTerms(workspaceId, { text: plan.term }).items.filter(
            (term) => termKey(term.term) === wanted,
          )
        : []
    return Response.json({ plan, matches })
  }

  const result = findTerms(workspaceId, filter)
  return Response.json({
    terms: result.items,
    counts: result.counts,
    filtered: Boolean(query.text ?? query.courseId ?? query.documentId ?? query.tag),
  })
})

export const POST = withRoute(async (req: Request) => {
  const workspaceId = workspaceFor(req, requirePrincipal(req, { capability: 'content.edit' }))
  const input = await readJson(req, bodySchema)
  const now = new Date().toISOString()
  switch (input.action) {
    case 'add': {
      const result = addWorkspaceTerm({
        workspaceId,
        now,
        term: {
          term: input.term,
          definition: input.definition,
          documentId: input.documentId ?? null,
          courseId: input.courseId ?? null,
          tags: input.tags,
          anchor: input.anchor ?? null,
        },
      })
      return Response.json(
        { term: result.term, added: result.added },
        { status: result.added ? 201 : 200 },
      )
    }
    case 'edit': {
      const term = editWorkspaceTerm({
        workspaceId,
        id: input.id,
        now,
        patch: {
          term: input.term,
          definition: input.definition,
          courseId: input.courseId,
          tags: input.tags,
          anchor: input.anchor,
        },
      })
      if (!term) throw new ApiError(404, 'Term not found')
      return Response.json({ term, saved: true })
    }
    case 'delete': {
      const removed = deleteWorkspaceTerm({ workspaceId, id: input.id })
      if (!removed) throw new ApiError(404, 'Term not found')
      return Response.json({ removed: true })
    }
    case 'link': {
      const result = linkWorkspaceTerms({ workspaceId, aId: input.aId, bId: input.bId })
      if (!result.ok)
        throw new ApiError(422, 'Link refused', undefined, `terms.link.${result.reason}`)
      const a = getTerm(workspaceId, input.aId)
      const b = getTerm(workspaceId, input.bId)
      return Response.json({ a, b })
    }
    case 'unlink': {
      unlinkWorkspaceTerms({ workspaceId, aId: input.aId, bId: input.bId })
      return Response.json({
        a: getTerm(workspaceId, input.aId),
        b: getTerm(workspaceId, input.bId),
      })
    }
    case 'card': {
      // TXM-005. `termToCard` refuses a term with no definition, because a card that teaches
      // nothing is worse than no card; the refused ids come back so the reader is told which.
      // Terms are workspace-scoped, so the deck a term becomes a card in belongs to that workspace.
      const deck = findOrCreateDeck({ workspaceId }, GLOSSARY_DECK, { emoji: GLOSSARY_DECK_EMOJI })
      const items: { termId: string; front: string; back: string }[] = []
      const refused: string[] = []
      for (const id of input.ids) {
        const term = getTerm(workspaceId, id)
        const card = term ? termToCard(term) : null
        if (!card) {
          refused.push(id)
          continue
        }
        items.push({ termId: card.termId, front: card.front, back: card.back })
      }
      const outcome = createCardsFromTerms(deck.id, items)
      if (!outcome) throw new ApiError(500, 'The glossary deck could not be opened')
      return Response.json({
        deckId: deck.id,
        deckName: deck.name,
        created: outcome.created,
        skippedExisting: outcome.skippedExisting,
        skippedInvalid: [...refused, ...outcome.skippedInvalid],
      })
    }
    case 'import': {
      // TXM-007. The parse rule (BOM stripped, header row skipped, a row with no term reported with
      // its row number) is the module's; every parsed term then takes the same path as a typed one,
      // so a spelling already in the glossary keeps its definition instead of overwriting it.
      const parsed = csvToTerms(input.csv, now, {
        courseId: input.courseId ?? null,
        documentId: input.documentId ?? null,
      })
      let added = 0
      let existing = 0
      for (const term of parsed.terms) {
        const result = addWorkspaceTerm({
          workspaceId,
          now,
          term: {
            term: term.term,
            definition: term.definition,
            documentId: term.documentId,
            courseId: term.courseId,
            tags: term.tags,
            anchor: term.anchor,
          },
        })
        if (result.added) added += 1
        else existing += 1
      }
      return Response.json({
        rows: parsed.terms.length,
        added,
        existing,
        errors: parsed.errors,
      })
    }
  }
})
