/**
 * /api/online/rooms — Study Room proxy and room code generator.
 *
 * The worker owns every room. This route never invents one: a code no room was ever created under
 * is a 404 `room_not_found`, and an unreachable or unhappy worker is a 502 `server_unreachable`.
 * An earlier version answered both with a fabricated empty room, so a mistyped code or an outage
 * looked like a real room with nobody in it.
 */
import { z } from 'zod'
import { getDefaultOnlineServer, getOnlineIdentity } from '@learning-hub/db/repos/online'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { remoteFetch } from '@/server/net'
import { makeJoinAssertion } from '@/server/online-signing'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const createRoomSchema = z.object({
  title: z.string().min(1).max(80),
  topic: z.string().max(80).optional(),
  pomodoroWorkMinutes: z.number().int().positive().default(25),
  pomodoroBreakMinutes: z.number().int().positive().default(5),
})

/** The two failure kinds a caller can act on. Anything else is a server problem, not a missing room. */
function roomNotFound(): Response {
  return Response.json({ ok: false, error: 'room_not_found' }, { status: 404 })
}

function serverUnreachable(): Response {
  return Response.json({ ok: false, error: 'server_unreachable' }, { status: 502 })
}

/** The worker's room-info reply. The room has to carry a code: the join assertion is bound to it. */
const roomInfoSchema = z.object({
  room: z.record(z.string(), z.unknown()),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.read' })
  // A member reads with a seat in the workspace they joined; the owner already has one everywhere.
  if (!principal.isOwner) requireWorkspaceMember(principal, principal.workspaceId ?? '')
  const url = new URL(req.url)
  const code = url.searchParams.get('code')?.toUpperCase()
  const server = getDefaultOnlineServer()

  if (!code) {
    return Response.json({ ok: true, server })
  }

  let res: Response
  try {
    // remoteFetch → native HTTP bridge under Tauri (webview CORS-free).
    res = await remoteFetch(`${server}/api/v1/rooms/${code}/info`, {
      signal: AbortSignal.timeout(4000),
    })
  } catch {
    return serverUnreachable()
  }

  if (res.status === 404) return roomNotFound()
  if (!res.ok) return serverUnreachable()

  const data = await res.json().catch(() => null)
  const parsed = roomInfoSchema.safeParse(data)
  const reported = parsed.success ? parsed.data.room.code : undefined
  if (!parsed.success || typeof reported !== 'string' || reported.length === 0) {
    return serverUnreachable()
  }

  // A single-use, short-lived proof that this device owns its key, bound to this worker and this
  // room. The browser only forwards it; the private key stays on the server.
  const joinAssertion = await makeJoinAssertion(server, reported)
  return Response.json({ ok: true, ...parsed.data, server, joinAssertion })
})

/**
 * The worker server's create-room reply. It is remote input: the code is
 * spliced into a WebSocket URL, so it must be a plain room code (no '/', '?',
 * or '..' that could redirect the socket elsewhere on the server).
 */
const remoteRoomSchema = z.object({
  code: z.string().regex(/^[A-Za-z0-9_-]{4,32}$/),
  room: z.record(z.string(), z.unknown()),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createRoomSchema)
  const server = getDefaultOnlineServer()
  const identity = getOnlineIdentity()

  let res: Response
  try {
    res = await remoteFetch(`${server}/api/v1/rooms/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    })
  } catch {
    return serverUnreachable()
  }

  if (!res.ok) return serverUnreachable()

  const parsed = remoteRoomSchema.safeParse(await res.json().catch(() => null))
  if (!parsed.success) return serverUnreachable()

  const data = parsed.data
  const wsUrl = `${server.replace(/^http/, 'ws')}/api/v1/rooms/${data.code}/ws`
  return Response.json({
    ok: true,
    code: data.code,
    room: data.room,
    wsUrl,
    userAlias: identity.alias,
    joinAssertion: await makeJoinAssertion(server, data.code),
  })
})
