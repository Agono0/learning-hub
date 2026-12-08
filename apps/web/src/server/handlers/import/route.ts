/**
 * /api/import — create a deck + its cards from an Anki export or our JSON.
 *
 * Body: { kind: 'apkg' | 'txt' | 'json', payload: string, deckName?: string }
 * - 'apkg': base64-encoded .apkg (ZIP + legacy SQLite). Capped at 50MB of base64.
 * - 'txt':  Anki plain-text export (TSV with #separator/#html headers).
 * - 'json': our own deck JSON schema (from /api/export?format=json).
 *
 * Always creates a NEW deck (name gets an "(import N)" suffix on collision) and
 * its cards; invalid card contents are skipped and reported, never half-inserted.
 */
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { recordDeckChange } from '@learning-hub/db/repos/deck-change-log'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import { parseAnkiTxt } from '@learning-hub/core/anki'
import { parseHubDeckJson } from '@learning-hub/core/anki-export'
import { validateCardContent } from '@learning-hub/core/cards'
import { type CardContent, type CardFormat } from '@learning-hub/core/types'
import { collectRejections, type RejectedCardInput } from '@learning-hub/core/import/rejections'
import { findDuplicates } from '@learning-hub/core/import/duplicates'
import { previewSamples } from '@learning-hub/core/import/preview'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sameDeckWorkspace } from '@/server/deck-scope'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

/** The .apkg payload is base64 — capped at 50MB per the import contract. */
const MAX_APKG_BASE64_CHARS = 50 * 1024 * 1024
/** JSON body cap for this route: the base64 payload plus a little for the other fields. */
const MAX_IMPORT_BODY_BYTES = MAX_APKG_BASE64_CHARS + 64 * 1024
/** Plain-text/JSON payloads — 10MB is far beyond any real text export. */
const MAX_TEXT_CHARS = 10 * 1024 * 1024
/** Cards per bulk INSERT (stays far below SQLite's bound-parameter limit). */
const INSERT_CHUNK = 50

const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/

const importSchema = z.object({
  kind: z.enum(['apkg', 'txt', 'json']),
  payload: z.string().min(1, 'payload required'),
  deckName: z.string().trim().min(1).max(200).optional(),
  /** IRS-003: parse and validate, then report, without writing a deck or a card. */
  dryRun: z.boolean().optional(),
})

/** Normalized card ready for insertion (validated). */
interface ImportableCard {
  type: CardFormat
  content: CardContent
  tags: string[]
}

interface ParsedImport {
  name: string
  cards: { type: CardFormat; content: CardContent; tags: string[] }[]
  skippedModels: string[]
  source: string
  /**
   * Cards the parser itself refused, with the validator's reasons. Only the JSON path can report
   * these: `parseHubDeckJson` validates inside the parser, so a card it drops never reaches this
   * route's own per-card loop (IRS-001 rule 8).
   */
  invalidCards?: { index: number; errors: string[]; issues?: { code?: string; path?: string }[] }[]
}

/** Decode + parse the payload into a ParsedImport (throws ApiError on bad input). */
async function parsePayload(kind: 'apkg' | 'txt' | 'json', payload: string): Promise<ParsedImport> {
  if (kind === 'apkg') {
    if (payload.length > MAX_APKG_BASE64_CHARS) {
      throw new ApiError(413, 'apkg payload exceeds the 50MB base64 limit')
    }
    const clean = payload.trim()
    if (!BASE64_RE.test(clean)) throw new ApiError(400, 'apkg payload must be a base64 string')
    const bytes = Buffer.from(clean, 'base64')
    if (bytes.length === 0) throw new ApiError(400, 'apkg payload decodes to empty bytes')
    try {
      // Lazy module boundary: @learning-hub/core/anki statically imports
      // better-sqlite3, so parseApkg must stay out of the route's static graph.
      const { parseApkg } = await import('@learning-hub/core/anki')
      const deck = await parseApkg(bytes)
      return {
        name: deck.name,
        skippedModels: deck.skippedModels,
        source: 'anki-import',
        cards: deck.cards.map((c) => ({ type: c.format, content: c.content, tags: c.tags })),
      }
    } catch (err) {
      throw new ApiError(400, err instanceof Error ? err.message : 'could not parse .apkg file')
    }
  }

  if (payload.length > MAX_TEXT_CHARS) {
    throw new ApiError(413, `${kind} payload exceeds the 10MB limit`)
  }
  if (kind === 'txt') {
    const deck = parseAnkiTxt(payload)
    return {
      name: deck.name,
      skippedModels: deck.skippedModels,
      source: 'anki-import',
      cards: deck.cards.map((c) => ({ type: c.format, content: c.content, tags: c.tags })),
    }
  }
  try {
    const deck = parseHubDeckJson(payload)
    return {
      name: deck.name,
      skippedModels: [],
      source: 'json-import',
      cards: deck.cards,
      // The cards the JSON parser refused, with the validator's reasons, so the response can say why
      // (IRS-001 rule 8). Without this the JSON path reported a count and nothing else.
      invalidCards: deck.invalidCards,
    }
  } catch (err) {
    throw new ApiError(400, err instanceof Error ? err.message : 'invalid deck JSON')
  }
}

