/**
 * HIS-021 rule 7: restoring a version while other people are on the page asks first. The company
 * route says who is there, the restore route refuses without a choice, `notify` restores and writes
 * a ledger row, and `wait` only passes once the page is empty.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'historycompany-')), 'db.sqlite')

type Ctx = { params: Promise<{ id: string; version: string }> }
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  company: typeof import('@/server/handlers/pages/[id]/history/company/route')
  restore: typeof import('@/server/handlers/pages/[id]/history/[version]/restore/route')
  db: typeof import('@learning-hub/db')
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
const ctx = (id: string, version = '1'): Ctx => ({ params: Promise.resolve({ id, version }) })
beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    company: await import('@/server/handlers/pages/[id]/history/company/route'),
    restore: await import('@/server/handlers/pages/[id]/history/[version]/restore/route'),
    db: await import('@learning-hub/db'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: 'One' }))
  ).json()
  await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Two' }), ctx(page.id))
  return { scope, id: page.id as string }
}

const join_ = (pageId: string, state: string) =>
  H.db.pagePresenceRepo.upsertHeartbeat({
    pageId,
    userId: 'someone-else',
    deviceId: 'd1',
    tabId: 't1',
    state,
  })

it('says the restorer is alone, and restores without a prompt', async () => {
  const { scope, id } = await setup('Company alone')
  const company = await (
    await H.company.GET(req(`pages/${id}/history/company?${scope}`), ctx(id))
  ).json()
  expect(company).toEqual({ others: [], editors: [], needsPrompt: false, choices: [] })
  const res = await H.restore.POST(req(`pages/${id}/history/1/restore?${scope}`, 'POST'), ctx(id))
  expect(res.status).toBe(200)
  expect((await res.json()).notified).toEqual([])
})

it('names who is on the page and refuses a restore that skipped the choice', async () => {
  const { scope, id } = await setup('Company present')
  join_(id, 'editing')
  const company = await (
    await H.company.GET(req(`pages/${id}/history/company?${scope}`), ctx(id))
  ).json()
  expect(company.others).toEqual(['someone-else'])
  expect(company.editors).toEqual(['someone-else'])
  expect(company.choices).toEqual(['wait', 'notify'])

  const bare = await H.restore.POST(req(`pages/${id}/history/1/restore?${scope}`, 'POST'), ctx(id))
  expect(bare.status).toBe(409)
  // Choosing "wait" is only honest once they have left: still refused while they are there.
  const waited = await H.restore.POST(
    req(`pages/${id}/history/1/restore?${scope}`, 'POST', { company: 'wait' }),
    ctx(id),
  )
  expect(waited.status).toBe(409)
})

it('restores on notify and records who was told', async () => {
  const { scope, id } = await setup('Company notify')
  join_(id, 'active')
  const res = await H.restore.POST(
    req(`pages/${id}/history/1/restore?${scope}`, 'POST', { company: 'notify' }),
    ctx(id),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.notified).toEqual(['someone-else'])
  const log = H.db.collabNotificationRoutesRepo.listCollabLog({ eventClass: 'page-update' })
  expect(log.some((row) => row.targetId === id && row.decision === 'deliver')).toBe(true)
})

it('restores after waiting once the page is empty', async () => {
  const { scope, id } = await setup('Company wait')
  join_(id, 'active')
  H.db.pagePresenceRepo.removeUserFromPage(id, 'someone-else')
  const res = await H.restore.POST(
    req(`pages/${id}/history/1/restore?${scope}`, 'POST', { company: 'wait' }),
    ctx(id),
  )
  expect(res.status).toBe(200)
})
