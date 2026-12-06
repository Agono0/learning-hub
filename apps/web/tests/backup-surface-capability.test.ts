/**
 * The backup surface is a workspace setting, not workspace content.
 *
 * Every route here judges the workspace through `pageScope`, whose default need is `content.read`,
 * and a viewer holds that. So a read-only seat could change the schedule, silence the reminder,
 * preview a run against any server path and plan a restore from any file the server can read.
 * Each route now names the capability it needs: `settings.workspace` for the ones that write the
 * backup row or take a path, `content.read` still for the health line a member may see.
 */
import { en as l6bReadingPanelsEn } from '@learning-hub/core/i18n/catalogs/lanes/l6b-reading-panels'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'backup-cap-')), 'db.sqlite')

const VIEWER = 'actor-bk-viewer'
const EDITOR = 'actor-bk-editor'
const ADMIN = 'actor-bk-admin'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  health: typeof import('@/server/handlers/backup/health/route')
  run: typeof import('@/server/handlers/backup/run/route')
  schedule: typeof import('@/server/handlers/backup/schedule/route')
  restore: typeof import('@/server/handlers/backup/restore-plan/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

function memberHeaders(actorId: string): Record<string, string> {
  const session = createVerifiedSession({ actorId, kind: 'browser', deviceLabel: 'test' })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

let workspaceId = ''
let backupDir = ''

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    health: await import('@/server/handlers/backup/health/route'),
    run: await import('@/server/handlers/backup/run/route'),
    schedule: await import('@/server/handlers/backup/schedule/route'),
    restore: await import('@/server/handlers/backup/restore-plan/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Backup caps' }))
  ).json()
  workspaceId = workspace.id
  await H.pages.POST(
    req(`pages?workspaceId=${workspaceId}`, 'POST', { title: l6bReadingPanelsEn['l6b.tools.columns.one'], markdown: '# One\n' }),
  )
  for (const [principalId, role] of [
    [VIEWER, 'viewer'],
    [EDITOR, 'editor'],
    [ADMIN, 'admin'],
  ] as const)
    addPageWorkspaceMember({ workspaceId, principalId, role })

  // A real backup, written by the owner, so a restore plan has something to read.
  backupDir = mkdtempSync(join(tmpdir(), 'lh-backup-cap-'))
  const run = await H.run.POST(
    req(`backup/run?workspaceId=${workspaceId}`, 'POST', { destination: backupDir }),
  )
  expect(run.status).toBe(200)
})

it('refuses a viewer and an editor the schedule, and lets an admin set it', async () => {
  const body = { enabled: true, frequency: 'daily', hour: 3 }
  const asViewer = await H.schedule.PUT(
    req(`backup/schedule?workspaceId=${workspaceId}`, 'PUT', body, memberHeaders(VIEWER)),
  )
  expect(asViewer.status).toBe(404)

  const asEditor = await H.schedule.PUT(
    req(`backup/schedule?workspaceId=${workspaceId}`, 'PUT', body, memberHeaders(EDITOR)),
  )
  expect(asEditor.status).toBe(404)

  const asAdmin = await H.schedule.PUT(
    req(`backup/schedule?workspaceId=${workspaceId}`, 'PUT', body, memberHeaders(ADMIN)),
  )
  expect(asAdmin.status).toBe(200)
})

it('refuses a viewer the reminder snooze but not the health line', async () => {
  const dismiss = await H.health.POST(
    req(`backup/health?workspaceId=${workspaceId}`, 'POST', { action: 'dismiss' }, memberHeaders(VIEWER)),
  )
  expect(dismiss.status).toBe(404)

  const health = await H.health.GET(
    req(`backup/health?workspaceId=${workspaceId}`, 'GET', undefined, memberHeaders(VIEWER)),
  )
  expect(health.status).toBe(200)
})

it('refuses a viewer the destination probe and the restore plan', async () => {
  const destination = encodeURIComponent(backupDir)
  const dryRun = await H.run.GET(
    req(`backup/run?workspaceId=${workspaceId}&destination=${destination}`, 'GET', undefined, memberHeaders(VIEWER)),
  )
  expect(dryRun.status).toBe(404)

  const plan = await H.restore.POST(
    req(`backup/restore-plan?workspaceId=${workspaceId}`, 'POST', { source: backupDir }, memberHeaders(VIEWER)),
  )
  expect(plan.status).toBe(404)

  const asAdmin = await H.restore.POST(
    req(`backup/restore-plan?workspaceId=${workspaceId}`, 'POST', { source: backupDir }, memberHeaders(ADMIN)),
  )
  expect(asAdmin.status).toBe(200)
})
