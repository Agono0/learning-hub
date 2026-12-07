import { describe, expect, it } from 'vitest'
import { LEECH_LAPSE_THRESHOLD } from '../src/doctor'
import {
  candidateKeys,
  partitionDuplicateCandidates,
  weaknessRadar,
  weaknessTrend,
} from '../src/weakness'

describe('weaknessRadar', () => {
  it('ranks skills weakest-first and ignores unattempted ones', () => {
    const radar = weaknessRadar({
      skills: [
        { skillId: 1, name: 'fresh', pKnown: 0.05, attempts: 1 }, // below minAttempts
        { skillId: 2, name: 'weak', pKnown: 0.3, attempts: 5 },
        { skillId: 3, name: 'strong', pKnown: 0.9, attempts: 20 },
        { skillId: 4, name: 'mid', pKnown: 0.6, attempts: 9 },
      ],
      leeches: [],
      overconfidentCards: 0,
    })
    expect(radar.skills.map((s) => s.name)).toEqual(['weak', 'mid', 'strong'])
    expect(radar.summary.key).toBe('cls.mock.radar.skill')
    expect(radar.summary.params?.skill).toBe('weak')
    // The raw percentage, not a rounded string: the screen's number block rounds and writes it.
    expect(radar.summary.params?.pct).toBeCloseTo(30)
  })

  it('ranks leeches by lapses and names the worst in the summary', () => {
    const radar = weaknessRadar({
      skills: [{ skillId: 1, name: 's', pKnown: 0.4, attempts: 4 }],
      leeches: [
        { cardId: 11, lapses: 8, preview: 'Derivative of sin' },
        { cardId: 12, lapses: 14, preview: 'Chain rule' },
      ],
      overconfidentCards: 2,
    })
    expect(radar.leeches.map((l) => l.cardId)).toEqual([12, 11])
    // The count travels as a number: a plural block selects on it, and the screen writes the digits.
    expect(radar.summary).toEqual({
      key: 'cls.mock.radar.skillAndLeech',
      params: { skill: 's', leech: 'Chain rule', count: 14 },
    })
    expect(radar.overconfidentCards).toBe(2)
  })

  it('stays calm when there is nothing to report', () => {
    const radar = weaknessRadar({ skills: [], leeches: [], overconfidentCards: 0 })
    expect(radar.summary).toEqual({ key: 'cls.mock.radar.none' })
  })

  it('names a card without a preview by its number, in its own message', () => {
    const radar = weaknessRadar({
      skills: [],
      leeches: [{ cardId: 42, lapses: LEECH_LAPSE_THRESHOLD }],
      overconfidentCards: 0,
    })
    expect(radar.summary).toEqual({
      key: 'cls.mock.radar.leech',
      params: { leech: { key: 'cls.mock.cardRef', params: { id: 42 } } },
    })
  })
})

describe('weaknessTrend', () => {
  const p = (day: string, leechCount: number, overconfidentCards: number) => ({
    day,
    leechCount,
    overconfidentCards,
  })

  it('is unknown with no snapshot and with only one', () => {
    expect(weaknessTrend([]).leechCount.direction).toBe('unknown')
    const one = weaknessTrend([p('2026-12-02', 4, 2)])
    expect(one.leechCount).toEqual({ latest: 4, previous: null, delta: null, direction: 'unknown' })
    expect(one.lastChecked).toBe('2026-12-02')
  })

  it('reads a lower count as improving and a higher one as worsening', () => {
    const t = weaknessTrend([p('2026-12-02', 3, 5), p('2026-12-01', 6, 2)])
    expect(t.leechCount).toMatchObject({ delta: -3, direction: 'improving' })
    expect(t.overconfidentCards).toMatchObject({ delta: 3, direction: 'worsening' })
    expect(t.points).toBe(2)
  })

  it('is steady when the two newest are equal and ignores older snapshots', () => {
    const t = weaknessTrend([p('2026-12-03', 4, 1), p('2026-12-02', 4, 1), p('2026-12-01', 9, 9)])
    expect(t.leechCount.direction).toBe('steady')
    expect(t.overconfidentCards.delta).toBe(0)
  })
})

describe('one leech threshold (spec 46.06 MTC-605)', () => {
  it('names a leech at the shared threshold, not at a second number', () => {
    const radar = weaknessRadar({
      skills: [{ skillId: 1, name: 'weak', pKnown: 0.2, attempts: 9 }],
      leeches: [{ cardId: 12, lapses: LEECH_LAPSE_THRESHOLD, preview: 'Raft leader commit' }],
      overconfidentCards: 0,
    })
    expect(radar.summary.key).toBe('cls.mock.radar.skillAndLeech')
    expect(radar.summary.params?.leech).toBe('Raft leader commit')
  })

  it('does not call a card below the threshold the worst leech', () => {
    const radar = weaknessRadar({
      skills: [{ skillId: 1, name: 'weak', pKnown: 0.2, attempts: 9 }],
      leeches: [{ cardId: 12, lapses: LEECH_LAPSE_THRESHOLD - 1, preview: 'nearly' }],
      overconfidentCards: 0,
    })
    expect(radar.summary.key).not.toBe('cls.mock.radar.skillAndLeech')
    expect(radar.summary.params?.skill).toBe('weak')
  })
})

describe('duplicate decomposition candidates (spec 46.06 MTC-605)', () => {
  const a = { front: 'What is a Raft term?', back: 'A logical clock', format: 'basic' as const }
  const b = { front: 'Paxos phase 2', back: 'Accept', format: 'basic' as const }

  it('keys ignore case and extra whitespace', () => {
    expect(candidateKeys([a])).toEqual(
      candidateKeys([{ ...a, front: '  what is a RAFT   term? ', back: 'A logical clock' }]),
    )
  })

  it('skips a candidate the deck already holds', () => {
    const { fresh, duplicates } = partitionDuplicateCandidates(candidateKeys([a]), [a, b])
    expect(fresh).toEqual([b])
    expect(duplicates).toEqual([a])
  })

  it('writes one copy when the same candidate appears twice in one request', () => {
    const { fresh, duplicates } = partitionDuplicateCandidates([], [a, a, b])
    expect(fresh).toEqual([a, b])
    expect(duplicates).toEqual([a])
  })

  it('treats a cloze and a basic card with the same text as different cards', () => {
    const cloze = { ...a, format: 'cloze' as const }
    const { fresh } = partitionDuplicateCandidates(candidateKeys([a]), [cloze])
    expect(fresh).toEqual([cloze])
  })
})
