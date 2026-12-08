/**
 * /api/journal/privacy (spec 33.05 JRA-503): whether journal text may appear in search.
 *
 * GET   { searchEnabled, noticeSeen }. Search is OFF until the owner turns it on.
 * POST  { searchEnabled?: boolean, noticeSeen?: boolean }, at least one field. Returns the new state.
 *
 * Both methods call requirePrincipal first and need the owner (or a key scoped to `journal.privacy`).
 * While search is off, journal text is left out of global search, the embedding index and MCP search.
 */
import { z } from 'zod'
import * as journalPrivacyRepo from '@learning-hub/db/repos/journal-privacy'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'journal.privacy' } as const

const PRIVACY_CAPABILITY = 'journal.privacy'

const noStore = { 'cache-control': 'no-store' }

const postSchema = z
  .object({
    searchEnabled: z.boolean().optional(),
    noticeSeen: z.boolean().optional(),
  })
  .refine((b) => b.searchEnabled !== undefined || b.noticeSeen !== undefined, {
    message: 'Send searchEnabled or noticeSeen.',
  })

function view(p: journalPrivacyRepo.JournalPrivacy) {
  return { searchEnabled: p.searchEnabled, noticeSeen: p.noticeSeen }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: PRIVACY_CAPABILITY })
  return Response.json(
    { ok: true, ...view(journalPrivacyRepo.getJournalPrivacy()) },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: PRIVACY_CAPABILITY })
  const body = await readJson(req, postSchema)
  const next = journalPrivacyRepo.updateJournalPrivacy(body)
  return Response.json({ ok: true, ...view(next) }, { headers: noStore })
})
