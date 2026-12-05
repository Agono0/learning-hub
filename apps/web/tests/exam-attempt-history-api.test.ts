/** GET /api/exam-attempts: history and review of closed sittings (ARE-282, ARE-283, ARE-040). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-hist-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/exam-attempts/route')
let ids: { running: number; submitted: number; expired: number } = {
  running: 0,
  submitted: 0,
  expired: 0,
}
const get = (qs: string) => new Request(`http://x/api/exam-attempts?${qs}`)
const NOW = new Date().toISOString()

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { EXAM_PROFILE_PRESETS } = await import('@learning-hub/core/exam-profiles')
  const client = db.getDb()
  const config = EXAM_PROFILE_PRESETS[0]!.config
  const profile = db.examProfilesRepo.createExamProfile(
    {
      nameEn: 'History',
      nameAr: 'السجل',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config,
    },
    { workspaceId: 'local' },
  )
  const paper = {
    seed: 1,
    order: ['s'],
    report: {},
    sections: [
      {
        id: 's',
        questions: [
          {
            cardId: 1,
            sectionId: 's',
            type: 'mcq',
            prompt: 'Q1',
            options: ['a', 'b'],
            answerIndex: 1,
          },
          { cardId: 2, sectionId: 's', type: 'typed', prompt: 'Q2', accepted: ['كتاب'] },
        ],
      },
    ],
  } as never
  const add = (status: 'running' | 'submitted' | 'expired', startedAt: string) =>
    client
      .insert(db.examAttempts)
      .values({
        profileId: profile.id,
        profileVersion: 1,
        configSnapshot: config,
        paper,
        answers: [
          { cardId: 1, value: 1, savedAtMs: Date.parse(startedAt) + 1000 },
          { cardId: 2, value: 'كتاب', savedAtMs: Date.parse(startedAt) + 2000 },
        ],
        status,
        startedAt,
        endsAt: new Date(Date.parse(startedAt) + 3_600_000).toISOString(),
        submittedAt:
          status === 'running' ? null : new Date(Date.parse(startedAt) + 600_000).toISOString(),
        score: status === 'running' ? null : ({ fraction: 1, passed: true } as never),
        passed: status === 'running' ? null : true,
      })
      .returning()
      .get().id
  ids = {
    running: add('running', NOW),
    submitted: add('submitted', new Date(Date.now() - 86_400_000).toISOString()),
    expired: add('expired', new Date(Date.now() - 2 * 86_400_000).toISOString()),
  }
  R = await import('../src/server/handlers/exam-attempts/route')
})

describe('history', () => {
  it('returns a timeline and a heatmap whose total matches the sittings', async () => {
    const res = await R.GET(get('tzOffset=0'))
    expect(res.status).toBe(200)
    const out = (await res.json()) as {
      count: number
      timeline: Array<{ month: string; events: Array<{ kind: string }> }>
      heatmap: { total: number; cells: unknown[]; table: unknown[] }
    }
    expect(out.count).toBe(3)
    expect(out.heatmap.total).toBe(3)
    expect(out.heatmap.cells).toHaveLength(365)
    expect(out.heatmap.table.length).toBeGreaterThan(0)
    const kinds = out.timeline.flatMap((m) => m.events.map((e) => e.kind)).sort()
    expect(kinds).toEqual(['expired', 'started', 'started', 'started', 'submitted'])
  })

  it('filters by profile and rejects a bad profile id', async () => {
    expect(((await (await R.GET(get('profileId=99999'))).json()) as { count: number }).count).toBe(
      0,
    )
    expect((await R.GET(get('profileId=abc'))).status).toBe(400)
  })

  it('treats a malformed tzOffset as UTC instead of failing', async () => {
    expect((await R.GET(get('tzOffset=bogus'))).status).toBe(200)
  })
})

describe('review', () => {
  it('shows the key for a closed sitting', async () => {
    const res = await R.GET(get(`id=${ids.submitted}&review=1`))
    expect(res.status).toBe(200)
    const { review } = (await res.json()) as {
      review: {
        sections: Array<{
          lines: Array<{ correct: boolean; correctIndex: number | null; accepted: string[] }>
        }>
      }
    }
    const lines = review.sections[0]!.lines
    expect(lines[0]).toMatchObject({ correct: true, correctIndex: 1 })
    expect(lines[1]).toMatchObject({ correct: true, accepted: ['كتاب'] })
  })

  it('refuses a running sitting so the key does not leak', async () => {
    const res = await R.GET(get(`id=${ids.running}&review=1`))
    expect(res.status).toBe(409)
    expect(JSON.stringify(await res.json())).not.toContain('correctIndex')
  })

  it('still answers the plain sitting read without the key', async () => {
    const out = (await (await R.GET(get(`id=${ids.running}`))).json()) as { paper: unknown }
    expect(JSON.stringify(out.paper)).not.toContain('answerIndex')
  })

  it('404s an unknown sitting and 400s a bad id', async () => {
    expect((await R.GET(get('id=999999&review=1'))).status).toBe(404)
    expect((await R.GET(get('id=zero&review=1'))).status).toBe(400)
  })
})

describe('resume and discard (ARE-237)', () => {
  const del = (qs: string) => new Request(`http://x/api/exam-attempts?${qs}`, { method: 'DELETE' })

  it('lists only open sittings with the time left and the profile name', async () => {
    const out = (await (await R.GET(get('running=1'))).json()) as {
      sittings: Array<{
        attemptId: number
        overdue: boolean
        remainingMs: number
        profileNameEn: string
      }>
    }
    expect(out.sittings.map((s) => s.attemptId)).toEqual([ids.running])
    expect(out.sittings[0]).toMatchObject({ overdue: false, profileNameEn: 'History' })
    expect(out.sittings[0]!.remainingMs).toBeGreaterThan(0)
  })

  it('refuses to discard a closed sitting and keeps it', async () => {
    expect((await R.DELETE(del(`id=${ids.submitted}`))).status).toBe(409)
    expect((await R.GET(get(`id=${ids.submitted}`))).status).toBe(200)
  })

  it('404s an unknown sitting and 400s a bad id', async () => {
    expect((await R.DELETE(del('id=999999'))).status).toBe(404)
    expect((await R.DELETE(del('id=nope'))).status).toBe(400)
  })

  it('discards an open sitting, then it is gone from the offer and from history', async () => {
    const res = await R.DELETE(del(`id=${ids.running}`))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { discarded: number }).discarded).toBe(ids.running)
    const offers = (await (await R.GET(get('running=1'))).json()) as { sittings: unknown[] }
    expect(offers.sittings).toEqual([])
    expect((await R.GET(get(`id=${ids.running}`))).status).toBe(404)
    expect(((await (await R.GET(get('tzOffset=0'))).json()) as { count: number }).count).toBe(2)
  })

  it('a second discard of the same sitting is a 404, not a silent success', async () => {
    expect((await R.DELETE(del(`id=${ids.running}`))).status).toBe(404)
  })
})

describe('review under the submit-time policy (ARE-041)', () => {
  // The learner typed the word with marks; the paper accepts it without. Strict says wrong,
  // ignore-diacritics says right, so the review can only agree with the score if it knows the policy.
  const MARKED = 'كِتَاب'
  async function sit(policy?: 'strict' | 'ignore-diacritics') {
    const db = await import('@learning-hub/db')
    const { EXAM_PROFILE_PRESETS } = await import('@learning-hub/core/exam-profiles')
    const config = EXAM_PROFILE_PRESETS[0]!.config
    const profileId = db.examProfilesRepo.listExamProfiles({
      workspaceId: 'local',
      includeArchived: true,
    })[0]!.id
    const startedAt = new Date().toISOString()
    const id = db
      .getDb()
      .insert(db.examAttempts)
      .values({
        profileId,
        profileVersion: 1,
        configSnapshot: config,
        paper: {
          seed: 1,
          order: ['s'],
          report: {},
          sections: [
            {
              id: 's',
              questions: [
                { cardId: 2, sectionId: 's', type: 'typed', prompt: 'Q', accepted: ['كتاب'] },
              ],
            },
          ],
        } as never,
        status: 'running',
        startedAt,
        endsAt: new Date(Date.now() + 3_600_000).toISOString(),
      })
      .returning()
      .get().id
    const post = new Request(`http://x/api/exam-attempts?id=${id}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        answers: [{ cardId: 2, value: MARKED, savedAtMs: Date.now() }],
        ...(policy ? { diacriticsPolicy: policy } : {}),
      }),
    })
    expect((await R.POST(post)).status).toBe(200)
    return id
  }
  const correctOf = async (id: number) => {
    const { review } = (await (await R.GET(get(`id=${id}&review=1`))).json()) as {
      review: { sections: Array<{ lines: Array<{ correct: boolean }> }> }
    }
    return review.sections[0]!.lines[0]!.correct
  }

  it('a strict sitting is reviewed strict, so the line stays wrong as it was scored', async () => {
    expect(await correctOf(await sit('strict'))).toBe(false)
  })

  it('an ignore-diacritics sitting is reviewed as right', async () => {
    expect(await correctOf(await sit('ignore-diacritics'))).toBe(true)
  })

  it('stores the policy on the sitting, defaulting to ignore-diacritics when none is sent', async () => {
    const db = await import('@learning-hub/db')
    const strict = db.examProfilesRepo.getExamAttempt(await sit('strict'), {
      workspaceId: 'local',
    })
    const none = db.examProfilesRepo.getExamAttempt(await sit(), { workspaceId: 'local' })
    expect(strict?.diacriticsPolicy).toBe('strict')
    expect(none?.diacriticsPolicy).toBe('ignore-diacritics')
  })

  it('a sitting closed before the column existed (null) is still reviewed under the default', async () => {
    expect(ids.submitted).toBeGreaterThan(0)
    const db = await import('@learning-hub/db')
    expect(
      db.examProfilesRepo.getExamAttempt(ids.submitted, { workspaceId: 'local' })?.diacriticsPolicy,
    ).toBeNull()
    expect((await R.GET(get(`id=${ids.submitted}&review=1`))).status).toBe(200)
  })
})
