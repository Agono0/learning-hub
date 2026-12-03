/** The collaboration digest through /api/notifications/prefs (spec 09 COL-039). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-digest-')), 'api.db')

let H: {
  prefs: typeof import('@/server/handlers/notifications/prefs/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  threads: typeof import('@/server/handlers/pages/[id]/threads/route')
  comments: typeof import('@/server/handlers/pages/[id]/comments/route')
}
beforeAll(async () => {
  H = {
    prefs: await import('@/server/handlers/notifications/prefs/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    threads: await import('@/server/handlers/pages/[id]/threads/route'),
    comments: await import('@/server/handlers/pages/[id]/comments/route'),
  }
})

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

async function workspace() {
  const { workspace: ws } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Digest' }))
  ).json()
  return `workspaceId=${ws.id}`
}

async function status(scope: string) {
  const res = await H.prefs.GET(req(`notifications/prefs?${scope}`))
  return (await res.json()) as {
    prefs: Record<string, unknown>
    digest: { frequency: string; preview: unknown; nextAt: number | null } | null
  }
}

async function choose(frequency: 'off' | 'hourly' | 'daily') {
  const current = await (await H.prefs.GET(req('notifications/prefs'))).json()
  const res = await H.prefs.PUT(
    req('notifications/prefs', 'PUT', {
      ...current.prefs,
      // Quiet hours would hold the digest at night; they have their own test.
      quietHours: { enabled: false, start: '22:00', end: '08:00' },
      digest: { frequency, hour: 9 },
    }),
  )
  expect(res.status).toBe(200)
}

describe('digest api', () => {
  it('is off by default, and the policy editor needs no workspace', async () => {
    const res = await H.prefs.GET(req('notifications/prefs'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { prefs: { digest: unknown }; digest: unknown }
    expect(body.prefs.digest).toEqual({ frequency: 'off', hour: 9 })
    expect(body.digest).toBeNull()
  })

  it('sends nothing while off, even on send-now', async () => {
    const scope = await workspace()
    const res = await H.prefs.POST(
      req(`notifications/prefs?${scope}`, 'POST', { action: 'send-now' }),
    )
    const body = (await res.json()) as { delivered: boolean; notice: unknown }
    expect(body.delivered).toBe(false)
    expect(body.notice).toBeNull()
  })

  it('saves the choice; with nothing unread there is no preview and no digest', async () => {
    const scope = await workspace()
    await choose('hourly')
    const s = await status(scope)
    expect(s.digest?.frequency).toBe('hourly')
    expect(s.digest?.preview).toBeNull()
    const run = await H.prefs.POST(
      req(`notifications/prefs?${scope}`, 'POST', { action: 'send-now' }),
    )
    expect(((await run.json()) as { delivered: boolean }).delivered).toBe(false)
  })

  it('refuses an unknown action and a missing workspace', async () => {
    const scope = await workspace()
    const bad = await H.prefs.POST(req(`notifications/prefs?${scope}`, 'POST', { action: 'wipe' }))
    expect(bad.status).toBe(400)
    const none = await H.prefs.POST(req('notifications/prefs', 'POST', { action: 'send-now' }))
    expect(none.status).toBe(400)
  })

  it('a digest with waiting comments goes out once, then not again', async () => {
    const scope = await workspace()
    const { page } = await (
      await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Plans', markdown: 'One' }))
    ).json()
    const t = await H.threads.POST(
      req(`pages/${page.id}/threads?${scope}`, 'POST', {
        blockId: 'b1',
        startOffset: 0,
        endOffset: 3,
        quote: 'One',
      }),
      ctx(page.id),
    )
    const thread = (await t.json()).thread
    // Someone else comments and mentions the reader.
    const { getDb, commentComments, commentMentions } = await import('@learning-hub/db')
    const at = Date.now() - 1000
    getDb()
      .insert(commentComments)
      .values({
        id: 'c-other',
        threadId: thread.id,
        body: 'please look',
        authorId: 'someone',
        createdAt: at,
      })
      .run()
    getDb()
      .insert(commentMentions)
      // LH-AUTH: the mention names the signed-in owner, which is the id the digest reads for.
      .values({ commentId: 'c-other', userId: ownerActorId(), createdAt: at })
      .run()
    await choose('hourly')
    const before = await status(scope)
    expect(before.digest?.preview).not.toBeNull()
    const send = () =>
      H.prefs.POST(req(`notifications/prefs?${scope}`, 'POST', { action: 'send-now' }))
    const first = (await (await send()).json()) as { delivered: boolean; eventCount: number }
    expect(first.delivered).toBe(true)
    expect(first.eventCount).toBeGreaterThan(0)
    const second = (await (await send()).json()) as { delivered: boolean }
    expect(second.delivered).toBe(false)

    // A later comment is carried by the next digest, and only that one: nothing repeats.
    await new Promise((r) => setTimeout(r, 25))
    getDb()
      .insert(commentComments)
      .values({
        id: 'c-later',
        threadId: thread.id,
        body: 'one more',
        authorId: 'someone',
        createdAt: Date.now(),
      })
      .run()
    await new Promise((r) => setTimeout(r, 5))
    const third = (await (await send()).json()) as { delivered: boolean; eventCount: number }
    expect(third.delivered).toBe(true)
    expect(third.eventCount).toBe(1)
    const fourth = (await (await send()).json()) as { delivered: boolean }
    expect(fourth.delivered).toBe(false)
  })
})
