/** /api/search/export over HTTP (spec 09 COL-432): who may ask, the file envelope, the refusals. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-search-export-')), 'db.sqlite')

const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })
const json = { 'content-type': 'application/json' }

let route: typeof import('@/server/handlers/search/export/route')
let db: typeof import('@learning-hub/db')
let workspaceId: string

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('@/server/handlers/search/export/route')
  workspaceId = db.createPageWorkspace('Exports', db.db).id
})

const row = (over: Record<string, unknown> = {}) => ({
  title: 'Fractions',
  author: 'Mona',
  date: '2026-02-03',
  snippet: 'a half is one of two equal parts',
  actionable: true,
  ...over,
})

const post = (body: unknown, init?: RequestInit) =>
  route.POST(
    authed('http://localhost/api/search/export', {
      method: 'POST',
      headers: json,
      body: JSON.stringify(body),
      ...init,
    }),
  )

describe('who may ask', () => {
  it('answers 401 with no credential', async () => {
    const res = await route.POST(
      new Request('http://localhost/api/search/export', {
        method: 'POST',
        headers: json,
        body: JSON.stringify({ workspaceId, query: 'x', format: 'json', rows: [] }),
      }),
    )
    expect(res.status).toBe(401)
  })

  it('answers 403 for a session pinned to another workspace', async () => {
    const session = db.createVerifiedSession(
      { actorId: 'owner', kind: 'browser', deviceLabel: 'other', workspaceId: 'w-other' },
      { db: db.db },
    )
    const res = await route.POST(
      new Request('http://localhost/api/search/export', {
        method: 'POST',
        headers: {
          ...json,
          cookie: `lh_session=${encodeURIComponent(session.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
        body: JSON.stringify({ workspaceId, query: 'x', format: 'json', rows: [row()] }),
      }),
    )
    expect(res.status).toBe(403)
  })

  it('answers 404 for a missing workspace', async () => {
    const res = await post({ workspaceId: 'w-missing', query: 'x', format: 'json', rows: [row()] })
    expect(res.status).toBe(404)
  })
})

describe('the file envelope', () => {
  it('writes the rows it was given, with the header lines', async () => {
    const res = await post({
      workspaceId,
      query: 'fractions',
      filters: ['kind:card'],
      format: 'markdown',
      rows: [row(), row({ title: 'Decimals' })],
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      fileName: string
      mimeType: string
      body: string
      rowCount: number
      leftOutCount: number
    }
    expect(body.ok).toBe(true)
    expect(body.rowCount).toBe(2)
    expect(body.leftOutCount).toBe(0)
    expect(body.fileName.endsWith('.md')).toBe(true)
    expect(body.mimeType).toContain('text/markdown')
    expect(body.body).toContain('Query: fractions')
    expect(body.body).toContain('Filters: kind:card')
    expect(body.body).toContain('Decimals')
  })

  it('leaves out rows the searcher cannot act on and counts them', async () => {
    const res = await post({
      workspaceId,
      query: 'fractions',
      format: 'json',
      rows: [row(), row({ title: 'Hidden', actionable: false })],
    })
    const body = (await res.json()) as { rowCount: number; leftOutCount: number; body: string }
    expect(body.rowCount).toBe(1)
    expect(body.leftOutCount).toBe(1)
    const parsed = JSON.parse(body.body) as { rows: { title: string }[]; leftOut: number }
    expect(parsed.rows.map((r) => r.title)).toEqual(['Fractions'])
    expect(parsed.leftOut).toBe(1)
  })

  it('writes the header in the requested locale', async () => {
    const res = await post({
      workspaceId,
      query: 'fractions',
      format: 'markdown',
      locale: 'ar',
      rows: [row()],
    })
    const body = (await res.json()) as { body: string }
    expect(stripIsolates(body.body)).toContain('الاستعلام: fractions')
  })

  it('names the query in the file name in the caller’s script', async () => {
    const res = await post({ workspaceId, query: 'كسور', format: 'json', rows: [row()] })
    const body = (await res.json()) as { fileName: string }
    expect(body.fileName).toContain('كسور')
  })
})

describe('refusals', () => {
  it('refuses an unknown format with 400 before reading rows', async () => {
    const res = await post({ workspaceId, query: 'x', format: 'xlsx', rows: [row()] })
    expect(res.status).toBe(400)
  })

  it('refuses an empty query', async () => {
    const res = await post({ workspaceId, query: '', format: 'json', rows: [row()] })
    expect(res.status).toBe(400)
  })

  it('refuses a set over the cap with the count and the cap', async () => {
    const rows = Array.from({ length: 10_001 }, () => row())
    const res = await post({ workspaceId, query: 'x', format: 'json', rows })
    expect(res.status).toBe(400)
    const body = (await res.json()) as {
      ok: boolean
      reason: string
      messageKey: string
      rowCount: number
      cap: number
    }
    expect(body.ok).toBe(false)
    expect(body.reason).toBe('too-many')
    expect(body.rowCount).toBe(10_001)
    expect(body.cap).toBe(10_000)
    expect(body.messageKey).toBe('collab.search.export.too-many')
  })

  it('refuses a set where every row was left out, with its left-out count', async () => {
    const res = await post({
      workspaceId,
      query: 'x',
      format: 'markdown',
      rows: [row({ actionable: false }), row({ actionable: false })],
    })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { reason: string; leftOutCount: number }
    expect(body.reason).toBe('empty')
    expect(body.leftOutCount).toBe(2)
  })
})
