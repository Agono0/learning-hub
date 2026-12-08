/**
 * /api/capture/sources (spec 17.29, REF-001).
 *
 * GET  ?sort=author|year|title&dir=asc|desc&q=&dupes=1 -> { sources, duplicates? }: the source
 *      library, sorted and searched through the core. `dupes=1` adds the duplicate groups (same
 *      URL key or same title+author+year) for the merge prompt.
 * POST -> 201 { ok, source }: add a source. 400 with the plain-language problems when validation
 *        refuses (no title, bad year, URL, DOI or ISBN check digit).
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import {
  findCaptureDuplicates,
  searchSources,
  sortSources,
} from '@learning-hub/core/capture/sources'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['capture.read', 'capture.rules'],
} as const

const sourceSchema = z.object({
  kind: z.enum(['web', 'book', 'article', 'document']),
  title: z.string().min(1).max(400),
  authors: z.array(z.string().max(200)).max(50).default([]),
  year: z.number().int().min(0).max(9999).nullable().default(null),
  url: z.string().max(2000).nullable().default(null),
  publisher: z.string().max(200).nullable().default(null),
  container: z.string().max(200).nullable().default(null),
  doi: z.string().max(200).nullable().default(null),
  isbn: z.string().max(20).nullable().default(null),
  pages: z.string().max(40).nullable().default(null),
  captureIds: z.array(z.number().int().positive()).max(500).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.read' })
  const p = new URL(req.url).searchParams
  let sources = captureOrganizeRepo.listSources()
  const q = p.get('q')
  if (q) sources = searchSources(sources, q)
  const sort = p.get('sort')
  if (sort === 'author' || sort === 'year' || sort === 'title') {
    sources = sortSources(sources, sort, p.get('dir') === 'desc' ? 'desc' : 'asc')
  }
  const body: Record<string, unknown> = { sources }
  if (p.get('dupes') === '1')
    body.duplicates = findCaptureDuplicates(captureOrganizeRepo.listSources())
  return Response.json(body)
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const input = await readJson(req, sourceSchema)
  const result = captureOrganizeRepo.addSource(input)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, source: result.value }, { status: 201 })
})
