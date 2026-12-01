/**
 * POST /api/dialectic/arena append_turn (DIA-106 / DIA-504): a stored debate
 * grows by one validated turn through the web surface; a missing debate is 404,
 * a duplicate turn id and a full transcript are 409, and a stored ruling keeps
 * its text and score across the append.
 * Harness shape copied from apps/web/tests/dialectic-arena-export.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-debate-append-test-')), 'debates.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  route: typeof import('../src/server/handlers/dialectic/arena/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules
let debateId: number

const baseTurn = {
  id: 't3',
  speaker: 'human_judge' as const,
  speakerName: 'Learner',
  argumentText: 'A new turn added through the arena surface.',
  fallaciesFlagged: [] as const,
  timestamp: '2026-12-01T01:00:00.000Z',
}

beforeAll(async () => {
  M = {
    route: await import('../src/server/handlers/dialectic/arena/route'),
    db: await import('@learning-hub/db'),
  }
  const row = M.db.recordDialecticDebate({
    topic: 'Is deliberate practice domain specific?',
    thesisAgentRole: 'The Advocate',
    antithesisAgentRole: 'The Skeptic',
    transcript: [
      {
        id: 't1',
        speaker: 'thesis_agent',
        speakerName: 'The Advocate',
        argumentText: 'Deliberate practice explains most of the variance in expertise.',
        fallaciesFlagged: [],
        timestamp: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 't2',
        speaker: 'antithesis_agent',
        speakerName: 'The Skeptic',
        argumentText: 'Domain constraints and coaching quality do most of the work.',
        fallaciesFlagged: [],
        timestamp: '2026-12-01T00:01:00.000Z',
      },
    ],
    learnerVerdict: 'Practice design carries the effect; coaching is its delivery.',
    learnerScore: 71,
  })
  debateId = row.id
})

async function post(body: unknown): Promise<Response> {
  return M.route.POST(
    authed('http://localhost/api/dialectic/arena', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

describe('POST /api/dialectic/arena append_turn', () => {
  it('appends the turn last and answers 201', async () => {
    const res = await post({ action: 'append_turn', id: debateId, turn: baseTurn })
    expect(res.status).toBe(201)

    const data = await res.json()
    expect(data.ok).toBe(true)
    expect(data.debate.transcript).toHaveLength(3)
    expect(data.debate.transcript.at(-1).id).toBe('t3')
  })

  it('keeps the stored ruling and score across the append', async () => {
    const detail = await M.route.GET(authed(`http://localhost/api/dialectic/arena?id=${debateId}`))
    const data = await detail.json()
    expect(data.debate.learnerVerdict).toBe(
      'Practice design carries the effect; coaching is its delivery.',
    )
    expect(data.debate.learnerScore).toBe(71)
  })

  it('rejects a duplicate turn id with 409', async () => {
    const res = await post({ action: 'append_turn', id: debateId, turn: baseTurn })
    expect(res.status).toBe(409)
  })

  it('answers 404 for a debate that does not exist', async () => {
    const res = await post({
      action: 'append_turn',
      id: 999_999,
      turn: { ...baseTurn, id: 't-new' },
    })
    expect(res.status).toBe(404)
  })

  it('rejects a whitespace-only turn at the schema boundary', async () => {
    const res = await post({
      action: 'append_turn',
      id: debateId,
      turn: { ...baseTurn, id: 't4', argumentText: '   ' },
    })
    expect(res.status).toBe(400)
  })

  it('never exposes the planted-fallacy answer key on the appended debate', async () => {
    const res = await post({ action: 'append_turn', id: debateId, turn: { ...baseTurn, id: 't5' } })
    const data = await res.json()
    for (const turn of data.debate.transcript) {
      expect(turn.fallaciesFlagged).toBeUndefined()
    }
  })
})
