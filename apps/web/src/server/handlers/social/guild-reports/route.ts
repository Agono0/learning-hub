/**
 * /api/social/guild-reports: report a message in a group, and let a leader or officer work the
 * queue (spec SOC-501 to 503). One report per person per item, severe reasons first, and the
 * reported person is never told who reported.
 */
import { z } from 'zod'
import {
  fileGuildReport,
  latestReportFor,
  moderationQueueFor,
  myReportFor,
  resolveGuildReport,
} from '@learning-hub/db/repos/guild-reports'
import { REPORT_REASONS } from '@learning-hub/core/groups'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { guardWrite } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('file'),
    guildId,
    alias,
    itemKey: z.string().trim().min(1).max(120),
    reason: z.enum(REPORT_REASONS),
    currentText: z.string().max(2000),
  }),
  z.object({
    action: z.literal('resolve'),
    alias,
    reportId: z.string().min(1).max(64),
    resolution: z.enum(['actioned', 'no_action', 'duplicate']),
    note: z.string().max(200).default(''),
    contentExists: z.boolean().default(true),
  }),
])

const STATUS: Record<string, number> = {
  no_guild: 404,
  not_found: 404,
  forbidden: 403,
  already_reported: 409,
  already_resolved: 409,
  bad_reason: 400,
  reason_required: 400,
}

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `gr_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  const itemKey = url.searchParams.get('itemKey')
  if (!Number.isInteger(gid) || gid <= 0 || !who) {
    return Response.json({ ok: false, error: 'pass guildId and alias' }, { status: 400 })
  }
  const queue = moderationQueueFor(gid, who)
  return Response.json({
    ok: true,
    queue,
    mine: itemKey ? myReportFor(who, itemKey) : latestReportFor(gid, who),
  })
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
    const refused = guardWrite({ guildId: body.guildId, alias: body.alias, action: 'report' })
    if (refused) {
      return Response.json(
        { ok: false, error: refused.error, detail: refused.detail },
        { status: refused.status },
      )
    }

    const res = fileGuildReport(
      {
        id: newId(),
        guildId: body.guildId,
        reporter: body.alias,
        itemKey: body.itemKey,
        reason: body.reason,
        currentText: body.currentText,
      },
      now,
    )
    return res.ok ? Response.json({ ok: true, reportId: res.report.id }) : fail(res.error)
  }
  const res = resolveGuildReport(
    body.reportId,
    body.alias,
    body.resolution,
    body.note,
    body.contentExists,
    now,
  )
  return res.ok ? Response.json({ ok: true, resolution: res.report.resolution }) : fail(res.error)
})
