/**
 * /api/exam-attempts/statistics: the numbers a learner reads about their own
 * sittings (spec 24/11 ARE-142 to ARE-146).
 *
 * The route tests prove the payload the screen reads: a profile with no closed
 * sitting states it, three closed sittings produce per-topic accuracy, a trend
 * and the questions missed more than once, and a profile outside the caller's
 * workspace is not found rather than answered with someone else's numbers.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-stats-')), 'r.db')

const NOW = Date.parse('2026-11-20T09:00:00.000Z')
const iso = (ms: number) => new Date(ms).toISOString()

const config = {
  timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [
      { nameEn: 'Fail', nameAr: 'راسب', from: 0, to: 0.5 },
      { nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 },
    ],
  },
  sections: [
    {
      id: 'grammar',
      nameEn: 'Grammar',
      nameAr: 'القواعد',
      count: 3,
      minutes: 20,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
    {
      id: 'reading',
      nameEn: 'Reading',
      nameAr: 'القراءة',
      count: 2,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
}

const question = (cardId: number, sectionId: string) => ({
  cardId,
  sectionId,
  type: 'mcq',
  prompt: `Q${cardId}`,
  options: ['x', 'y'],
  answerIndex: 0,
})

const paper = {
  seed: 5,
  order: ['grammar', 'reading'],
  report: {},
  sections: [
    { id: 'grammar', questions: [1, 2, 3].map((id) => question(id, 'grammar')) },
    { id: 'reading', questions: [4, 5].map((id) => question(id, 'reading')) },
  ],
}

const CARDS = [1, 2, 3, 4, 5]
const answersFor = (wrong: number[], startedMs: number) =>
  CARDS.map((cardId) => ({
    cardId,
    value: wrong.includes(cardId) ? 1 : 0,
    savedAtMs: startedMs + 60_000,
  }))

let owner: TestOwner
let emptyProfileId = 0
let profileId = 0
let STATS: typeof import('../src/server/handlers/exam-attempts/statistics/route')

const get = (qs: string) => owner.request(`/api/exam-attempts/statistics?${qs}`)

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const client = db.getDb()
  const workspaceId = 'local'
  const profile = (nameEn: string) =>
    db.examProfilesRepo.createExamProfile(
      {
        nameEn,
        nameAr: nameEn,
        regionTag: 'any',
        language: 'en',
        sourceNote: '',
        config: config as never,
      },
      { workspaceId },
    )
  emptyProfileId = profile('Untouched').id
  const live = profile('Mock')
  profileId = live.id

  const add = (startedMs: number, wrong: number[]) => {
    const correct = CARDS.length - wrong.length
    client
      .insert(db.examAttempts)
      .values({
        workspaceId,
        profileId: live.id,
        profileVersion: 1,
        configSnapshot: config as never,
        paper: paper as never,
        answers: answersFor(wrong, startedMs) as never,
        status: 'submitted',
        startedAt: iso(startedMs),
        endsAt: iso(startedMs + 3_600_000),
        submittedAt: iso(startedMs + 900_000),
        score: {
          fraction: correct / CARDS.length,
          passed: correct / CARDS.length >= 0.5,
          perSection: [
            { id: 'grammar', fraction: (3 - wrong.filter((c) => c <= 3).length) / 3 },
            { id: 'reading', fraction: (2 - wrong.filter((c) => c > 3).length) / 2 },
          ],
        } as never,
        passed: correct / CARDS.length >= 0.5,
      })
      .run()
  }
  add(NOW - 14 * 86_400_000, [3, 5])
  add(NOW - 7 * 86_400_000, [3, 5])
  add(NOW - 86_400_000, [3])

  STATS = await import('../src/server/handlers/exam-attempts/statistics/route')
})

interface Payload {
  profile: { id: number; nameEn: string }
  statistics: {
    state: string
    closedSittings: number
    topics: { id: string; questions: number; correct: number; accuracy: number | null }[]
    repeated: { items: { cardId: number; missedIn: number[] }[]; total: number }
    trend: {
      comparable: boolean
      points: { fraction: number | null }[]
      overallDelta: number | null
    }
    weakestTopicId: string | null
  }
}

describe('exam statistics route', () => {
  it('needs a profile id and refuses one that is not a number', async () => {
    expect((await STATS.GET(get(''))).status).toBe(400)
    expect((await STATS.GET(get('profileId=abc'))).status).toBe(400)
    expect((await STATS.GET(get('profileId=0'))).status).toBe(400)
  })

  it('answers not_found for a profile that is not here', async () => {
    const res = await STATS.GET(get('profileId=99999'))
    expect(res.status).toBe(404)
    expect(((await res.json()) as { code: string }).code).toBe('profile_not_found')
  })

  it('states an empty result for a profile with no closed sitting', async () => {
    const res = await STATS.GET(get(`profileId=${emptyProfileId}`))
    expect(res.status).toBe(200)
    const out = (await res.json()) as Payload
    expect(out.statistics.state).toBe('no_sittings')
    expect(out.statistics.closedSittings).toBe(0)
    expect(out.statistics.topics).toEqual([])
    expect(out.statistics.trend.comparable).toBe(false)
  })

  it('reads three closed sittings into per-topic accuracy, a trend and repeated misses', async () => {
    const res = await STATS.GET(get(`profileId=${profileId}`))
    expect(res.status).toBe(200)
    const out = (await res.json()) as Payload
    expect(out.profile.id).toBe(profileId)
    expect(out.statistics.state).toBe('ready')
    expect(out.statistics.closedSittings).toBe(3)

    const grammar = out.statistics.topics.find((t) => t.id === 'grammar')!
    // Card 3 was missed in all three sittings: 6 right of 9 asked.
    expect(grammar.questions).toBe(9)
    expect(grammar.correct).toBe(6)
    expect(grammar.accuracy).toBe(0.667)

    expect(out.statistics.trend.comparable).toBe(true)
    expect(out.statistics.trend.points.map((p) => p.fraction)).toEqual([0.6, 0.6, 0.8])
    expect(out.statistics.trend.overallDelta).toBeCloseTo(0.2, 3)

    // Card 3 missed in three sittings, card 5 in two.
    expect(out.statistics.repeated.items.map((item) => item.cardId)).toEqual([3, 5])
    expect(out.statistics.repeated.items[0]!.missedIn).toHaveLength(3)
  })
})
