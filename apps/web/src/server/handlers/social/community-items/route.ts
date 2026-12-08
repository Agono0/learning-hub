/**
 * /api/social/community-items: the shared library (spec SOC-701, SOC-702). Sharing is opt in and
 * needs the rights line, the item keeps a snapshot so a later edit to the author's copy changes
 * nothing until an update is pushed, unsharing takes the item out of search and leaves copies
 * already taken alone. Only a listed item appears in the library, and a review records its
 * decision, its path and a reason. There is no price anywhere.
 */
import { z } from 'zod'
import { copyItem, copiesOf, setCreditVisible } from '@learning-hub/db/repos/community-copies'
import {
  itemFor,
  listedItems,
  pushUpdate,
  reviewItem,
  reviewQueue,
  shareItem,
  unshareItem,
} from '@learning-hub/db/repos/community-items'
import {
  closeReport,
  fileReport,
  openReports,
  reportsForItem,
} from '@learning-hub/db/repos/community-reports'
import { canReadLog } from '@learning-hub/db/repos/moderation-log'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { guardWrite, limitRefusal, suspensionRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const itemId = z.string().trim().min(1).max(120)
const guildId = z.number().int().positive()
const card = z.object({
  prompt: z.string().max(400),
  answer: z.string().max(400),
  note: z.string().max(400).optional(),
})

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('share'),
    guildId,
    alias,
    kind: z.string().trim().min(1).max(20),
    language: z.string().trim().min(1).max(20),
    licenceLine: z.string().max(200).nullish(),
    // What the person publishing called it, and the item's own version. Both optional so an older
    // client keeps working; the read side states a fallback for a row that has neither.
    title: z.string().trim().max(120).nullish(),
    version: z.number().int().min(1).max(1_000_000).nullish(),
    rightsConfirmed: z.boolean(),
    cards: z.array(card).min(1).max(200),
    authorIsNew: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('update'),
    guildId,
    alias,
    id: itemId,
    cards: z.array(card).min(1),
    title: z.string().trim().max(120).nullish(),
    version: z.number().int().min(1).max(1_000_000).nullish(),
  }),
  z.object({ action: z.literal('unshare'), alias, id: itemId }),
  z.object({
    action: z.literal('copy'),
    guildId,
    alias,
    id: itemId,
    deckId: z.string().trim().min(1).max(120),
  }),
  z.object({ action: z.literal('credit'), alias, id: itemId, visible: z.boolean() }),
  z.object({
    action: z.literal('report'),
    guildId,
    alias,
    id: itemId,
    reason: z.string().trim().min(1).max(40),
    note: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal('report_outcome'),
    guildId,
    alias,
    reportId: z.string().min(1).max(64),
    outcome: z.enum(['unfounded', 'upheld']),
  }),
  z.object({
    action: z.literal('review'),
    guildId,
    alias,
    id: itemId,
    decision: z.enum(['list', 'changes', 'reject']),
    reason: z.string().trim().min(1).max(40),
    note: z.string().max(400).optional(),
  }),
])

/** A person's own library holds 500 copies; the copy counts here, never against the author. */
const LIBRARY_LIMIT = 500

