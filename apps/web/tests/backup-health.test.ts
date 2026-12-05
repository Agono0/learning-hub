/**
 * Backup health and the reminder (spec 04 PGS-345, PGS-1216, PGS-1217): a workspace with no backup
 * says so, a recorded run fills the line with real facts, the banner waits 14 days and stays quiet
 * under 10 pages, and a dismissal hides it for 7 days.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'health-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  health: typeof import('@/server/handlers/backup/health/route')
  repo: typeof import('@learning-hub/db')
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

const DAY = 86_400_000

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    health: await import('@/server/handlers/backup/health/route'),
    repo: await import('@learning-hub/db'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return { id: workspace.id as string, scope: `workspaceId=${workspace.id}` }
}

async function addPages(workspaceId: string, count: number) {
  for (let i = 0; i < count; i += 1) {
    H.repo.createStoredPage({ workspaceId, title: `Page ${i}`, markdown: `Body ${i}` })
  }
}

it('says no backup yet, and offers the banner for a workspace with pages', async () => {
  const { id, scope } = await setup('Never')
  await addPages(id, 10)
  const body = await (await H.health.GET(req(`backup/health?${scope}`))).json()
  expect(body.line.kind).toBe('none')
  expect(body.line.lastBackupAt).toBeNull()
  expect(body.banner.show).toBe(true)
  expect(body.banner.days).toBeNull()
  expect(body.banner.staleAfterDays).toBe(14)
  expect(body.banner.minPages).toBe(10)
})

it('shows no banner in a workspace under ten pages', async () => {
  const { id, scope } = await setup('Small')
  await addPages(id, 9)
  const body = await (await H.health.GET(req(`backup/health?${scope}`))).json()
  expect(body.pages).toBe(9)
  expect(body.banner.show).toBe(false)
})

it('reads the last run facts: size, verify state and the day count', async () => {
  const { id, scope } = await setup('Fresh')
  await addPages(id, 12)
  const at = Date.now() - 2 * DAY
  H.repo.setBackupSchedule({ workspaceId: id, enabled: true })
  H.repo.recordBackupRun(id, { at, bytes: 2048, verify: 'verified' })
  const body = await (await H.health.GET(req(`backup/health?${scope}`))).json()
  expect(body.line.kind).toBe('ok')
  expect(body.line.lastBackupAt).toBe(at)
  expect(body.line.bytes).toBe(2048)
  expect(body.line.verify).toBe('verified')
  expect(body.banner.show).toBe(false)
  expect(body.banner.days).toBe(2)
})

it('a failed last run shows as failed and still offers the banner when it is old', async () => {
  const { id, scope } = await setup('Failed')
  await addPages(id, 15)
  H.repo.setBackupSchedule({ workspaceId: id, enabled: true })
  H.repo.recordBackupRun(id, { at: Date.now() - 20 * DAY, bytes: 4096, verify: 'failed' })
  const body = await (await H.health.GET(req(`backup/health?${scope}`))).json()
  expect(body.line.kind).toBe('failed')
  expect(body.banner.show).toBe(true)
  expect(body.banner.days).toBeGreaterThanOrEqual(20)
})

it('a schedule that ran and is now off reads as paused', async () => {
  const { id, scope } = await setup('Paused')
  await addPages(id, 11)
  H.repo.recordBackupRun(id, { at: Date.now() - DAY, bytes: 512, verify: 'verified' })
  const body = await (await H.health.GET(req(`backup/health?${scope}`))).json()
  expect(body.line.kind).toBe('paused')
})

it('dismissing hides the banner for seven days and a restore restarts the timer', async () => {
  const { id, scope } = await setup('Dismiss')
  await addPages(id, 10)
  const dismissed = await (
    await H.health.POST(req(`backup/health?${scope}`, 'POST', { action: 'dismiss' }))
  ).json()
  expect(dismissed.banner.show).toBe(false)
  expect(dismissed.banner.snoozedUntil).toBeGreaterThan(Date.now() + 6 * DAY)

  H.repo.markBackupRestored(id, Date.now())
  const after = await (await H.health.GET(req(`backup/health?${scope}`))).json()
  expect(after.banner.show).toBe(false)
  expect(after.banner.days).toBe(0)
})

it('refuses a body that is not a dismissal', async () => {
  const { scope } = await setup('BadBody')
  const res = await H.health.POST(req(`backup/health?${scope}`, 'POST', { action: 'erase' }))
  expect(res.status).toBe(400)
})
