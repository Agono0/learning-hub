import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-feynman-grade-')), 'f.db')

let generateCalls = 0
vi.mock('@/lib/ai', () => {
  class AIUnavailableError extends Error {}
  return {
    AIUnavailableError,
    requireAI: async () => ({
      generateJSON: async () => {
        generateCalls += 1
        return {
          coverage: 70,
          misconceptions: [],
          gaps: ['why'],
          suggestedCards: [{ front: 'Q1', back: 'A1' }],
        }
      },
    }),
  }
})

type Grade = typeof import('../src/server/handlers/ai/feynman/grade/route')
let grade: Grade
let db: typeof import('@learning-hub/db')
let sessionId: number

const post = (body: unknown) =>
  grade.POST(
    Req('http://localhost/api/ai/feynman/grade', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  grade = await import('../src/server/handlers/ai/feynman/grade/route')
  db = await import('@learning-hub/db')
  sessionId = db.createChatSession({
    kind: 'feynman',
    title: 'Heat',
    messages: [{ role: 'user', content: 'Heat flows from hot to cold.' }],
  }).id
})

const count = (table: 'xp_events' | 'cards') =>
  (db.getDb().$client.prepare(`select count(*) as n from ${table}`).get() as { n: number }).n

describe('APT-502 teach-back grade runs its rewards once per session', () => {
  it('first grade: one XP row and one gap-card', async () => {
    const res = await post({ sessionId })
    expect(res.status).toBe(200)
    const data = (await res.json()) as { createdCards: number[]; alreadyRewarded?: boolean }
    expect(data.createdCards).toHaveLength(1)
    expect(data.alreadyRewarded).toBeUndefined()
    expect(count('xp_events')).toBe(1)
    expect(count('cards')).toBe(1)
  })

  it('regrade: score refreshed, no second XP row, no repeat cards', async () => {
    const res = await post({ sessionId })
    expect(res.status).toBe(200)
    const data = (await res.json()) as { createdCards: number[]; alreadyRewarded?: boolean }
    expect(data.alreadyRewarded).toBe(true)
    expect(data.createdCards).toEqual([])
    expect(count('xp_events')).toBe(1)
    expect(count('cards')).toBe(1)
  })

  it('an empty session is refused before any model call', async () => {
    const empty = db.createChatSession({ kind: 'feynman', title: 'Empty', messages: [] }).id
    const before = generateCalls
    const res = await post({ sessionId: empty })
    expect(res.status).toBe(400)
    expect(generateCalls).toBe(before)
  })

  it('APT-503: an unknown deckId is a 404 before any model call', async () => {
    const before = generateCalls
    const res = await post({ sessionId, deckId: 99999 })
    expect(res.status).toBe(404)
    expect(generateCalls).toBe(before)
  })
})
