/**
 * GET /api/tasks/archive (S3-11): the browse read, and the guard in front of it.
 *
 * The route declares a caller (lane-L8 `requirePrincipal`), so the suite asserts both halves: an
 * unpaired request is turned away before anything is read, and a paired one gets the archived tasks
 * with counts that cover the whole archive even when the tier filter narrows the list.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-archive-api-')), 't.db')

type ArchiveRoute = typeof import('@/server/handlers/tasks-archive/route')
let H: ArchiveRoute
let cookie = ''
let youngId = 0
let oldId = 0

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

beforeAll(async () => {
  H = await import('@/server/handlers/tasks-archive/route')
  const dbm = await import('@learning-hub/db')
  const pair = await import('@/server/handlers/auth/pair/route')
  const { initDb, createTaskItem, completeTaskItem, archiveTaskItem } = dbm
  const db = await initDb({ path: process.env.LEARNING_HUB_DB! })
  youngId = createTaskItem({ title: 'young shelf' }, db).id
  completeTaskItem(youngId, db)
  oldId = createTaskItem({ title: 'deep storage' }, db).id
  completeTaskItem(oldId, db)
  archiveTaskItem(youngId, 'young', '2026-11-01T09:00:00.000Z', db)
  archiveTaskItem(oldId, 'old', '2026-11-02T09:00:00.000Z', db)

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

function get(query = '', headers: Record<string, string> = { cookie }) {
  return H.GET(
    new Request(`http://localhost:3000/api/tasks/archive${query}`, {
      headers: { ...HEADERS, ...headers },
    }),
  )
}

describe('GET /api/tasks/archive', () => {
  it('refuses a caller with no session', async () => {
    const res = await get('', {})
    expect(res.status).toBe(401)
  })

  it('returns every archived task with its content and counts', async () => {
    const res = await get()
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      tasks: Array<{ task: { id: number; title: string }; tier: string }>
      counts: { young: number; old: number; total: number }
    }
    const ids = body.tasks.map((t) => t.task.id)
    expect(ids).toContain(youngId)
    expect(ids).toContain(oldId)
    expect(body.tasks.find((t) => t.task.id === youngId)!.task.title).toBe('young shelf')
    expect(body.counts).toEqual({ young: 1, old: 1, total: 2 })
  })

  it('narrows the list by tier but keeps the counts whole', async () => {
    const body = (await (await get('?tier=old')).json()) as {
      tasks: Array<{ task: { id: number } }>
      counts: { young: number; old: number; total: number }
    }
    expect(body.tasks.map((t) => t.task.id)).toEqual([oldId])
    expect(body.counts).toEqual({ young: 1, old: 1, total: 2 })
  })
})
