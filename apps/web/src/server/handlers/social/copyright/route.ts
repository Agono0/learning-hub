/**
 * /api/social/copyright: the licence an author states, the copyright report and its takedown (spec
 * SOC-504). A report waits for a person and is never decided automatically. A takedown hides the
 * item from the library and from new downloads and leaves local copies alone, because the app
 * cannot reach a copy on someone's device and does not pretend to.
 */
import { z } from 'zod'
import {
  copyrightQueue,
  fileCopyrightReport,
  itemState,
  licenceFor,
  recordPublish,
  respondToTakedown,
  restoreItem,
  takeDown,
} from '@learning-hub/db/repos/copyright'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { guardWrite, limitRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor', capability: 'marketplace.moderate' } as const

const alias = z.string().trim().min(1).max(60)
const itemId = z.string().trim().min(1).max(120)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('publish'),
    itemId,
    alias,
    rightsConfirmed: z.boolean(),
    licence: z.string().max(200).nullish(),
  }),
  z.object({
    action: z.literal('report'),
    itemId,
    guildId,
    alias,
    originalWork: z.string().trim().min(1).max(200),
    relationship: z.string().trim().min(1).max(200),
    body: z.string().max(1000).optional(),
  }),
  z.object({ action: z.literal('takedown'), reportId: z.string().min(1).max(64), alias }),
  z.object({ action: z.literal('restore'), reportId: z.string().min(1).max(64), alias }),
  z.object({
    action: z.literal('respond'),
    reportId: z.string().min(1).max(64),
    alias,
    body: z.string().trim().min(1).max(1000),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  rights_required: 400,
  licence_too_long: 400,
  original_work_required: 400,
  relationship_required: 400,
  body_too_long: 400,
  already_responded: 409,
  not_author: 403,
  not_taken_down: 409,
  publish_paused: 403,
}

function newId(prefix: string): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const item = (url.searchParams.get('itemId') ?? '').trim()
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req, 'marketplace.moderate')
  const state = item ? itemState(item) : null
  const queue = Number.isInteger(gid) && gid > 0 ? copyrightQueue(gid, Date.now()) : null
  return Response.json({
    ok: true,
    item: state ? { ...state, licence: licenceFor(item)?.licence ?? state.licence } : null,
    queue,
    alias: who || null,
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req, 'marketplace.moderate'), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )

  if (body.action === 'publish') {
    const refused = limitRefusal(body.alias, 'publish', now)
    if (refused) {
      return Response.json(
        { ok: false, error: refused.error, detail: refused.detail },
        { status: refused.status },
      )
    }

    const res = recordPublish(
      {
        itemId: body.itemId,
        author: body.alias,
        rightsConfirmed: body.rightsConfirmed,
        licence: body.licence ?? null,
        now,
      },
      undefined,
    )
    return res.ok ? Response.json({ ok: true }) : fail(res.error)
  }
  if (body.action === 'report') {
    const refused = guardWrite({ guildId: body.guildId, alias: body.alias, action: 'report' })
    if (refused) {
      return Response.json(
        { ok: false, error: refused.error, detail: refused.detail },
        { status: refused.status },
      )
    }

    const res = fileCopyrightReport(
      {
        id: newId('td'),
        itemId: body.itemId,
        guildId: body.guildId,
        reporter: body.alias,
        originalWork: body.originalWork,
        relationship: body.relationship,
        body: body.body,
      },
      now,
    )
    return res.ok ? Response.json({ ok: true, report: res.report }) : fail(res.error)
  }
  if (body.action === 'respond') {
    const res = respondToTakedown({ id: body.reportId, author: body.alias, body: body.body })
    return res.ok ? Response.json({ ok: true }) : fail(res.error)
  }
  const res =
    body.action === 'takedown'
      ? takeDown({ id: body.reportId, decidedBy: body.alias }, now)
      : restoreItem({ id: body.reportId, decidedBy: body.alias }, now)
  return res.ok ? Response.json({ ok: true, report: res.report }) : fail(res.error)
})
