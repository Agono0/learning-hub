import { describe, expect, it } from 'vitest'
import {
  PACK_TTL_DAYS_PROPOSAL,
  offlineRefusalReason,
  packExpiresAtMs,
  packIsStale,
  packSizeBytes,
  packState,
  sweepablePackIds,
} from '../src/exam-packs'
import type { ExamPaper } from '../src/exam-profiles/paper'
import type { ExamProfileConfig } from '../src/exam-profiles/types'

const DAY = 86_400_000
const NOW = Date.parse('2026-12-01T00:00:00.000Z')

const config = (over: Partial<ExamProfileConfig> = {}): ExamProfileConfig => ({
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: null,
    bands: [],
  },
  sections: [
    {
      id: 'mcq',
      nameEn: 'Multiple choice',
      nameAr: 'اختيار من متعدد',
      count: 2,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
  ...over,
})

const paper: ExamPaper = {
  seed: 1,
  order: ['mcq'],
  sections: [
    {
      id: 'mcq',
      questions: [
        {
          cardId: 1,
          sectionId: 'mcq',
          type: 'mcq',
          prompt: 'Q?',
          options: ['a', 'b'],
          answerIndex: 0,
        },
      ],
    },
  ],
  report: { seed: 1, sections: [], clean: true, summary: 'fixture' },
}

describe('pack sealing (ARE-086)', () => {
  it('a pack is startable for the proposal window, then expires', () => {
    expect(packExpiresAtMs(NOW)).toBe(NOW + PACK_TTL_DAYS_PROPOSAL * DAY)
    const fresh = {
      state: 'downloaded' as const,
      expiresAt: new Date(packExpiresAtMs(NOW)).toISOString(),
    }
    expect(packState(fresh, NOW + DAY)).toBe('downloaded')
    expect(packState(fresh, NOW + PACK_TTL_DAYS_PROPOSAL * DAY + 1)).toBe('expired')
  })

  it('a started or synced pack keeps its recorded state past expiry', () => {
    const row = { state: 'started' as const, expiresAt: new Date(NOW).toISOString() }
    expect(packState(row, NOW + 100 * DAY)).toBe('started')
    expect(packState({ ...row, state: 'synced' as const }, NOW + 100 * DAY)).toBe('synced')
  })

  it('reports the sealed payload size, paper plus config', () => {
    const size = packSizeBytes(paper, config())
    expect(size).toBeGreaterThan(0)
    expect(size).toBe(new TextEncoder().encode(JSON.stringify({ paper, config: config() })).length)
  })
})

describe('storage sweep (ARE-088 rule 2)', () => {
  it('sweeps expired packs that never started, and only those', () => {
    const expired = new Date(NOW - DAY).toISOString()
    const ids = sweepablePackIds(
      [
        { id: 1, state: 'downloaded', expiresAt: expired, startedAt: null },
        {
          id: 2,
          state: 'downloaded',
          expiresAt: new Date(NOW + DAY).toISOString(),
          startedAt: null,
        },
        {
          id: 3,
          state: 'started',
          expiresAt: expired,
          startedAt: new Date(NOW - 2 * DAY).toISOString(),
        },
        { id: 4, state: 'synced', expiresAt: expired, startedAt: null },
      ],
      NOW,
    )
    expect(ids).toEqual([1])
  })
})

describe('staleness (ARE-090 rule 2)', () => {
  it('a pack is stale only when the profile moved past its version', () => {
    expect(packIsStale({ profileVersion: 2 }, { version: 3 })).toBe(true)
    expect(packIsStale({ profileVersion: 3 }, { version: 3 })).toBe(false)
    // An archived or deleted profile leaves the pack runnable (ARE-090 rule 4).
    expect(packIsStale({ profileVersion: 2 }, null)).toBe(false)
  })
})

describe('offline refusal (ARE-089 rule 4)', () => {
  it('names the refusal only when the profile disallows offline runs', () => {
    expect(offlineRefusalReason(config())).toBeNull()
    expect(offlineRefusalReason(config({ offlineAllowed: true }))).toBeNull()
    expect(offlineRefusalReason(config({ offlineAllowed: false }))).toBe(
      'profile_disallows_offline',
    )
  })
})
