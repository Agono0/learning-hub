import { z } from 'zod'
import {
  createCommitment,
  deleteCommitment,
  listCommitments,
  previewCommitmentAdjudications,
  updateCommitment,
} from '@learning-hub/db/repos/commitments'
import { readJson, tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

/** GET /api/commitments?tzOffset=N — contracts + this week's honest report. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const tz = tzOffsetFromQuery(req)
  // A read never writes: the adjudication is computed for display and left
  // unpersisted. POST /api/commitments/adjudicate is the only writer.
  const adjudications = previewCommitmentAdjudications({ tzOffset: tz })
  const result = listCommitments({ tzOffset: tz })
  return Response.json({ ...result, adjudications })
})

const createCommitmentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(
      3,
      'title, metric (reviews|focus_minutes|lessons) and a positive integer threshold are required',
    ),
  metric: z.enum(['reviews', 'focus_minutes', 'lessons'], {
    message:
      'title, metric (reviews|focus_minutes|lessons) and a positive integer threshold are required',
  }),
  threshold: z
    .number()
    .int()
    .positive(
      'title, metric (reviews|focus_minutes|lessons) and a positive integer threshold are required',
    ),
  stakes: z.string().optional(),
  endsAt: z.string().optional(),
})

/** POST /api/commitments { title, metric, threshold, stakes?, endsAt? } */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createCommitmentSchema)
  const row = createCommitment({
    title: body.title,
    metric: body.metric,
    threshold: body.threshold,
    stakes: body.stakes,
    endsAt: body.endsAt,
  }, { ownerId: principal.actorId })
  return Response.json({ commitment: row }, { status: 201 })
})

const patchCommitmentSchema = z.object({
  title: z.string().optional(),
  metric: z.enum(['reviews', 'focus_minutes', 'lessons']).optional(),
  threshold: z.number().int().positive().optional(),
  stakes: z.string().nullable().optional(),
  status: z.enum(['active', 'kept', 'broken', 'cancelled']).optional(),
  endsAt: z.string().nullable().optional(),
})

/** PATCH /api/commitments?id=N { title?, metric?, threshold?, stakes?, status?, endsAt? } */
export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const id = Number.parseInt(new URL(req.url).searchParams.get('id') ?? '', 10)
  if (!Number.isInteger(id))
    return Response.json({ error: 'id query param required' }, { status: 400 })

  const body = await readJson(req, patchCommitmentSchema)
  // The id comes from the query, so the capability says nothing about this commitment (#7839).
  const row = updateCommitment(id, body, {
    ownerId: principal.actorId,
    includeUnowned: principal.workspaceId === null,
  })
  if (!row) return Response.json({ error: 'Commitment not found' }, { status: 404 })

  return Response.json({ commitment: row })
})

/** DELETE /api/commitments?id=N */
export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const id = Number.parseInt(new URL(req.url).searchParams.get('id') ?? '', 10)
  if (!Number.isInteger(id))
    return Response.json({ error: 'id query param required' }, { status: 400 })
  // Same rule as PATCH (#7839): the row has to be the caller's, and a row with no owner is the
  // install's own, which only a caller with no workspace seat may delete.
  deleteCommitment(id, {
    ownerId: principal.actorId,
    includeUnowned: principal.workspaceId === null,
  })
  return Response.json({ ok: true })
})
