/**
 * /api/social/reports: a report about a group, a room or a person's conduct (spec SOC-2101 to
 * SOC-2105). A report carries ids of attached messages and never their text, the reporter's note is
 * the only free text, filing returns a receipt that states what the reporter will not be told, a
 * report about a leader routes straight to moderation, and no group role may read a report.
 */
import { z } from 'zod'
import {
  closeSubjectReport,
  fileSubjectReport,
  readSubjectReport,
  reportsBy,
} from '@learning-hub/db/repos/subject-reports'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { limitRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('file'),
    alias,
    subjectKind: z.enum(['group', 'room', 'person']),
    subjectId: z.string().trim().min(1).max(120),
    category: z.string().trim().min(1).max(40),
    note: z.string().max(1000).optional(),
    attachments: z.array(z.string().min(1).max(64)).max(10).optional(),
    subjectRole: z.enum(['member', 'officer', 'leader']).optional(),
  }),
  z.object({
    action: z.literal('read'),
    alias,
    id: z.string().min(1).max(64),
    role: z.enum(['leader', 'officer', 'member', 'moderator']),
  }),
  z.object({
    action: z.literal('close'),
    alias,
    id: z.string().min(1).max(64),
    role: z.enum(['leader', 'officer', 'member', 'moderator']),
    state: z.enum(['needs_information', 'closed_with_action', 'closed_without_action']),
    reason: z.string().max(200).optional(),
  }),
])

const STATUS: Record<string, number> = {
  bad_subject: 400,
  bad_category: 400,
  too_many_attachments: 400,
  note_too_long: 400,
  too_many_open: 409,
  not_found: 404,
  not_moderator: 403,
}

export const GET = withRoute(async (req: Request) => {
  const who = await callerAlias(req)
  return Response.json({ ok: true, reports: reportsBy(who) })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )

  if (body.action === 'file') {
    const over = limitRefusal(body.alias, 'report', now)
    if (over) {
      return Response.json(
        { ok: false, error: over.error, detail: over.detail },
        { status: over.status },
      )
    }
    const res = fileSubjectReport(
      {
        reporter: body.alias,
        subjectKind: body.subjectKind,
        subjectId: body.subjectId,
        category: body.category,
        note: body.note,
        attachments: body.attachments,
        subjectRole: body.subjectRole,
      },
      now,
    )
    return res.ok
      ? Response.json({ ok: true, report: res.report, receipt: res.receipt, notice: res.notice })
      : fail(res.error)
  }
  if (body.action === 'read') {
    const res = readSubjectReport({ id: body.id, reader: body.alias, role: body.role }, now)
    return res.ok
      ? Response.json({ ok: true, report: res.report, reads: res.reads })
      : fail(res.error)
  }
  if (body.role !== 'moderator') return fail({ code: 'not_moderator' })
  const res = closeSubjectReport(
    { id: body.id, moderator: body.alias, state: body.state, reason: body.reason },
    now,
  )
  return res.ok ? Response.json({ ok: true, report: res.report }) : fail(res.error)
})
