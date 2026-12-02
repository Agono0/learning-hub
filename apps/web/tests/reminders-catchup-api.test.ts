/**
 * /api/reminders/catchup against an isolated temp database that runs every
 * migration for real (including 528, the dismissal table).
 *
 * What this proves that the pure rules cannot: the due set is read from
 * `task_reminders` joined to its task, relative reminders resolve against the
 * task's due moment, a finished task never catches up, and a dismissal is
 * written once and honoured on the next read.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reminder-catchup-')), 'api.db')

let H: {
  GET: typeof import('@/server/handlers/reminders/catchup/route').GET
  POST: typeof import('@/server/handlers/reminders/catchup/route').POST
}
let dbm: typeof import('@learning-hub/db')

const URL_ = 'http://localhost/api/reminders/catchup'
const hoursAgo = (n: number) => new Date(Date.now() - n * 3_600_000).toISOString()

interface Item {
  id: string
  kind: string
  title: string
  dueAt: number
  dueIso: string
  timeCritical: boolean
}
interface Payload {
  ok: boolean
  plan: { individual: Item[]; group: Item[]; total: number; empty: boolean; windowHours: number }
  acknowledged?: number
  ignored?: string[]
}

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  H = await import('@/server/handlers/reminders/catchup/route')
})

const get = async (headers = ownerHeaders()): Promise<Payload> => {
  const res = await H.GET(new Request(URL_, { headers }))
  expect(res.status).toBe(200)
  return (await res.json()) as Payload
}

const post = async (body: unknown) =>
  H.POST(
    new Request(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify(body),
    }),
  )

/** A task plus one reminder, returning both ids. */
function seedTask(opts: {
  title: string
  due?: string | null
  done?: boolean
  remindAt?: string | null
  offsetMs?: number | null
  type?: 'at_time' | 'relative'
}): { taskId: number; reminderId: number } {
  const db = dbm.getDb()
  const task = db
    .insert(dbm.taskItems)
    .values({
      title: opts.title,
      due: opts.due ?? null,
      dueWithTime: Boolean(opts.due && opts.due.includes('T')),
      isDone: opts.done ?? false,
    })
    .returning()
    .all()[0]!
  const reminder = db
    .insert(dbm.taskReminders)
    .values({
      taskId: task.id,
      type: opts.type ?? 'at_time',
      // A relative row stores an empty time (the offset resolves it later); at_time stores its moment.
      remindAt: opts.remindAt ?? ((opts.type ?? 'at_time') === 'relative' ? '' : null),
      offsetMs: opts.offsetMs ?? null,
      exactAlarm: false,
    })
    .returning()
    .all()[0]!
  return { taskId: task.id, reminderId: reminder.id }
}

const titles = (payload: Payload) => [
  ...payload.plan.individual.map((item) => item.title),
  ...payload.plan.group.map((item) => item.title),
]

describe('/api/reminders/catchup', () => {
  it('starts empty on a fresh database', async () => {
    const payload = await get()
    expect(payload.plan.empty).toBe(true)
    expect(payload.plan.total).toBe(0)
    expect(payload.plan.windowHours).toBe(24)
  })

  it('groups reminders that came due inside the window, oldest first', async () => {
    seedTask({ title: 'catchup-late', remindAt: hoursAgo(1) })
    seedTask({ title: 'catchup-early', remindAt: hoursAgo(5) })
    seedTask({ title: 'catchup-middle', remindAt: hoursAgo(3) })
    const payload = await get()
    const group = payload.plan.group.map((item) => item.title)
    expect(group.indexOf('catchup-early')).toBeLessThan(group.indexOf('catchup-middle'))
    expect(group.indexOf('catchup-middle')).toBeLessThan(group.indexOf('catchup-late'))
    expect(payload.plan.individual).toEqual([])
  })

  it('leaves out the future, the far past and a finished task', async () => {
    seedTask({ title: 'catchup-future', remindAt: new Date(Date.now() + 3_600_000).toISOString() })
    seedTask({ title: 'catchup-ancient', remindAt: hoursAgo(30) })
    seedTask({ title: 'catchup-done-task', remindAt: hoursAgo(2), done: true })
    const payload = await get()
    const seen = titles(payload)
    expect(seen).not.toContain('catchup-future')
    expect(seen).not.toContain('catchup-ancient')
    expect(seen).not.toContain('catchup-done-task')
  })

  it('resolves a relative reminder from the task due moment', async () => {
    seedTask({
      title: 'catchup-relative',
      type: 'relative',
      due: new Date(Date.now() - 3 * 3_600_000).toISOString(),
      offsetMs: 0,
    })
    seedTask({ title: 'catchup-relative-no-due', type: 'relative', due: null, offsetMs: 0 })
    const payload = await get()
    expect(titles(payload)).toContain('catchup-relative')
    expect(titles(payload)).not.toContain('catchup-relative-no-due')
  })

  it('reports the due moment as ISO, not as a number the client must decode', async () => {
    const payload = await get()
    const item = payload.plan.group.find((entry) => entry.title === 'catchup-late')!
    expect(item.dueIso).toBe(new Date(item.dueAt).toISOString())
    expect(item.timeCritical).toBe(false)
    expect(item.id).toMatch(/^task:\d+$/)
  })

  it('acknowledges the ids it is given and hides them on the next read', async () => {
    const before = await get()
    const group = before.plan.group.filter((item) => item.title.startsWith('catchup-'))
    expect(group.length).toBeGreaterThan(0)
    const res = await post({ ids: group.map((item) => item.id) })
    expect(res.status).toBe(200)
    const payload = (await res.json()) as Payload
    expect(payload.acknowledged).toBe(group.length)
    expect(payload.plan.group.filter((item) => item.title.startsWith('catchup-'))).toEqual([])
    const after = await get()
    expect(after.plan.group.filter((item) => item.title.startsWith('catchup-'))).toEqual([])
  })

  it('is idempotent: acknowledging twice writes nothing the second time', async () => {
    const { reminderId } = seedTask({ title: 'catchup-twice', remindAt: hoursAgo(2) })
    const id = `task:${reminderId}`
    const first = (await (await post({ ids: [id] })).json()) as Payload
    expect(first.acknowledged).toBe(1)
    const second = (await (await post({ ids: [id] })).json()) as Payload
    expect(second.acknowledged).toBe(0)
    expect(second.ignored).toEqual([id])
  })

  it('ignores an id that is not due, and says so', async () => {
    const payload = (await (await post({ ids: ['task:999999'] })).json()) as Payload
    expect(payload.acknowledged).toBe(0)
    expect(payload.ignored).toEqual(['task:999999'])
  })

  it('refuses an empty id list', async () => {
    expect((await post({ ids: [] })).status).toBe(400)
  })

  it('refuses an unauthenticated read', async () => {
    const res = await H.GET(
      new Request(URL_, { headers: { host: 'localhost', 'sec-fetch-site': 'same-origin' } }),
    )
    expect(res.status).toBe(401)
  })
})
