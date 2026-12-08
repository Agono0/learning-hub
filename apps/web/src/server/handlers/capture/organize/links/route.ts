/**
 * /api/capture/organize/links (spec 17.57, PWR-001).
 *
 * POST { text, tags?, dryRun? } -> parse a pasted list (one link per line; bare URLs, markdown
 * links and text with a URL in it all count; `#` and `//` lines are comments) and create one
 * capture per link. Duplicates of what is already captured, of each other, and non-links are
 * skipped with their line number and reason. With `dryRun: true` nothing is created, so the page
 * can show the parse first (PWR-008). 201 with { created, skipped, ignored }.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { parseLinkList } from '@learning-hub/core/capture/organize-bulk'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({
  text: z.string().min(1).max(200000),
  tags: z.array(z.string().min(1).max(40)).max(20).default([]),
  dryRun: z.boolean().default(false),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { text, tags, dryRun } = await readJson(req, postSchema)
  const parsed = parseLinkList(text, captureOrganizeRepo.existingUrlKeys(principal))
  if (dryRun)
    return Response.json({
      create: parsed.create,
      skipped: parsed.skipped,
      ignored: parsed.ignored,
    })
  const created = captureOrganizeRepo.createLinkCaptures(parsed.create, tags, principal)
  return Response.json(
    { created, skipped: parsed.skipped, ignored: parsed.ignored },
    { status: 201 },
  )
})
