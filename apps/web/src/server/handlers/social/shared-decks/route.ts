/**
 * /api/social/shared-decks: share a deck to a guild, study it from your own copy, push an update,
 * and remove a share (spec SOC-1201 to 1205). The group sees counts only, never who studied what.
 */
import { z } from 'zod'
import {
  listGuildSharedDecks,
  pushShareUpdate,
  removeShare,
  shareDeckToGuild,
  studySharedDeck,
} from '@learning-hub/db/repos/shared-decks'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { limitRefusal, suspensionRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const shareId = z.string().min(1).max(64)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('share'),
    guildId: z.number().int().positive(),
    deckId: z.number().int().positive(),
    alias,
  }),
  z.object({ action: z.literal('remove'), shareId, alias }),
  z.object({ action: z.literal('study'), shareId, alias }),
  z.object({
    action: z.literal('update'),
    shareId,
    alias,
    confirmLargeRemoval: z.boolean().optional(),
  }),
])

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `shr_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  if (!Number.isInteger(gid) || gid <= 0 || !who) {
    return Response.json({ ok: false, error: 'pass guildId and alias' }, { status: 400 })
  }
  const list = listGuildSharedDecks(gid, who)
  if (list === null) return Response.json({ ok: false, error: 'not a member' }, { status: 404 })
  return Response.json({ ok: true, decks: list })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: unknown, status: number) =>
    Response.json(
      { ok: false, error: (error as { code?: string }).code ?? 'failed', detail: error },
      { status },
    )

  if (body.action === 'share') {
    const blocked = suspensionRefusal(body.guildId, body.alias, now)
    if (blocked) {
      return Response.json(
        { ok: false, error: blocked.error, detail: blocked.detail },
        { status: blocked.status },
      )
    }
    const over = limitRefusal(body.alias, 'publish', now)
    if (over) {
      return Response.json(
        { ok: false, error: over.error, detail: over.detail },
        { status: over.status },
      )
    }
    const res = shareDeckToGuild({
      id: newId(),
      guildId: body.guildId,
      deckId: body.deckId,
      actor: body.alias,
      now,
    })
    return res.ok
      ? Response.json({ ok: true, skipped: res.skipped })
      : fail(res.error, res.error.code === 'forbidden' ? 403 : 409)
  }
  if (body.action === 'remove') {
    return removeShare(body.shareId, body.alias, now)
      ? Response.json({ ok: true })
      : fail({ code: 'forbidden' }, 403)
  }
  if (body.action === 'study') {
    // The social layer identifies the caller by alias, not by a workspace seat, so the copy this
    // creates is install-level until that layer carries a workspace (#2421).
    const res = studySharedDeck({ workspaceId: null }, body.shareId, body.alias, now)
    return res ? Response.json({ ok: true, ...res }) : fail({ code: 'not_found' }, 404)
  }
  const res = pushShareUpdate(body.shareId, body.alias, body.confirmLargeRemoval === true, now)
  return res.ok
    ? Response.json({ ok: true, counts: res.counts, notice: res.notice })
    : fail(res.error, 409)
})
