/** /api/ai/ask over HTTP (spec 09 COL-433): the boundary before any model call. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ai-ask-')), 'db.sqlite')

const json = { 'content-type': 'application/json' }
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

let route: typeof import('@/server/handlers/ai/ask/route')
let db: typeof import('@learning-hub/db')
let workspaceId: string
let readableId: string
let hiddenId: string

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('@/server/handlers/ai/ask/route')
  workspaceId = db.createPageWorkspace('Ask', db.db).id
  readableId = db.createStoredPage({
    workspaceId,
    title: 'Fractions',
    markdown: 'A half is one of two equal parts.',
  }).id
  hiddenId = db.createStoredPage({ workspaceId, title: 'Hidden', markdown: 'secret' }).id
})

const post = (body: unknown, init?: RequestInit) =>
  route.POST(
    authed(`http://localhost/api/ai/ask?workspaceId=${workspaceId}`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify(body),
      ...init,
    }),
  )

describe('who may ask', () => {
  it('answers 401 with no credential', async () => {
    const res = await route.POST(
      new Request(`http://localhost/api/ai/ask?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: json,
        body: JSON.stringify({ workspaceId, question: 'what is a half?', pages: [] }),
      }),
    )
    expect(res.status).toBe(401)
  })

  it('answers 403 for a session pinned to another workspace', async () => {
    const other = db.createPageWorkspace('Other', db.db).id
    const session = db.createVerifiedSession(
      { actorId: 'owner', kind: 'browser', deviceLabel: 'other', workspaceId: other },
      { db: db.db },
    )
    const res = await route.POST(
      new Request(`http://localhost/api/ai/ask?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: {
          ...json,
          cookie: `lh_session=${encodeURIComponent(session.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
        body: JSON.stringify({ workspaceId, question: 'x', pages: [] }),
      }),
    )
    expect(res.status).toBe(403)
  })

  it('answers 400 for a malformed workspace and 403 for one the caller is not in', async () => {
    const malformed = await route.POST(
      authed('http://localhost/api/ai/ask?workspaceId=w-missing', {
        method: 'POST',
        headers: json,
        body: JSON.stringify({ workspaceId: 'w-missing', question: 'x', pages: [] }),
      }),
    )
    expect(malformed.status).toBe(400)
    // A well-formed id that is not a workspace this caller belongs to is a 403, not a 404: the
    // page-scope guard refuses the seat before anything looks for the workspace.
    const absent = await route.POST(
      authed('http://localhost/api/ai/ask?workspaceId=1a2b3c4d5e6f708192a3b4c5d6e7f809', {
        method: 'POST',
        headers: json,
        body: JSON.stringify({
          workspaceId: '1a2b3c4d5e6f708192a3b4c5d6e7f809',
          question: 'x',
          pages: [],
        }),
      }),
    )
    expect(absent.status).toBe(403)
  })
})

describe('the boundary', () => {
  it('says so and answers nothing when no page in the set can be opened', async () => {
    // A page from another workspace is not readable here, so the set has nothing to answer from.
    const other = db.createPageWorkspace('Elsewhere', db.db).id
    const foreign = db.createStoredPage({ workspaceId: other, title: 'Foreign' }).id
    const res = await post({
      workspaceId,
      question: 'what is a half?',
      pages: [{ pageId: foreign, title: 'Foreign' }],
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; refused: string; message: string }
    expect(body.ok).toBe(false)
    expect(body.refused).toBe('nothing-readable')
    expect(body.message).toContain(en('collab.search.ask.nothing-readable'))
  })

  it('refuses an empty set the same way', async () => {
    const res = await post({ workspaceId, question: 'anything?', pages: [] })
    const body = (await res.json()) as { ok: boolean; refused: string }
    expect(body.ok).toBe(false)
    expect(body.refused).toBe('nothing-readable')
  })

  it('reaches the model path only when a page is readable, and reports needsSetup without one', async () => {
    // No provider is configured in this test database, so the app's own fallback answers.
    const res = await post({
      workspaceId,
      question: 'what is a half?',
      pages: [
        { pageId: readableId, title: 'Fractions' },
        { pageId: hiddenId, title: 'Hidden' },
      ],
    })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { ok: boolean; needsSetup?: boolean }
    expect(body.ok).toBe(false)
    expect(body.needsSetup).toBe(true)
  })
})
