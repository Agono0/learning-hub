/**
 * /api/collab/sessions (spec 09-collaboration COL-004, COL-086, COL-1284): the page session itself.
 *
 * GET    ?workspaceId=&pageId=   the open session for the page, or null, with who is on the page now:
 *        one entry per person carrying the strongest state of their tabs and a colour.
 * POST   ?workspaceId=  { pageId }   join or open. One session per page: a second caller joins the
 *        running session rather than starting a rival one, so the presence list and the event sequence
 *        stay single. A refused join answers 409 with the refusal (`page-deleted`, `session-closed`,
 *        `session-expired`) so the client can say "this ended" and "this page is gone" differently.
 * DELETE ?workspaceId=&pageId=   the owner ends the session, which is recorded with the reason
 *        `closed-by-owner` rather than left as rows that stopped beating.
 *
 * Every method calls requirePrincipal first; reading needs `collab.read` and joining or closing needs
 * `collab.edit`. Presence states and their expiry come from `@learning-hub/core/collab-presence`, the
 * same rules `/api/collab/presence` uses, so the two routes cannot disagree about who is here.
 */
import { z } from 'zod'
import { collabSessionsRepo, pagePresenceRepo } from '@learning-hub/db'
import {
  COLLAB_PALETTE,
  assignColors,
  collapseParticipants,
  type TabRow,
} from '@learning-hub/core/collab-presence'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'
import { scopedPage } from '../../pages/_collab'

const READ_CAPABILITY = 'collab.read'
const EDIT_CAPABILITY = 'collab.edit'

const noStore = { 'cache-control': 'no-store' }
const idSchema = z.string().min(1).max(128)

const getQuery = z.object({ workspaceId: z.string(), pageId: idSchema }).strict()
const deleteQuery = getQuery
const postQuery = z.object({ workspaceId: z.string() }).strict()
const openBody = z.object({ pageId: idSchema }).strict()

type Caller = ReturnType<typeof requirePrincipal>

function scoped(req: Request, principal: Caller, pageId: string) {
  const workspaceId = pageScope(req)
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  scopedPage(pageId, workspaceId)
}

/** Who is on the page now, by person, with the colour the avatar stack draws them in. */
function presence(pageId: string) {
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
  const colors = assignColors(participants.map((p) => p.userId))
  return {
    now,
    participants: participants.map((p) => ({
      ...p,
      color: colors.get(p.userId) ?? COLLAB_PALETTE[0],
    })),
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: READ_CAPABILITY })
  const query = readQuery(req, getQuery)
  return pageAction(() => {
    scoped(req, principal, query.pageId)
    return Response.json(
      {
        ok: true,
        session: collabSessionsRepo.openSessionFor(query.pageId),
        ...presence(query.pageId),
      },
      { headers: noStore },
    )
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: EDIT_CAPABILITY })
  readQuery(req, postQuery)
  const body = await readJson(req, openBody)
  return pageAction(() => {
    scoped(req, principal, body.pageId)
    const result = collabSessionsRepo.openSession({
      id: globalThis.crypto.randomUUID(),
      pageId: body.pageId,
      openedBy: principal.actorId,
    })
    if (!result.ok) {
      throw new ApiError(
        409,
        'The session is not joinable',
        { reason: result.reason },
        result.reason,
      )
    }
    return Response.json(
      { ok: true, session: result.session, ...presence(body.pageId) },
      { status: 201, headers: noStore },
    )
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: EDIT_CAPABILITY })
  const query = readQuery(req, deleteQuery)
  return pageAction(() => {
    scoped(req, principal, query.pageId)
    const open = collabSessionsRepo.openSessionFor(query.pageId)
    if (!open) throw new ApiError(404, 'No open session')
    const reason = collabSessionsRepo.closeSessionIfEnded({
      sessionId: open.id,
      ownerClosed: true,
    })
    return Response.json({ ok: true, closed: reason }, { headers: noStore })
  })
})
