/**
 * /api/comments/inbox + /api/comments/inbox/read (spec 09 COL-029): owner session required,
 * filters and counts come back per tab, read marks and "clear" drop the unread count, and a
 * thread id from another workspace answers 404 rather than leaking that it exists.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'cinbox-api-')), 'api.db')

let H: {
  inbox: typeof import('@/server/handlers/comments/inbox/route')
  read: typeof import('@/server/handlers/comments/inbox/read/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  threads: typeof import('@/server/handlers/pages/[id]/threads/route')
  comments: typeof import('@/server/handlers/pages/[id]/comments/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    inbox: await import('@/server/handlers/comments/inbox/route'),
    read: await import('@/server/handlers/comments/inbox/read/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    threads: await import('@/server/handlers/pages/[id]/threads/route'),
    comments: await import('@/server/handlers/pages/[id]/comments/route'),
  }
})

async function setup() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Inbox' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Plans', markdown: 'One' }))
  ).json()
  const makeThread = async () => {
    const res = await H.threads.POST(
      req(`pages/${page.id}/threads?${scope}`, 'POST', {
        blockId: 'b1',
        startOffset: 0,
        endOffset: 3,
        quote: 'One',
      }),
      ctx(page.id),
    )
    return (await res.json()).thread
  }
  const say = (threadId: string, body: string, mentions?: string[]) =>
    H.comments.POST(
      req(`pages/${page.id}/comments?${scope}`, 'POST', { threadId, body, mentions }),
      ctx(page.id),
    )
  return { scope, workspace, page, makeThread, say }
}

describe('/api/comments/inbox', () => {
  it('answers 401 with no credential and 403 for a session that is not the owner', async () => {
    const { scope } = await setup()
    expect((await H.inbox.GET(req(`comments/inbox?${scope}`, 'GET', undefined, {}))).status).toBe(
      401,
    )
    expect(
      (await H.read.POST(req(`comments/inbox/read?${scope}`, 'POST', { all: true }, {} as never)))
        .status,
    ).toBe(401)
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'f',
    })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    }
    expect(
      (await H.inbox.GET(req(`comments/inbox?${scope}`, 'GET', undefined, headers))).status,
    ).toBe(403)
    expect(
      (await H.read.POST(req(`comments/inbox/read?${scope}`, 'POST', { all: true }, headers)))
        .status,
    ).toBe(403)
  })

  it('lists threads that concern the reader with counts per filter', async () => {
    const { scope, makeThread, say } = await setup()
    const mentioned = await makeThread()
    await say(mentioned.id, 'hello @me', [ownerActorId()])
    const mine = await makeThread()
    await say(mine.id, 'my own note')
    const res = await H.inbox.GET(req(`comments/inbox?${scope}`))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.entries.map((e: { threadId: string }) => e.threadId).sort()).toEqual(
      [mentioned.id, mine.id].sort(),
    )
    expect(body.counts.mentions).toBe(1)
    // Both threads were started through the routes, whose author is the local actor.
    expect(body.counts.mine).toBe(2)
    expect(body.counts.all).toBe(2)
    expect(body.counts.assigned).toBe(0)
    const onlyMentions = await (
      await H.inbox.GET(req(`comments/inbox?${scope}&filter=mentions`))
    ).json()
    expect(onlyMentions.entries).toHaveLength(1)
    expect(onlyMentions.entries[0].threadId).toBe(mentioned.id)
    expect(onlyMentions.entries[0].pageTitle).toBe('Plans')
    expect(onlyMentions.entries[0].preview).toBe('hello @me')
  })

  it('marks one thread read and clears the inbox', async () => {
    const { scope, makeThread, say } = await setup()
    const a = await makeThread()
    const b = await makeThread()
    await say(a.id, 'ping @me', [ownerActorId()])
    await say(b.id, 'pong @me', [ownerActorId()])
    // The reader's own replies above are by someone else from the inbox's view: the local
    // actor commented, so unread is about someone else's newer comment. Mark one read.
    const marked = await (
      await H.read.POST(req(`comments/inbox/read?${scope}`, 'POST', { threadIds: [a.id] }))
    ).json()
    expect(marked).toMatchObject({ ok: true, marked: 1 })
    const cleared = await (
      await H.read.POST(req(`comments/inbox/read?${scope}`, 'POST', { all: true }))
    ).json()
    expect(cleared.ok).toBe(true)
    const inbox = await (await H.inbox.GET(req(`comments/inbox?${scope}`))).json()
    expect(inbox.unread).toBe(0)
    expect(inbox.entries.every((e: { unread: boolean }) => !e.unread)).toBe(true)
  })

  it('answers 404 for a thread id from another workspace', async () => {
    const first = await setup()
    const second = await setup()
    const foreign = await first.makeThread()
    await first.say(foreign.id, 'hi @me', [ownerActorId()])
    const res = await H.read.POST(
      req(`comments/inbox/read?${second.scope}`, 'POST', { threadIds: [foreign.id] }),
    )
    expect(res.status).toBe(404)
  })
})
