/**
 * /api/notifications/routes (spec 09-collaboration COL-394, COL-395, COL-455): per-content delivery
 * overrides.
 *
 * GET    ?contentKind=   the caller's overrides, newest first, optionally for one kind of content.
 * PUT    { contentKind, contentKey, channel }   set or replace one override.
 * DELETE ?contentKind=&contentKey=   remove one override, returning that content to the class default.
 *
 * A person who turns one deck down meant that deck, not every deck. `none` is stored as a real answer
 * rather than as a deleted row: "I turned this off" and "I never chose" are different states, and only
 * one of them should survive a later default change. The caller is the verified principal, so a body
 * carries no owner id. A class default is not editable here; that is `/api/notifications/prefs`.
 */
import { z } from 'zod'
import * as collabNotificationRoutesRepo from '@learning-hub/db/repos/collab-notification-routes'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

const kindSchema = z.string().min(1).max(32)
const keySchema = z.string().min(1).max(128)
const channelSchema = z.enum(['in_app', 'push', 'none'])

const getQuery = z.object({ contentKind: kindSchema.optional() }).strict()
const deleteQuery = z.object({ contentKind: kindSchema, contentKey: keySchema }).strict()
const putBody = z
  .object({ contentKind: kindSchema, contentKey: keySchema, channel: channelSchema })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const query = readQuery(req, getQuery)
  return Response.json(
    {
      ok: true,
      routes: collabNotificationRoutesRepo.routesFor(principal.actorId, {
        contentKind: query.contentKind,
      }),
    },
    { headers: noStore },
  )
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, putBody)
  const route = collabNotificationRoutesRepo.setRoute({
    ownerId: principal.actorId,
    contentKind: body.contentKind,
    contentKey: body.contentKey,
    channel: body.channel,
  })
  return Response.json({ ok: true, route }, { headers: noStore })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.delete')
  const query = readQuery(req, deleteQuery)
  const removed = collabNotificationRoutesRepo.clearRoute({
    ownerId: principal.actorId,
    contentKind: query.contentKind,
    contentKey: query.contentKey,
  })
  return Response.json({ ok: true, removed }, { headers: noStore })
})
