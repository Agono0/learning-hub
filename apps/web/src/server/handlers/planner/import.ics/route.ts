/**
 * POST /api/planner/import.ics (spec 19.8 PLN-171).
 *
 * `{ ics, zone, apply? }` — a plan file and the zone its wall clocks are read in. Without `apply` the
 * answer is the preview: what would be added, updated, skipped or refused, and why each refusal
 * happened, computed against the blocks the plan holds today. With `apply: true` the same entries are
 * written in one transaction and the answer is what landed.
 *
 * The preview is the same list that would land: `planImportFromIcs` decides once, and applying only
 * writes what it decided. A second import of the same file is a no-op because every imported block
 * keeps the UID it came from (`planned_blocks.source_uid`), so the second pass finds each one and
 * either skips it or updates it in place.
 *
 * The file is data. Nothing in it is followed, fetched or executed; only its events are read.
 *
 * Access: requirePrincipal first. Imported titles are never logged.
 */
import { z } from 'zod'
import { planImportFromIcs } from '@learning-hub/core/planner/plan-import'
import { isValidZone } from '@learning-hub/core/time-prefs/zone'
import { applyPlanImport, listPlanImportExisting } from '@learning-hub/db/repos/planned-blocks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  ics: z.string().min(1),
  zone: z.string().min(1).max(64),
  apply: z.boolean().optional(),
})

/** A plan file is refused past 5 MB by the parser; the body gets room for that plus JSON escaping. */
const MAX_BODY_BYTES = 8 * 1024 * 1024

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema, { maxBytes: MAX_BODY_BYTES })
  if (!isValidZone(body.zone)) throw new ApiError(400, 'zone is not a time zone this app knows')

  // This seat's blocks only (#8209): the UID decides update-versus-add, so another seat's import of
  // the same file must not make this one think it already has the event.
  const existing = listPlanImportExisting({ seat: blockSeat(principal) })
  const result = planImportFromIcs(body.ics, { zone: body.zone, existing })
  if (!result.ok) {
    if (result.reason === 'too_large')
      throw new ApiError(413, 'the file is larger than this import accepts')
    if (result.reason === 'over_cap') {
      return Response.json(
        { ok: false, code: 'over_cap', total: result.total, cap: result.cap },
        { status: 413, headers: { 'cache-control': 'no-store' } },
      )
    }
    throw new ApiError(400, 'that text is not a calendar file')
  }

  if (!body.apply) {
    return Response.json(
      { ok: true, preview: result },
      { headers: { 'cache-control': 'no-store' } },
    )
  }

  const applied = applyPlanImport(
    result.entries.map((e) => ({
      uid: e.uid,
      day: e.day,
      startMinute: e.startMinute ?? 0,
      endMinute: (e.startMinute ?? 0) + (e.minutes ?? 0),
      minutes: e.minutes ?? 0,
      title: e.title,
      action: e.action,
    })),
    { zone: body.zone, seat: blockSeat(principal) },
  )
  return Response.json({ ok: true, applied }, { headers: { 'cache-control': 'no-store' } })
})
