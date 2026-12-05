/**
 * The backup schedule (spec 04 PGS-341, PGS-342): it starts off, a partial update keeps the rest,
 * and a destination the app could not write to is refused before it is stored.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'sched-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  schedule: typeof import('@/server/handlers/backup/schedule/route')
}
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    schedule: await import('@/server/handlers/backup/schedule/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return { scope: `workspaceId=${workspace.id}` }
}

it('starts off, weekly, keeping seven files', async () => {
  const { scope } = await setup('Defaults')
  const { schedule } = await (await H.schedule.GET(req(`backup/schedule?${scope}`))).json()
  expect(schedule.enabled).toBe(false)
  expect(schedule.frequency).toBe('weekly')
  expect(schedule.keep).toBe(7)
  expect(schedule.nextRunAt).toBeNull()
})

it('keeps the fields an update does not name', async () => {
  const { scope } = await setup('Partial')
  await H.schedule.PUT(req(`backup/schedule?${scope}`, 'PUT', { frequency: 'daily', hour: 4 }))
  const { schedule } = await (
    await H.schedule.PUT(req(`backup/schedule?${scope}`, 'PUT', { enabled: true }))
  ).json()
  expect(schedule.enabled).toBe(true)
  expect(schedule.frequency).toBe('daily')
  expect(schedule.hour).toBe(4)
  expect(schedule.nextRunAt).toBeGreaterThan(Date.now())
})

it('refuses a destination with a parent directory step', async () => {
  const { scope } = await setup('Traversal')
  const res = await H.schedule.PUT(
    req(`backup/schedule?${scope}`, 'PUT', { destination: '/backups/../../etc' }),
  )
  expect(res.status).toBe(400)
  const body = await res.json()
  expect(body.problem).toBe('traversal')
})

it('refuses a keep count outside the allowed range', async () => {
  const { scope } = await setup('Keep')
  const res = await H.schedule.PUT(req(`backup/schedule?${scope}`, 'PUT', { keep: 5000 }))
  expect(res.status).toBe(400)
  const body = await res.json()
  expect(body.error).toBe('keep-out-of-range')
})
