/** Lane L7: the in-app messages route (list and dismiss, owner only). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-msg-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
let route: typeof import('@/server/handlers/automation-messages/route')
let repo: typeof import('@learning-hub/db').automationMessagesRepo
let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
beforeAll(async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('@/server/handlers/automation-messages/route')
  repo = (await import('@learning-hub/db')).automationMessagesRepo
})
const sreq = (path: string, method = 'GET', body?: unknown) =>
  owner.request(`/api/${path}`, { method, json: body })

it('lists the session owner’s messages, hides others, and only the owner dismisses', async () => {
  const mine = repo.addMessage({
    ruleId: 'r',
    workspaceId: 'local',
    ownerId: owner.actorId,
    title: 'Hi',
    body: 'there',
  })!
  const theirs = repo.addMessage({
    ruleId: 'r',
    workspaceId: 'local',
    ownerId: 'b',
    title: 'Other',
  })!
  const list = await (await route.GET(sreq('automation-messages'))).json()
  expect(list.messages.map((m: { title: string }) => m.title)).toEqual(['Hi'])
  const no = await (await route.POST(sreq('automation-messages', 'POST', { id: theirs.id }))).json()
  expect(no.dismissed).toBe(false)
  const yes = await (await route.POST(sreq('automation-messages', 'POST', { id: mine.id }))).json()
  expect(yes.dismissed).toBe(true)
  const after = await (await route.GET(sreq('automation-messages'))).json()
  expect(after.messages).toEqual([])
})

it('refuses a request with no session (401) and a claim for someone else (403)', async () => {
  // The file's Request is OwnerRequest, which always attaches the owner's session headers, so an
  // anonymous request has to come from globalThis.Request (see the helper's note).
  const anon = (path: string) => new globalThis.Request(`http://localhost/api/${path}`)
  expect((await route.GET(anon('automation-messages'))).status).toBe(401)
  expect((await route.GET(sreq('automation-messages?ownerId=b'))).status).toBe(403)
})
