/** GET/PUT /api/journal/reflections (spec 33, JRA-602). */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { REFLECTION_ANSWER_MAX } from '@learning-hub/core/journal'
import { ownerHeaders } from './helpers/principal'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-journal-reflections-')), 'r.db')

type Route = typeof import('../src/server/handlers/journal/reflections/route')
let route: Route
let db: typeof import('@learning-hub/db')

const req = (method: string, body?: unknown, url = 'http://localhost/api/journal/reflections') =>
  new Request(url, {
    method,
    headers: { 'content-type': 'application/json', ...ownerHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const WEEK = '2026-11-30'

beforeAll(async () => {
  route = await import('../src/server/handlers/journal/reflections/route')
  db = await import('@learning-hub/db')
})

describe('GET /api/journal/reflections', () => {
  it('returns the three prompts of the requested week and no answers yet', async () => {
    const res = await route.GET(
      req('GET', undefined, `http://localhost/api/journal/reflections?weekStart=${WEEK}`),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      weekStart: string
      prompts: string[]
      reflections: unknown[]
    }
    expect(body.weekStart).toBe(WEEK)
    expect(body.prompts).toHaveLength(3)
    expect(body.reflections).toEqual([])
  })

  it('falls back to the current week for a missing or impossible weekStart', async () => {
    for (const qs of ['', '?weekStart=not-a-day', '?weekStart=2026-02-31']) {
      const res = await route.GET(
        req('GET', undefined, `http://localhost/api/journal/reflections${qs}`),
      )
      expect(res.status).toBe(200)
      const body = (await res.json()) as { weekStart: string; prompts: string[] }
      expect(body.weekStart).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(body.prompts).toHaveLength(3)
    }
  })
})

describe('PUT /api/journal/reflections', () => {
  it('stores an answer under its week and prompt and returns it', async () => {
    const res = await route.PUT(
      req('PUT', {
        weekStart: WEEK,
        promptIndex: 1,
        promptText: 'Which card keeps slipping?',
        answer: '  The FSRS intervals.  ',
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      removed: boolean
      reflection: { answer: string; promptIndex: number; weekStart: string }
    }
    expect(body.removed).toBe(false)
    expect(body.reflection.answer).toBe('The FSRS intervals.')
    expect(body.reflection.promptIndex).toBe(1)
    expect(body.reflection.weekStart).toBe(WEEK)

    const listed = await route.GET(
      req('GET', undefined, `http://localhost/api/journal/reflections?weekStart=${WEEK}`),
    )
    const listedBody = (await listed.json()) as { reflections: { answer: string }[] }
    expect(listedBody.reflections.map((r) => r.answer)).toEqual(['The FSRS intervals.'])
  })

  it('uses the week prompt as the stored wording when the client sends none', async () => {
    const res = await route.PUT(req('PUT', { weekStart: WEEK, promptIndex: 2, answer: 'kept' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { reflection: { promptText: string } }
    expect(body.reflection.promptText.length).toBeGreaterThan(0)
  })

  it('clearing an answer removes the row instead of storing a blank one', async () => {
    const res = await route.PUT(req('PUT', { weekStart: WEEK, promptIndex: 1, answer: '   ' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { removed: boolean; reflection: null }
    expect(body.removed).toBe(true)
    expect(body.reflection).toBeNull()
    const rows = db.listJournalReflections(WEEK)
    expect(rows.map((r) => r.promptIndex)).toEqual([2])
  })

  it('accepts an answer of exactly REFLECTION_ANSWER_MAX and refuses one character more', async () => {
    const ok = await route.PUT(
      req('PUT', { weekStart: WEEK, promptIndex: 1, answer: 'a'.repeat(REFLECTION_ANSWER_MAX) }),
    )
    expect(ok.status).toBe(200)
    const tooLong = await route.PUT(
      req('PUT', {
        weekStart: WEEK,
        promptIndex: 1,
        answer: 'a'.repeat(REFLECTION_ANSWER_MAX + 1),
      }),
    )
    expect(tooLong.status).toBe(400)
    const body = (await tooLong.json()) as { errors: string[] }
    expect(body.errors).toEqual([`An answer must be at most ${REFLECTION_ANSWER_MAX} characters.`])
  })

  it('rejects a prompt index outside the week with a 400', async () => {
    const res = await route.PUT(req('PUT', { weekStart: WEEK, promptIndex: 3, answer: 'x' }))
    expect(res.status).toBe(400)
  })

  it('rejects a weekStart that is not a real day with a 400', async () => {
    const res = await route.PUT(
      req('PUT', { weekStart: '2026-02-31', promptIndex: 0, answer: 'x' }),
    )
    expect(res.status).toBe(400)
  })
})
