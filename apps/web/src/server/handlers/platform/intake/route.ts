/**
 * /api/platform/intake (spec 25, PLAT-538, PLAT-545, PLAT-550, PLAT-553).
 *
 * The device-local record of what the platform layer set aside, and the import manifest that lets an
 * interrupted import resume per file.
 *
 * GET                        the newest log rows, totals by kind, outcome and reason, and the newest
 *                            unfinished import batch (the resume prompt reads it).
 * POST { action: 'log', kind, outcome, reason, platform?, count? }   one rejected, dropped, held or failed event.
 *      Reason is a short code. A link, a file name or any content is refused, so the log cannot leak.
 * POST { action: 'manifest', manifest }        save or replace one batch. The manifest is validated by the core parser.
 * POST { action: 'discard', batchId }          drop a batch the user chose not to resume (404 when unknown).
 * POST { action: 'clear-log' }                 empty the log.
 *
 * Every method needs an owner principal (requirePrincipal first): no credential is 401, a session of anyone but
 * the owner is 403. Every read and write is scoped to that principal's own rows, so a batch id or a clear
 * cannot reach another principal's log or batch. Nothing here reads or writes learning content, and both
 * tables are on the sync skip list.
 */
import { z } from 'zod'
import * as platformIntakeRepo from '@learning-hub/db/repos/platform-intake'
import { parseManifest } from '@learning-hub/core/platform-intake'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'platform.intake' } as const

const CAPABILITY = 'platform.intake'
const noStore = { 'cache-control': 'no-store' }

/** A reason code: lowercase words joined by underscores. Anything else is refused. */
const reasonSchema = z
  .string()
  .min(2)
  .max(48)
  .regex(/^[a-z][a-z0-9_]*$/, 'a short lowercase code, not a link or a name')

const platformSchema = z.enum(['web', 'android', 'ios', 'desktop'])

const postSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('log'),
    kind: z.enum(platformIntakeRepo.INTAKE_KINDS),
    outcome: z.enum(platformIntakeRepo.INTAKE_OUTCOMES),
    reason: reasonSchema,
    platform: platformSchema.optional(),
    count: z.number().int().min(1).max(100_000).optional(),
  }),
  z.object({ action: z.literal('manifest'), manifest: z.unknown() }),
  z.object({ action: z.literal('discard'), batchId: z.string().min(1).max(80) }),
  z.object({ action: z.literal('clear-log') }),
])

/** Manifests stay small: a batch past this many files is refused before it is stored. */
const MAX_MANIFEST_FILES = 5000
const MAX_MANIFEST_BYTES = 2 * 1024 * 1024

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: CAPABILITY })
  const rows = platformIntakeRepo.listIntakeEvents(principal.actorId, { limit: 50 })
  const events = rows.map((row) => ({
    at: row.at,
    kind: row.kind,
    outcome: row.outcome,
    reason: row.reason,
    platform: row.platform,
    count: row.count,
  }))
  const totals = platformIntakeRepo.intakeTotals(principal.actorId)
  const open = platformIntakeRepo.latestUnfinishedManifest(principal.actorId)
  const unfinished = open ? parseManifest(open.manifest) : null
  return Response.json(
    {
      ok: true,
      events,
      totals,
      unfinishedImport: unfinished
        ? {
            batchId: unfinished.batchId,
            startedAt: unfinished.startedAt,
            total: unfinished.files.length,
            pending: unfinished.files.filter((file) => file.status === 'pending').length,
          }
        : null,
    },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: CAPABILITY })
  const body = await readJson(req, postSchema)
  if (body.action === 'log') {
    platformIntakeRepo.recordIntakeEvent({
      ownerId: principal.actorId,
      kind: body.kind,
      outcome: body.outcome,
      reason: body.reason,
      platform: body.platform,
      count: body.count,
    })
    return Response.json({ ok: true }, { status: 201, headers: noStore })
  }
  if (body.action === 'manifest') {
    const text = JSON.stringify(body.manifest ?? null)
    const manifest = parseManifest(text)
    if (
      !manifest ||
      manifest.files.length > MAX_MANIFEST_FILES ||
      text.length > MAX_MANIFEST_BYTES
    ) {
      return Response.json({ ok: false, error: 'invalid import manifest' }, { status: 400 })
    }
    const saved = platformIntakeRepo.saveImportManifest(
      principal.actorId,
      manifest.batchId,
      text,
      manifest.startedAt,
      manifest.finished,
    )
    // A batch id belongs to the principal that opened it; another principal naming it is refused.
    if (!saved) return Response.json({ ok: false, error: 'no such import batch' }, { status: 404 })
    return Response.json({ ok: true }, { headers: noStore })
  }
  if (body.action === 'discard') {
    if (!platformIntakeRepo.discardImportManifest(principal.actorId, body.batchId)) {
      return Response.json({ ok: false, error: 'no such import batch' }, { status: 404 })
    }
    return Response.json({ ok: true }, { headers: noStore })
  }
  const removed = platformIntakeRepo.clearIntakeLog(principal.actorId)
  return Response.json({ ok: true, removed }, { headers: noStore })
})