const STATUS: Record<string, number> = {
  not_found: 404,
  not_author: 403,
  not_moderator: 403,
  self_review: 403,
  rights_required: 400,
  bad_kind: 400,
  bad_reason: 400,
  no_cards: 400,
  no_answer: 400,
  blocked_card: 422,
  not_reviewable: 409,
  not_listed: 409,
  not_copier: 403,
  library_full: 409,
  note_required: 400,
  too_many_unfounded: 429,
  already_closed: 409,
}

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `ci_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  const id = (url.searchParams.get('id') ?? '').trim()
  const language = (url.searchParams.get('language') ?? '').trim()
  const canReview = Number.isInteger(gid) && gid > 0 && who ? canReadLog(gid, who) : false
  return Response.json({
    ok: true,
    canReview,
    listed: listedItems(language || null),
    item: id ? itemFor(id) : null,
    copies: who ? copiesOf(who) : [],
    reportCount: id ? openReports(id) : 0,
    reports: canReview && id ? reportsForItem(id, 'reviewer') : null,
    queue: canReview ? reviewQueue() : null,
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
  const refuse = (r: { status: number; error: string; detail: Record<string, unknown> }) =>
    Response.json({ ok: false, error: r.error, detail: r.detail }, { status: r.status })

  if (body.action === 'share') {
    const blocked = guardWrite({ guildId: body.guildId, alias: body.alias, action: 'publish' })
    if (blocked) return refuse(blocked)
    const over = limitRefusal(body.alias, 'publish', now)
    if (over) return refuse(over)
    const res = shareItem(
      {
        id: newId(),
        author: body.alias,
        kind: body.kind,
        language: body.language,
        licenceLine: body.licenceLine ?? null,
        title: body.title ?? null,
        version: body.version ?? null,
        rightsConfirmed: body.rightsConfirmed,
        cards: body.cards,
        authorIsNew: body.authorIsNew,
      },
      now,
    )
    return res.ok ? Response.json({ ok: true, item: res.item }) : fail(res.error)
  }
  if (body.action === 'update') {
    // Pushing an update to an item already shared is not a new publish, so the hourly publish
    // counter does not apply; a suspension still blocks it.
    const blocked = suspensionRefusal(body.guildId, body.alias, now)
    if (blocked) return refuse(blocked)
    const res = pushUpdate(
      {
        id: body.id,
        author: body.alias,
        cards: body.cards,
        title: body.title,
        version: body.version,
      },
      now,
    )
    return res.ok ? Response.json({ ok: true, item: res.item }) : fail(res.error)
  }
  if (body.action === 'unshare') {
    const res = unshareItem({ id: body.id, author: body.alias }, now)
    return res.ok ? Response.json({ ok: true, item: res.item }) : fail(res.error)
  }
  if (body.action === 'copy') {
    const blocked = suspensionRefusal(body.guildId, body.alias, now)
    if (blocked) return refuse(blocked)
    const res = copyItem(
      { itemId: body.id, copier: body.alias, deckId: body.deckId, limit: LIBRARY_LIMIT },
      now,
    )
    return res.ok ? Response.json({ ok: true, copy: res.copy }) : fail(res.error)
  }
  if (body.action === 'credit') {
    const res = setCreditVisible({ id: body.id, copier: body.alias, visible: body.visible })
    return res.ok ? Response.json({ ok: true }) : fail(res.error)
  }
  if (body.action === 'report') {
    const blocked = guardWrite({ guildId: body.guildId, alias: body.alias, action: 'report' })
    if (blocked) return refuse(blocked)
    const over = limitRefusal(body.alias, 'report', now)
    if (over) return refuse(over)
    const res = fileReport(
      { itemId: body.id, reporter: body.alias, reason: body.reason, note: body.note },
      now,
    )
    return res.ok
      ? Response.json({
          ok: true,
          report: res.report,
          updated: res.updated,
          openCount: res.openCount,
          hidden: res.hidden,
          authorNotice: res.authorNotice,
        })
      : fail(res.error)
  }
  if (!canReadLog(body.guildId, body.alias)) {
    return fail({ code: 'not_moderator' })
  }
  if (body.action === 'report_outcome') {
    const res = closeReport({ id: body.reportId, reviewer: body.alias, outcome: body.outcome }, now)
    return res.ok ? Response.json({ ok: true, report: res.report }) : fail(res.error)
  }
  const res = reviewItem(
    {
      id: body.id,
      reviewer: body.alias,
      decision: body.decision,
      reason: body.reason,
      note: body.note,
    },
    now,
  )
  return res.ok ? Response.json({ ok: true, item: res.item }) : fail(res.error)
})
