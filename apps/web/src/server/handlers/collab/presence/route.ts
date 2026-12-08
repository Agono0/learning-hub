/**
 * /api/collab/presence (spec 09-collaboration COL-002, COL-003).
 *
 * GET    ?workspaceId=&pageId=                      who is on the page now: one entry per person with the
 *        most active state, device and tab counts, a colour and one row per device (state, tab count,
 *        last seen), plus the other people's live cursors.
 * POST   ?workspaceId=  { pageId, deviceId, tabId, state, cursor? }   a heartbeat, every 15 s while the tab
 *        is visible. It answers with the same snapshot, so one round trip refreshes the avatar stack.
 * DELETE ?workspaceId=&pageId=&deviceId=&tabId=     a clean close of one tab.
 *
 * Every method calls requirePrincipal first. The person is the verified principal, never a field of the
 * request: the body schema is strict and has no user id. A page outside the principal's workspace
 * answers 404. A caller without the edit capability is a read-only viewer: it is counted, but the state it
 * reports is clamped so it is never shown as editing. Rows are device-local and expire after 60 s.
 */
import { z } from 'zod'
import * as pagePresenceRepo from '@learning-hub/db/repos/page-presence'
import { hasCapability } from '@learning-hub/core/auth/index'
import {
  COLLAB_PALETTE,
  assignColors,
  collapseParticipants,
  cursorVisible,
  heartbeatSchema,
  type TabRow,
} from '@learning-hub/core/collab-presence'
import { groupDeviceRows } from '@learning-hub/core/collaborative'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import { pageAction, pageScope, requirePageAccess } from '../../pages/route'
import { scopedPage } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/**
 * Without this a caller is a read-only viewer: counted, never shown as editing. The id comes from
 * the catalog (`ROUTE_CAPABILITIES`) so the roles screen and this gate name the same power; an
 * owner's session holds `*`, and no API key scope grants it today, so a key is a viewer here.
 */
const EDIT_CAPABILITY = ROUTE_CAPABILITIES.collabEdit

const noStore = { 'cache-control': 'no-store' }

const idSchema = z.string().min(1).max(128)
const readQuerySchema = z.object({ workspaceId: z.string(), pageId: idSchema }).strict()
const closeQuerySchema = z
  .object({ workspaceId: z.string(), pageId: idSchema, deviceId: idSchema, tabId: idSchema })
  .strict()
const postQuerySchema = z.object({ workspaceId: z.string() }).strict()

type Caller = ReturnType<typeof requirePrincipal>

function scoped(
  req: Request,
  principal: Caller,
  pageId: string,
  need: 'content.read' | 'content.edit' = 'content.read',
): string {
  const workspaceId = pageScope(req, need)
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  // The caller's role on THIS page (grants, deny rows, then the seat): the page id is in the query or
  // the body, so `pageScope` only proved a seat in the workspace. A hidden page answers 404 (PRM-085).
  requirePageAccess(principal, workspaceId, pageId, 'content.read', 'read')
  scopedPage(pageId, workspaceId)
  return workspaceId
}

function snapshot(pageId: string, selfId: string) {
  const now = Date.now()
  const sessions = pagePresenceRepo.listPageSessions(pageId, { now })
  const rows: TabRow[] = sessions.map((s) => ({
    userId: s.userId,
    deviceId: s.deviceId,
    tabId: s.tabId,
    state: s.state as TabRow['state'],
    lastSeenAt: s.lastSeenAt,
    joinedAt: s.joinedAt,
  }))
  const participants = collapseParticipants(rows, { now })
  const devicesByUser = groupDeviceRows(rows, now)
  const colors = assignColors(participants.map((p) => p.userId))
  const cursors = sessions
    .filter((s) => s.userId !== selfId && s.cursorJson)
    .flatMap((s) => {
      const c = JSON.parse(s.cursorJson as string) as {
        blockId: string
        anchor: number
        head: number
        updatedAt: number
      }
      // The state travels with the cursor: a viewer's state is clamped to viewing above, and a
      // viewing participant never produces an edit hint (COL-006 rule 3).
      return cursorVisible(c, now)
        ? [{ userId: s.userId, tabId: s.tabId, state: s.state, ...c }]
        : []
    })
  return {
    ok: true,
    now,
    self: selfId,
    participants: participants.map((p) => ({
      ...p,
      color: colors.get(p.userId) ?? COLLAB_PALETTE[0],
      // One row per device, for the panel's device list. No name: the table has no name column.
      devices: devicesByUser.get(p.userId) ?? [],
    })),
    cursors,
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  // LH-AUTH: presence is a page read; a member's own page role admits them, checked in `scoped`. The edit
  // capability below still decides whether their state is shown as editing. That is not "never for a member":
  // the capability comes from the seat the session is pinned to, so a member seated as admin (or on a role
  // that copies it) holds `collab.edit` and is shown as editing. A seat without it is clamped, which is the
  // common case and the one this comment used to describe.
  const query = readQuery(req, readQuerySchema)
  return pageAction(() => {
    scoped(req, principal, query.pageId)
    return Response.json(snapshot(query.pageId, principal.actorId), { headers: noStore })
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  // LH-AUTH: presence is a page read; a member's own page role admits them, checked in `scoped`. The edit
  // capability below still decides whether their state is shown as editing. That is not "never for a member":
  // the capability comes from the seat the session is pinned to, so a member seated as admin (or on a role
  // that copies it) holds `collab.edit` and is shown as editing. A seat without it is clamped, which is the
  // common case and the one this comment used to describe.
  readQuery(req, postQuerySchema)
  const body = await readJson(req, heartbeatSchema)
  return pageAction(() => {
    scoped(req, principal, body.pageId)
    const canEdit = hasCapability(principal, EDIT_CAPABILITY)
    const state = body.state === 'editing' && !canEdit ? 'active' : body.state
    pagePresenceRepo.upsertHeartbeat({
      pageId: body.pageId,
      userId: principal.actorId,
      deviceId: body.deviceId,
      tabId: body.tabId,
      state,
      // A read-only viewer has no caret to show.
      cursor: canEdit ? body.cursor : null,
    })
    return Response.json(snapshot(body.pageId, principal.actorId), { headers: noStore })
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  // LH-AUTH: presence is a page read; a member's own page role admits them, checked in `scoped`. Closing a tab
  // is the caller's own row, so no capability decides it.
  const query = readQuery(req, closeQuerySchema)
  return pageAction(() => {
    scoped(req, principal, query.pageId)
    const removed = pagePresenceRepo.removeTab({
      pageId: query.pageId,
      userId: principal.actorId,
      deviceId: query.deviceId,
      tabId: query.tabId,
    })
    return Response.json({ ok: true, removed }, { headers: noStore })
  })
})
