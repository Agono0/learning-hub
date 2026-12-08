/**
 * The catch-up on GET /api/tasks-schedule, and the write the page's button makes.
 *
 * The DONE bar asks for the surface's behaviour, not the module's: a plan that
 * names a day is worth nothing if the button that applies it writes a different
 * instant. So this suite drives the read, takes the move it proposes, and sends
 * exactly that move through PATCH /api/tasks/[id] the way the page does.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-backlog-api-')), 't.db')

type ScheduleRoute = typeof import('@/server/handlers/tasks-schedule/route')
type TaskRoute = typeof import('@/server/handlers/tasks/[id]/route')
let S: ScheduleRoute
let T: TaskRoute
let cookie = ''
let missedId = 0
let dateOnlyId = 0

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

/** Yesterday at 10:00 UTC, so the session has a wall time the plan has to keep. */
function yesterdayAtTen(): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() - 1)
  return `${d.toISOString().slice(0, 10)}T10:00:00.000Z`
}

function yesterdayKey(): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

beforeAll(async () => {
  S = await import('@/server/handlers/tasks-schedule/route')
  T = await import('@/server/handlers/tasks/[id]/route')
  const dbm = await import('@learning-hub/db')
  const pair = await import('@/server/handlers/auth/pair/route')
  const db = await dbm.initDb({ path: process.env.LEARNING_HUB_DB! })

  // A timed session that did not happen, and a date-only task that is not a session at all.
  missedId = dbm.createTaskItem(
    { title: 'missed timed', due: yesterdayAtTen(), dueWithTime: true },
    db,
  ).id
  dateOnlyId = dbm.createTaskItem({ title: 'overdue day task', due: yesterdayKey() }, db).id

  const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
  const paired = await pair.POST(
    new Request('http://localhost:3000/api/auth/pair', {
      method: 'POST',
      headers: { ...HEADERS, 'content-type': 'application/json' },
      body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
    }),
    { params: Promise.resolve({}) },
  )
  cookie = paired.headers.get('set-cookie')!.split(';')[0]!
})

function schedule(query = '?zone=UTC&days=3') {
  return S.GET(
    new Request(`http://localhost:3000/api/tasks-schedule${query}`, {
      headers: { ...HEADERS, cookie },
    }),
  )
}

type Plan = {
  message: string
  hitHorizon: boolean
  moves: Array<{ taskId: number; title: string; toDay: string; due: string; timeMinute: number }>
  leftOver: Array<{ taskId: number }>
}

describe('the catch-up plan on GET /api/tasks-schedule', () => {
  it('refuses a caller with no session', async () => {
    const res = await S.GET(
      new Request('http://localhost:3000/api/tasks-schedule?zone=UTC', { headers: HEADERS }),
    )
    expect(res.status).toBe(401)
  })

  it('proposes a day for the missed session and keeps its wall time', async () => {
    const body = (await (await schedule()).json()) as { today: string; backlog: Plan }
    const move = body.backlog.moves.find((m) => m.taskId === missedId)
    expect(move).toBeDefined()
    expect(move!.timeMinute).toBe(600)
    // Never before the learner's today.
    expect(move!.toDay >= body.today).toBe(true)
    // The due the button will write is that day at the hour the session had.
    expect(move!.due.startsWith(`${move!.toDay}T10:00`)).toBe(true)
  })

  it('carries the sentence and the two flags the surface reads', async () => {
    const body = (await (await schedule()).json()) as { backlog: Plan }
    expect(typeof body.backlog.message).toBe('string')
    expect(body.backlog.message.length).toBeGreaterThan(0)
    expect(typeof body.backlog.hitHorizon).toBe('boolean')
    expect(Array.isArray(body.backlog.leftOver)).toBe(true)
  })

  it('leaves a date-only task out of the plan, because it is not a session', async () => {
    const body = (await (await schedule()).json()) as { backlog: Plan }
    const ids = [...body.backlog.moves, ...body.backlog.leftOver].map((m) => m.taskId)
    expect(ids).not.toContain(dateOnlyId)
  })

  it('behaves the same for the query the page actually sends', async () => {
    // The page asks for `days=31&lookback=1` plus its zone and day-start hour
    // (apps/web/app/schedule/page.tsx). A test that only ever calls the handler
    // with the query its own fixtures like proves the handler works in a world
    // no caller lives in, so this case sends exactly what the page sends.
    const res = await schedule('?days=31&lookback=1&zone=UTC&dayStartHour=0')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { days: Array<{ day: string }>; backlog: Plan }
    expect(body.days.length).toBe(31)
    const move = body.backlog.moves.find((m) => m.taskId === missedId)
    expect(move).toBeDefined()
    expect(move!.timeMinute).toBe(600)
  })

  it('applies the proposed move through the same write the page makes', async () => {
    const body = (await (await schedule()).json()) as { backlog: Plan }
    const move = body.backlog.moves.find((m) => m.taskId === missedId)!
    const res = await T.PATCH(
      new Request(`http://localhost:3000/api/tasks/${missedId}`, {
        method: 'PATCH',
        headers: { ...HEADERS, cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ due: move.due, dueWithTime: true }),
      }),
      { params: Promise.resolve({ id: String(missedId) }) },
    )
    expect(res.status).toBe(200)
    const patched = (await res.json()) as { task: { due: string; dueWithTime: boolean } }
    expect(patched.task.due).toBe(move.due)
    expect(patched.task.dueWithTime).toBe(true)

    // And the plan no longer offers that session the day it has just been given.
    const after = (await (await schedule()).json()) as { backlog: Plan }
    const sameMove = after.backlog.moves.find(
      (m) => m.taskId === missedId && m.due === move.due && m.toDay === move.toDay,
    )
    expect(sameMove).toBeUndefined()
  })
})
