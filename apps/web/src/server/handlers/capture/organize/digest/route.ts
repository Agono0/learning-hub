/**
 * /api/capture/organize/digest (spec 17.55, DGS-001, DGS-002, DGS-005, DGS-007, DGS-008).
 *
 * GET ?period=daily|weekly&day=YYYY-MM-DD&tz=<minutes>&q=&tag=&format=markdown
 *   -> { digest } for the day, or the week containing it, grouped by course with source counts
 *      and top tags. `tz` is the client's offset in minutes so "today" is the user's day, not
 *      the server's. With `q` (and optionally `tag`) the response also carries `matches`: the
 *      captures in range whose text folds to the query, Arabic-aware (DGS-008). With
 *      `format=markdown` the digest comes back rendered for export, plain text a screen reader
 *      reads in order (DGS-005, DGS-007).
 */
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import {
  dailyDigest,
  digestToMarkdown,
  captureLocalDay,
  searchDigest,
  weeklyDigest,
} from '@learning-hub/core/capture/organize-digest'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const DAY = /^\d{4}-\d{2}-\d{2}$/

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const p = new URL(req.url).searchParams
  const tz = Number(p.get('tz') ?? '0')
  const tzOffset = Number.isFinite(tz) ? Math.trunc(tz) : 0
  const day = p.get('day') ?? captureLocalDay(new Date().toISOString(), tzOffset)
  if (!DAY.test(day)) {
    return Response.json({ error: 'Day must be YYYY-MM-DD.' }, { status: 400 })
  }
  const captures = captureOrganizeRepo.digestInput(principal)
  const digest =
    p.get('period') === 'weekly'
      ? weeklyDigest(captures, day, tzOffset)
      : dailyDigest(captures, day, tzOffset)
  if (p.get('format') === 'markdown') {
    return Response.json({ markdown: digestToMarkdown(digest) })
  }
  const q = p.get('q')
  const tag = p.get('tag') ?? undefined
  if (q !== null || tag !== undefined) {
    return Response.json({ digest, ...searchDigest(captures, digest, q ?? '', tag) })
  }
  return Response.json({ digest })
})
