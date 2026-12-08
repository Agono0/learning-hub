/**
 * /api/social/group-messages: the room's messages, mentions, one level replies and the unread
 * count (spec SOC-1701, SOC-1702, SOC-1704). A mention resolves only to a current member and sends
 * one notification per person per message, a reply attaches to its thread's root, and the unread
 * count comes from a stored position. Nothing here shows a read receipt or an aggregate count.
 */
import { z } from 'zod'
import {
  cardFor,
  previewsFor,
  removePreview,
  storePreview,
} from '@learning-hub/db/repos/group-link-previews'
import {
  markGroupRead,
  mentionsFor,
  messagesOf,
  postMessage,
  threadOf,
  unreadFor,
} from '@learning-hub/db/repos/group-messages'
import { firstLink, linkPreview } from '@learning-hub/core/groups'
import { previewOptions, serverPreviewFetcher } from '@/server/social/link-preview'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { guardWrite, limitRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('post'),
    guildId,
    alias,
    body: z.string().min(1).max(500),
    parentId: z.string().min(1).max(64).nullish(),
    members: z.array(z.string().trim().min(1).max(60)).max(200),
    muted: z.boolean().optional(),
  }),
  z.object({ action: z.literal('read'), guildId, alias }),
  // Taking a preview down leaves the message alone: only the card goes (SOC-1707).
  z.object({
    action: z.literal('remove-preview'),
    guildId,
    alias,
    messageId: z.string().min(1).max(64),
  }),
])

const STATUS: Record<string, number> = {
  forbidden: 403,
  too_long: 400,
  unsafe: 422,
  empty: 400,
  not_found: 404,
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  const thread = (url.searchParams.get('threadId') ?? '').trim()
  if (!Number.isInteger(gid) || gid <= 0) {
    return Response.json({ ok: false, error: 'pass guildId' }, { status: 400 })
  }
  const messages = messagesOf(gid)
  return Response.json({
    ok: true,
    messages,
    previews: previewsFor(messages.map((message) => message.id)),
    thread: thread ? threadOf(gid, thread) : null,
    unread: who ? unreadFor(gid, who) : null,
    mentions: who ? mentionsFor(who) : [],
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  if (body.action === 'remove-preview') {
    const removed = removePreview(body.messageId, body.alias)
    if (!removed.ok) {
      return Response.json(
        { ok: false, error: removed.error.code },
        { status: STATUS[removed.error.code] ?? 400 },
      )
    }
    return Response.json({ ok: true, removed: body.messageId })
  }
  if (body.action === 'read') {
    markGroupRead({ guildId: body.guildId, reader: body.alias }, now)
    return Response.json({ ok: true, unread: unreadFor(body.guildId, body.alias) })
  }
  const blocked = guardWrite({ guildId: body.guildId, alias: body.alias, action: 'answer' })
  if (blocked) {
    return Response.json(
      { ok: false, error: blocked.error, detail: blocked.detail },
      { status: blocked.status },
    )
  }
  const over = limitRefusal(body.alias, 'answer', now)
  if (over) {
    return Response.json(
      { ok: false, error: over.error, detail: over.detail },
      { status: over.status },
    )
  }
  const res = postMessage(
    {
      guildId: body.guildId,
      author: body.alias,
      body: body.body,
      parentId: body.parentId ?? null,
      members: body.members.map((alias) => ({ userId: alias, handle: alias })),
      muted: body.muted,
    },
    now,
  )
  if (!res.ok) {
    return Response.json(
      { ok: false, error: res.error.code, detail: res.error },
      { status: STATUS[res.error.code] ?? 400 },
    )
  }
  // A link in the message gets its preview now, on the server, so a reader never waits for it and no
  // client fetches the host on the sender's behalf. The text is filtered before it is stored.
  const link = firstLink(body.body)
  if (link) {
    const preview = await linkPreview(link, serverPreviewFetcher, new Date(), previewOptions)
    storePreview(res.message.id, body.guildId, preview)
  }
  return Response.json({
    ok: true,
    preview: cardFor(res.message.id),
    message: res.message,
    notify: res.notify,
    plain: res.plain,
    groupWide: res.groupWide,
    notifications: res.notifications,
    quote: res.quote,
  })
})
