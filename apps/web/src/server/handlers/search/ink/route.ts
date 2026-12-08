/**
 * /api/search/ink: which handwriting may be searched, and the text recognized from it (SRCH-1, LSR-005).
 *
 * GET  -> { ok, owners: [{ ownerType, ownerId, pages, recognized, optedIn }], unrecognized }
 *         Every notebook with ink, and how many pages of the opted-in ones have no recognized text yet.
 * PUT  { ownerType, ownerId, enabled } -> { ok, enabled, deletedText }
 *         Opt a notebook in or out. Out deletes its recognized text and leaves the ink alone.
 * POST { ownerType, ownerId, pageNo, text, confidence, modelVersion }
 *         -> 200 { ok, replaced } | 409 { ok: false, reason: 'not-opted-in' } | 404 no such ink page
 *         | 422 empty text. This is the entry a recognizer (INK-1) writes through: the core rule refuses
 *         anything for a notebook the reader did not opt in, so no caller can index handwriting by accident.
 */
import { z } from 'zod'
import * as inkSearchRepo from '@learning-hub/db/repos/ink-search'
import { MAX_OWNER_ID, isInkOwnerType } from '@learning-hub/core/ink/page'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['ink.read', 'ink.write'],
} as const

const OWNER_ID_RE = /^[A-Za-z0-9_.:-]+$/
const noStore = { 'cache-control': 'no-store' }

const owner = z.object({
  ownerType: z.string().refine(isInkOwnerType, 'Invalid ink owner'),
  ownerId: z.string().min(1).max(MAX_OWNER_ID).regex(OWNER_ID_RE),
})
const putSchema = owner.extend({ enabled: z.boolean() })
const postSchema = owner.extend({
  pageNo: z.number().int().min(0).max(100000),
  text: z.string().max(100_000),
  confidence: z.number().min(0).max(1),
  modelVersion: z.string().min(1).max(64),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.inkRead })
  return Response.json(
    {
      ok: true,
      owners: inkSearchRepo.listInkOwners(),
      // This surface manages the opt-in itself, so it counts the install's own notebooks: it
      // returns counts, never recognized text.
      unrecognized: inkSearchRepo.inkPagesUnrecognized({ install: true }),
    },
    { headers: noStore },
  )
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.inkWrite })
  const result = inkSearchRepo.setInkSearchOptIn(await readJson(req, putSchema))
  return Response.json({ ok: true, ...result }, { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.inkWrite })
  const result = inkSearchRepo.saveRecognizedPage(await readJson(req, postSchema))
  if (result.ok) return Response.json({ ok: true, replaced: result.replaced }, { headers: noStore })
  const status = result.reason === 'no-such-page' ? 404 : result.reason === 'empty-text' ? 422 : 409
  return Response.json({ ok: false, reason: result.reason }, { status, headers: noStore })
})