/** First unused "name", appending "(import 2)", "(import 3)"… on collisions. */
async function uniqueDeckName(base: string, workspaceId: string | null): Promise<string> {
  let candidate = base
  for (let n = 2; ; n++) {
    const [existing] = await db
      .select({ id: decks.id })
      .from(decks)
      .where(and(eq(decks.name, candidate), sameDeckWorkspace(workspaceId)))
      .limit(1)
    if (!existing) return candidate
    candidate = `${base} (import ${n})`
  }
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, importSchema, { maxBytes: MAX_IMPORT_BODY_BYTES })
  const parsed = await parsePayload(body.kind, body.payload)

  // Per-format content validation — invalid rows are skipped, not inserted.
  const valid: ImportableCard[] = []
  // Why cards were refused, in file order, so the learner can fix the file instead of guessing
  // (IRS-001 rule 8). The position is 1-based and counts every card in the file, imported or not.
  const rejected: RejectedCardInput[] = []
  for (const [position, card] of parsed.cards.entries()) {
    const validated = validateCardContent(card.type, card.content)
    if (!validated.ok) {
      rejected.push({ index: position + 1, errors: validated.errors, issues: validated.issues })
      continue
    }
    valid.push({ type: card.type, content: validated.data, tags: card.tags })
  }
  // The JSON path validates inside `parseHubDeckJson`, before this loop ever sees the card, so its
  // refusals arrive as `invalidCards` with their reasons. Merge both sources and keep file order, so a
  // JSON import reports the same thing a text import does (IRS-001 rule 8).
  const jsonRejected: RejectedCardInput[] =
    'invalidCards' in parsed && Array.isArray(parsed.invalidCards) ? parsed.invalidCards : []
  const rejectionReport = collectRejections(
    [...jsonRejected, ...rejected].sort((a, b) => a.index - b.index),
  )

  // Cards the file listed more than once: kept, because an import must not quietly drop a card the
  // learner wrote, but reported so a deck that asks the same thing twice is not a surprise
  // (IRS-001 rule 2). Positions here count the imported cards, which is where the learner will look.
  const duplicateReport = findDuplicates(valid)

  const deckName = await uniqueDeckName(body.deckName ?? parsed.name, principal.workspaceId)

  // IRS-003: a dry run answers with what the real import would do and stops here. Everything above is
  // read-only — parsing, validation, the name check — so the counts and the name are the ones the real
  // import would produce, and `uniqueDeckName` reserves nothing (it only reads the names in use).
  if (body.dryRun === true) {
    return Response.json({
      ok: true,
      dryRun: true,
      deckName,
      wouldImport: valid.length,
      wouldReject: rejectionReport.total,
      ...(rejectionReport.total > 0
        ? { rejections: rejectionReport.reasons, rejectionsTruncated: rejectionReport.truncated }
        : {}),
      ...(duplicateReport.total > 0
        ? {
            duplicateCards: duplicateReport.total,
            duplicates: duplicateReport.reports,
            duplicatesTruncated: duplicateReport.truncated,
          }
        : {}),
      samples: previewSamples(valid),
      skippedModels: parsed.skippedModels,
    })
  }

  const due = new Date().toISOString()

  const result = withTransaction((tx) => {
    // sync better-sqlite3 driver: returning() needs an explicit .all() inside transactions
    const [deck] = tx
      .insert(decks)
      .values({
        workspaceId: principal.workspaceId,
        name: deckName,
        emoji: '📥',
        description: `Imported (${body.kind}) on ${due.slice(0, 10)}`,
      })
      .returning({ id: decks.id, workspaceId: decks.workspaceId })
      .all()
    for (let i = 0; i < valid.length; i += INSERT_CHUNK) {
      tx.insert(cards)
        .values(
          valid.slice(i, i + INSERT_CHUNK).map((c) => ({
            deckId: deck!.id,
            workspaceId: deck!.workspaceId,
            type: c.type,
            content: c.content,
            tags: c.tags,
            source: parsed.source,
            due,
          })),
        )
        .run()
    }
    return deck!.id
  })

  // The deck's own history (spec 10.52 CHS-003 rule 2): a deck made by an import opens with the
  // line that made it, never with a fabricated past.
  recordDeckChange({
    deckId: result,
    kind: 'import',
    facts: { count: valid.length, source: parsed.name || body.kind.toUpperCase() },
  })

  return Response.json(
    {
      ok: true,
      deckId: result,
      deckName,
      imported: valid.length,
      rejectedCards: rejectionReport.total,
      // The first 20 reasons and whether there were more (IRS-001 rule 8). Absent-when-empty keeps
      // the old response byte-identical for a clean import, which existing callers rely on.
      ...(rejectionReport.total > 0
        ? { rejections: rejectionReport.reasons, rejectionsTruncated: rejectionReport.truncated }
        : {}),
      ...(duplicateReport.total > 0
        ? {
            duplicateCards: duplicateReport.total,
            duplicates: duplicateReport.reports,
            duplicatesTruncated: duplicateReport.truncated,
          }
        : {}),
      skippedModels: parsed.skippedModels,
    },
    { status: 201 },
  )
})
