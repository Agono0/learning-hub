import { describe, expect, it } from 'vitest'
import { newDecompositionCandidates, weaknessRadar } from '../src/weakness'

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
    expect(radar.summary).toContain('weak')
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
    expect(radar.summary).toContain('Chain rule')
    expect(radar.overconfidentCards).toBe(2)
  })

  it('stays calm when there is nothing to report', () => {
    const radar = weaknessRadar({ skills: [], leeches: [], overconfidentCards: 0 })
    expect(radar.summary).toMatch(/keep reviewing/i)
  })
})

describe('newDecompositionCandidates', () => {
  const cand = (front: string, back: string) => ({ front, back, format: 'basic' as const })

  it('keeps everything when the deck has none of it', () => {
    const r = newDecompositionCandidates([cand('a', 'b'), cand('c', 'd')], [])
    expect(r.fresh).toHaveLength(2)
    expect(r.skipped).toBe(0)
  })

  it('drops a candidate the deck already holds, ignoring case and spacing', () => {
    const r = newDecompositionCandidates(
      [cand('  What  is X?', 'Y'), cand('other', 'z')],
      [{ front: 'what is x?', back: ' y ' }],
    )
    expect(r.fresh.map((c) => c.front)).toEqual(['other'])
    expect(r.skipped).toBe(1)
  })

  it('drops a repeat inside the same request and keeps the first', () => {
    const r = newDecompositionCandidates([cand('a', 'b'), cand('A', 'B'), cand('c', 'd')], [])
    expect(r.fresh.map((c) => c.front)).toEqual(['a', 'c'])
    expect(r.skipped).toBe(1)
  })

  it('creates nothing the second time the same set is applied', () => {
    const set = [cand('q1', 'a1'), cand('q2', 'a2')]
    const first = newDecompositionCandidates(set, [])
    const second = newDecompositionCandidates(set, first.fresh)
    expect(second.fresh).toHaveLength(0)
    expect(second.skipped).toBe(2)
  })

  it('does not confuse a front with a back', () => {
    const r = newDecompositionCandidates([cand('a', 'b')], [{ front: 'b', back: 'a' }])
    expect(r.fresh).toHaveLength(1)
  })
})
