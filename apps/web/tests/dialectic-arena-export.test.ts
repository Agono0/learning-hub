/**
 * GET /api/dialectic/arena/export handler integration test (DIA-708): a
 * stored debate downloads as a Markdown record with the public transcript and
 * the stored ruling, without the planted-fallacy answer key; a missing id is
 * a 404.
 * Harness shape copied from apps/web/tests/insights-handler.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-debate-export-test-')), 'debates.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  exportRoute: typeof import('../src/server/handlers/dialectic/arena/export/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules
let debateId: number

beforeAll(async () => {
  M = {
    exportRoute: await import('../src/server/handlers/dialectic/arena/export/route'),
    db: await import('@learning-hub/db'),
  }
  const row = M.db.recordDialecticDebate({
    topic: 'Is remote work better for deep focus?',
    thesisAgentRole: 'The Advocate',
    antithesisAgentRole: 'The Skeptic',
    transcript: [
      {
        id: 't1',
        speaker: 'thesis_agent',
        speakerName: 'The Advocate',
        argumentText: 'Quiet hours beat office interruptions.',
        fallaciesFlagged: ['straw_man'],
        timestamp: '2026-11-30T06:00:00.000Z',
      },
      {
        id: 't2',
        speaker: 'antithesis_agent',
        speakerName: 'The Skeptic',
        argumentText: 'Collaboration losses compound over quarters.',
        fallaciesFlagged: [],
        timestamp: '2026-11-30T06:01:00.000Z',
      },
    ],
    learnerVerdict: 'The Advocate carries the day on measured output.',
    learnerScore: 72,
  })
  debateId = row.id
})

async function get(id: number | string): Promise<Response> {
  return M.exportRoute.GET(Req(`http://localhost/api/dialectic/arena/export?id=${id}`))
}

describe('GET /api/dialectic/arena/export (DIA-708)', () => {
  it('downloads a Markdown record with transcript, ruling and score', async () => {
    const res = await get(debateId)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/markdown')
    expect(res.headers.get('content-disposition')).toBe(
      `attachment; filename="debate-${debateId}.md"`,
    )

    const body = await res.text()
    expect(body).toContain('# Debate: Is remote work better for deep focus?')
    expect(body).toContain('Thesis: The Advocate')
    expect(body).toContain('Quiet hours beat office interruptions.')
    expect(body).toContain('Collaboration losses compound over quarters.')
    expect(body).toContain('## Ruling')
    expect(body).toContain('The Advocate carries the day on measured output.')
    expect(body).toContain('Score: 72/100')
  })

  it('never exports the planted-fallacy answer key', async () => {
    const body = await (await get(debateId)).text()
    expect(body).not.toContain('straw_man')
    expect(body).not.toContain('fallaciesFlagged')
  })

  it('returns 404 for a missing debate', async () => {
    const res = await get(999999)
    expect(res.status).toBe(404)
  })

  it('rejects a non-numeric id', async () => {
    const res = await get('abc')
    expect(res.status).toBe(400)
  })
})
