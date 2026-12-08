/**
 * /api/capture/organize/stale (spec 17.53, RNW-001 and RNW-003).
 *
 * GET  ?days -> { days, items }: inbox items older than the threshold, oldest first, with their
 *      age in days. Accepted captures never appear; a deferred one appears only once its date has
 *      passed. Default 14 days, allowed 3 to 365; 400 for anything else.
 * POST { days } -> { ok, archived, ids }: archive exactly what the GET shows. Nothing is deleted;
 *      archived captures move to the archive list and restore through ../archive.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { normalizeStaleDays } from '@learning-hub/core/capture/organize-digest'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({ days: z.number().int() })

function daysFrom(url: string): number | null {
  const raw = new URL(url).searchParams.get('days')
  if (raw === null) return null
  const n = Number(raw)
  return Number.isInteger(n) ? n : -1
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const parsed = normalizeStaleDays(daysFrom(req.url) ?? 14)
  if (!parsed.ok) {
    return Response.json(
      { error: 'Days must be a whole number between 3 and 365.' },
      { status: 400 },
    )
  }
  return Response.json({ days: parsed.days, items: captureOrganizeRepo.listStale(parsed.days, principal) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { days: raw } = await readJson(req, postSchema)
  const parsed = normalizeStaleDays(raw)
  if (!parsed.ok) {
    return Response.json(
      { error: 'Days must be a whole number between 3 and 365.' },
      { status: 400 },
    )
  }
  const result = captureOrganizeRepo.archiveStale(parsed.days, principal)
  return Response.json({ ok: true, archived: result.count, ids: result.ids })
})
