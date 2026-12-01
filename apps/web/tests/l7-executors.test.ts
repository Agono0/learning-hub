/** Lane L7: the in-app messages route (list and dismiss, owner only). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-msg-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  Req(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
let route: typeof import('@/server/handlers/automation-messages/route')
let repo: typeof import('@learning-hub/db').automationMessagesRepo
beforeAll(async () => {
  route = await import('@/server/handlers/automation-messages/route')
  repo = (await import('@learning-hub/db')).automationMessagesRepo
})

it('lists an owner’s messages, hides others, and only the owner dismisses', async () => {
  const mine = repo.addMessage({
    ruleId: 'r',
    workspaceId: 'local',
    ownerId: 'a',
    title: 'Hi',
    body: 'there',
  })!
  repo.addMessage({ ruleId: 'r', workspaceId: 'local', ownerId: 'b', title: 'Other' })
  const list = await (await route.GET(req('automation-messages?ownerId=a'))).json()
  expect(list.messages.map((m: { title: string }) => m.title)).toEqual(['Hi'])
  const no = await (
    await route.POST(req('automation-messages', 'POST', { id: mine.id, ownerId: 'b' }))
  ).json()
  expect(no.dismissed).toBe(false)
  const yes = await (
    await route.POST(req('automation-messages', 'POST', { id: mine.id, ownerId: 'a' }))
  ).json()
  expect(yes.dismissed).toBe(true)
  const after = await (await route.GET(req('automation-messages?ownerId=a'))).json()
  expect(after.messages).toEqual([])
})

it('refuses a request with no owner', async () => {
  const res = await route.GET(req('automation-messages'))
  expect(res.status).toBe(400)
})
