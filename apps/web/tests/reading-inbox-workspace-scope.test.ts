/** Reading inbox rows are visible and mutable only inside the principal's workspace. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-inbox-ws-')), 'inbox.db')

let owner: TestOwner
let store: typeof import('@learning-hub/db')
let INBOX: typeof import('../src/server/handlers/reading/inbox/route')
let ITEM: typeof import('../src/server/handlers/reading/inbox/[id]/route')
let aSession: string
let bSession: string
let workspaceA: string
let workspaceB: string
let aId: number

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const request = (token: string, path: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers)
  headers.set('cookie', `lh_session=${encodeURIComponent(token)}`)
  headers.set('host', 'localhost:3000')
  headers.set('origin', 'http://localhost:3000')
  headers.set('sec-fetch-site', 'same-origin')
  return new Request(`http://localhost:3000${path}`, { ...init, headers })
}
const post = (token: string, title: string, url: string) =>
  INBOX.POST(
    request(token, '/api/reading/inbox', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title, url }),
    }),
  )

beforeAll(async () => {
  store = await import('@learning-hub/db')
  INBOX = await import('../src/server/handlers/reading/inbox/route')
  ITEM = await import('../src/server/handlers/reading/inbox/[id]/route')
  owner = await makeTestOwner()
  const createWorkspace = (name: string) =>
    store.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  workspaceA = createWorkspace('Inbox A')
  workspaceB = createWorkspace('Inbox B')
  aSession = store.createVerifiedSession({
    actorId: owner.actorId,
    kind: 'browser',
    deviceLabel: 'Inbox A',
    workspaceId: workspaceA,
  }).token
  bSession = store.createVerifiedSession({
    actorId: owner.actorId,
    kind: 'browser',
    deviceLabel: 'Inbox B',
    workspaceId: workspaceB,
  }).token
})

describe('reading inbox workspace boundary', () => {
  it('stores same-URL items separately and lists only the caller workspace', async () => {
    const a = await post(aSession, 'A secret', 'https://example.test/shared')
    const b = await post(bSession, 'B secret', 'https://example.test/shared')
    expect(a.status).toBe(201)
    expect(b.status).toBe(201)
    aId = ((await a.json()) as { item: { id: number } }).item.id
    const bId = ((await b.json()) as { item: { id: number } }).item.id
    const aList = await INBOX.GET(request(aSession, '/api/reading/inbox'))
    const bList = await INBOX.GET(request(bSession, '/api/reading/inbox'))
    expect((await aList.json()).items.map((item: { title: string }) => item.title)).toEqual([
      'A secret',
    ])
    expect((await bList.json()).items.map((item: { title: string }) => item.title)).toEqual([
      'B secret',
    ])
    expect(aId).not.toBe(bId)
  })

  it('does not let another workspace patch or delete an item', async () => {
    const patch = await ITEM.PATCH(
      request(bSession, `/api/reading/inbox/${aId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'stolen' }),
      }),
      ctx(aId),
    )
    expect(patch.status).toBe(404)
    const removed = await ITEM.DELETE(
      request(bSession, `/api/reading/inbox/${aId}`, { method: 'DELETE' }),
      ctx(aId),
    )
    expect(removed.status).toBe(404)
    expect(
      store.readingInboxRepo.getReadingQueueItem(aId, { workspaceId: workspaceA }),
    ).toMatchObject({
      title: 'A secret',
    })
    expect(store.readingInboxRepo.getReadingQueueItem(aId, { workspaceId: workspaceB })).toBeNull()
  })
})
