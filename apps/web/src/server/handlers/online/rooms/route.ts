/**
 * /api/online/rooms — Study Room proxy and room code generator.
 */
import { z } from 'zod'
import { makeRoomCode } from '@learning-hub/core/online'
import { IDLE_TIMER } from '@learning-hub/core/ambient/shared-timer'
import { getDefaultOnlineServer, getOnlineIdentity } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { remoteFetch } from '@/server/net'
import { makeJoinAssertion } from '@/server/online-signing'

const createRoomSchema = z.object({
  title: z.string().min(1).max(80),
  topic: z.string().max(80).optional(),
  pomodoroWorkMinutes: z.number().int().positive().default(25),
  pomodoroBreakMinutes: z.number().int().positive().default(5),
})

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const code = url.searchParams.get('code')?.toUpperCase()
  const server = getDefaultOnlineServer()

  if (!code) {
    return Response.json({ ok: true, server })
  }

  try {
    // remoteFetch → native HTTP bridge under Tauri (webview CORS-free).
    const res = await remoteFetch(`${server}/api/v1/rooms/${code}/info`, {
      signal: AbortSignal.timeout(4000),
    })
    if (res.ok) {
      const data = await res.json()
      // A single-use, short-lived proof that this device owns its key, bound to this worker and
      // this room. The browser only forwards it; the private key stays on the server.
      const roomCode = typeof data?.room?.code === 'string' ? data.room.code : code
      const joinAssertion = await makeJoinAssertion(server, roomCode)
      return Response.json({ ok: true, ...data, server, joinAssertion })
    }
  } catch {
    // Worker offline fallback
  }

  // Graceful offline fallback room
  return Response.json({
    ok: true,
    server,
    room: {
      code,
      title: 'Study Room',
      timerMode: 'pomodoro',
      pomodoroWorkMinutes: 25,
      pomodoroBreakMinutes: 5,
      isBreak: false,
      // Offline fallback: nothing is running and nobody is hosting, so the timer is idle.
      timer: IDLE_TIMER,
      hostId: null,
      participants: [],
    },
  })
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
  const body = await readJson(req, createRoomSchema)
  const server = getDefaultOnlineServer()
  const identity = getOnlineIdentity()

  try {
    const res = await remoteFetch(`${server}/api/v1/rooms/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    })

    const parsed = res.ok ? remoteRoomSchema.safeParse(await res.json()) : null
    if (parsed?.success) {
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
    }
  } catch {
    // Fallback to a local room code if the worker is unreachable or replied garbage
  }

  const localCode = makeRoomCode()
  return Response.json({
    ok: true,
    code: localCode,
    room: {
      code: localCode,
      title: body.title,
      topic: body.topic,
      timerMode: 'pomodoro',
      pomodoroWorkMinutes: body.pomodoroWorkMinutes,
      pomodoroBreakMinutes: body.pomodoroBreakMinutes,
      isBreak: false,
      timer: IDLE_TIMER,
      hostId: null,
      participants: [
        {
          id: identity.userId,
          alias: identity.alias,
          status: 'studying',
          streak: 1,
          cardsReviewed: 0,
          joinedAt: new Date().toISOString(),
        },
      ],
    },
    wsUrl: `${server.replace(/^http/, 'ws')}/api/v1/rooms/${localCode}/ws`,
    userAlias: identity.alias,
  })
})
