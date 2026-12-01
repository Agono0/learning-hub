/**
 * /api/focus/blocklist routes against an isolated temp database.
 *
 * What this proves: every route refuses an unauthenticated caller, the owner
 * session is enough to use the list, entries are normalized before storage,
 * a duplicate is a 409 rather than a silent second row, and the decision
 * endpoint records a blocked attempt so the editor can rank the list.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-blocklist-routes-')), 'api.db')

let list: typeof import('@/server/handlers/focus/blocklist/route')
let one: typeof import('@/server/handlers/focus/blocklist/[id]/route')
let check: typeof import('@/server/handlers/focus/blocklist/check/route')
let dbm: typeof import('@learning-hub/db')
let headers: Record<string, string>

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  list = await import('@/server/handlers/focus/blocklist/route')
  one = await import('@/server/handlers/focus/blocklist/[id]/route')
  check = await import('@/server/handlers/focus/blocklist/check/route')
  const { ownerHeaders } = await import('./helpers/principal')
  headers = ownerHeaders()
})

const BASE = 'http://localhost/api/focus/blocklist'

function req(
  path: string,
  init: { method?: string; body?: unknown; auth?: boolean } = {},
): Request {
  const h: Record<string, string> = init.auth === false ? {} : { ...headers }
  if (init.body !== undefined) h['content-type'] = 'application/json'
  return new Request(`${BASE}${path}`, {
    method: init.method ?? 'GET',
    headers: h,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
}

const params = (id: string) => ({ params: Promise.resolve({ id }) })

describe('blocklist routes refuse an anonymous caller', () => {
  it('401s every method without a session', async () => {
    const calls = [
      await list.GET(req('', { auth: false })),
      await list.POST(req('', { method: 'POST', body: { pattern: 'x.com' }, auth: false })),
      await list.PUT(req('', { method: 'PUT', body: { entries: [] }, auth: false })),
      await one.PATCH(
        req('/1', { method: 'PATCH', body: { note: 'x' }, auth: false }),
        params('1'),
      ),
      await one.DELETE(req('/1', { method: 'DELETE', auth: false }), params('1')),
      await check.POST(req('/check', { method: 'POST', body: { host: 'x.com' }, auth: false })),
    ]
    for (const res of calls) expect(res.status).toBe(401)
  })
})

describe('blocklist CRUD', () => {
  it('starts empty', async () => {
    const res = await list.GET(req())
    expect(res.status).toBe(200)
    const body = (await res.json()) as { entries: unknown[]; conflicts: unknown[] }
    expect(body.entries).toEqual([])
    expect(body.conflicts).toEqual([])
  })

  it('adds a site, normalizing what the user typed', async () => {
    const res = await list.POST(
      req('', {
        method: 'POST',
        body: { pattern: 'https://www.Twitter.com/home', note: ' doom ' },
      }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { entry: { pattern: string; note: string } }
    expect(body.entry.pattern).toBe('twitter.com')
    expect(body.entry.note).toBe('doom')
  })

  it('answers 409 for a duplicate and 400 for a credential-bearing entry', async () => {
    const dup = await list.POST(req('', { method: 'POST', body: { pattern: 'twitter.com' } }))
    expect(dup.status).toBe(409)
    const creds = await list.POST(
      req('', { method: 'POST', body: { pattern: 'user:pw@example.com' } }),
    )
    expect(creds.status).toBe(400)
    expect(((await creds.json()) as { error: string }).error).toBe('credentials')
  })

  it('edits the note and removes the entry', async () => {
    const created = await list.POST(req('', { method: 'POST', body: { pattern: 'reddit.com' } }))
    const { entry } = (await created.json()) as { entry: { id: number } }
    const patched = await one.PATCH(
      req(`/${entry.id}`, { method: 'PATCH', body: { note: 'after lunch' } }),
      params(String(entry.id)),
    )
    expect(patched.status).toBe(200)
    expect(((await patched.json()) as { entry: { note: string } }).entry.note).toBe('after lunch')
    const removed = await one.DELETE(
      req(`/${entry.id}`, { method: 'DELETE' }),
      params(String(entry.id)),
    )
    expect(removed.status).toBe(200)
    const again = await one.DELETE(
      req(`/${entry.id}`, { method: 'DELETE' }),
      params(String(entry.id)),
    )
    expect(again.status).toBe(404)
  })

  it('replaces the whole list in one save and refuses a bad line', async () => {
    const ok = await list.PUT(
      req('', {
        method: 'PUT',
        body: { entries: [{ pattern: 'youtube.com' }, { pattern: 'news.example.org' }] },
      }),
    )
    expect(ok.status).toBe(200)
    const body = (await ok.json()) as { entries: { pattern: string }[]; conflicts: unknown[] }
    expect(body.entries.map((e) => e.pattern).sort()).toEqual(['news.example.org', 'youtube.com'])
    // youtube.com is in the default allowlist, so the save reports the conflict.
    expect(body.conflicts.length).toBeGreaterThan(0)
    const bad = await list.PUT(req('', { method: 'PUT', body: { entries: [{ pattern: '??' }] } }))
    expect(bad.status).toBe(422)
  })

  it('refuses a non-numeric id', async () => {
    const res = await one.DELETE(req('/abc', { method: 'DELETE' }), params('abc'))
    expect(res.status).toBe(400)
  })
})

describe('the decision endpoint is the enforcement point outside the extension', () => {
  it('blocks a listed host and counts the attempt', async () => {
    const res = await check.POST(
      req('/check', { method: 'POST', body: { host: 'https://news.example.org/story' } }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { outcome: string; reason: string; pattern: string }
    expect(body.outcome).toBe('block')
    expect(body.reason).toBe('blocklist')
    expect(body.pattern).toBe('news.example.org')
    const listRes = await list.GET(req())
    const listed = (await listRes.json()) as { hits: { host: string; hits: number }[] }
    expect(listed.hits[0]).toMatchObject({ host: 'news.example.org', hits: 1 })
  })

  it('allows a host nobody listed, and always allows loopback', async () => {
    const free = await check.POST(
      req('/check', { method: 'POST', body: { host: 'wikipedia.org' } }),
    )
    expect(((await free.json()) as { outcome: string }).outcome).toBe('allow')
    const loopback = await check.POST(
      req('/check', { method: 'POST', body: { host: 'http://[::1]:3000/' } }),
    )
    expect(((await loopback.json()) as { reason: string }).reason).toBe('loopback')
  })

  it('records the blocked decision in the append-only log', async () => {
    const rows = dbm.listNavigationDecisions({ limit: 10 })
    expect(rows.some((row) => row.host.includes('news.example.org'))).toBe(true)
    expect(rows.every((row) => row.source === 'web')).toBe(true)
  })
})
