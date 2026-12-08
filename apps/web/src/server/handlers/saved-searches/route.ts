/**
 * /api/saved-searches (spec 17.22, QRY-001 rule 6: saved searches sync; migration 229).
 *
 * GET    -> { searches: [{ name, query, createdAt }] }, oldest first.
 * POST   { name, query } -> { ok, search }. 400 with { error, code } when the core rules refuse the
 *        save (empty/too-long/duplicate/limit); `code` is the stable SavedSearchError tag so the
 *        client can localize without matching English text.
 *
 * A saved search stores the typed query string only, never results, so deleting one deletes no
 * captures. Validation lives in core `capture/saved-search` and is applied by the repository
 * against the stored rows, so route, UI and database can never disagree about the rules.
 *
 * Authorization: none here yet by design. The workspace `requirePrincipal` contract is landing
 * with the security lane; when it does it slots into `withRoute` once, and this route inherits it.
 * No caller-supplied identity is read or trusted anywhere in this handler.
 */
import { z } from 'zod'
import { resolveTagChips, tagFiltersOf } from '@learning-hub/core/search/tag-chips'
import * as savedSearchesRepo from '@learning-hub/db/repos/saved-searches'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { liveTagRegistry } from '@/lib/tag-registry'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const postSchema = z.object({
  name: z.string().max(200),
  query: z.string().max(400),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  // Additive: each search carries its tag chips so a saved filter whose tag was
  // deleted shows a warning chip instead of looking healthy (PGS-041 rule 6).
  const registry = liveTagRegistry()
  const searches = savedSearchesRepo.listSavedSearches().map((search) => ({
    ...search,
    tagChips: registry ? resolveTagChips(tagFiltersOf(search.query), registry) : [],
  }))
  return Response.json({ searches })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postSchema)
  const result = savedSearchesRepo.addSavedSearch(body)
  if (!result.ok) {
    return Response.json({ error: result.error, code: result.error }, { status: 400 })
  }
  return Response.json({ ok: true, search: result.search }, { status: 201 })
})
