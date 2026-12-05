import { describe, expect, it } from 'vitest'
import {
  STANDARD_EPISTEMIC_CODES,
  accumulateStanzaCoOccurrences,
  buildEpistemicDiscourseModel,
  type DiscourseUtterance,
} from '../src/epistemic'

const utt = (i: number, appliedCodes: string[]): DiscourseUtterance => ({
  id: `u${i}`,
  unitId: 'unit',
  conversationId: 'c',
  lineIndex: i,
  timestamp: '2026-11-30T00:00:00.000Z',
  speaker: 'Learner',
  text: `line ${i}`,
  appliedCodes,
})
// Two codes four lines apart: a stanza of 4 joins them, a stanza of 2 does not.
const lines = [
  utt(0, ['code_domain_principle']),
  utt(1, []),
  utt(2, []),
  utt(3, ['code_causal_reasoning']),
]
const total = (edges: { rawCount: number }[]) => edges.reduce((n, e) => n + e.rawCount, 0)

const density = (m: { trajectory: { phase: string; networkDensity: number }[] }) =>
  m.trajectory.find((p) => p.phase === 'autonomous_mastery')!.networkDensity

describe('stanza window (RSN-111)', () => {
  it('a wider window joins codes a narrower one keeps apart', () => {
    const narrow = accumulateStanzaCoOccurrences(lines, STANDARD_EPISTEMIC_CODES, {
      windowSize: 2,
      windowType: 'moving_stanza',
    })
    const wide = accumulateStanzaCoOccurrences(lines, STANDARD_EPISTEMIC_CODES, {
      windowSize: 4,
      windowType: 'moving_stanza',
    })
    expect(total(narrow.edges)).toBe(0)
    expect(total(wide.edges)).toBeGreaterThan(0)
  })

  it('buildEpistemicDiscourseModel passes the window through and defaults to 4', () => {
    const narrow = buildEpistemicDiscourseModel(
      'm',
      't',
      'd',
      lines,
      STANDARD_EPISTEMIC_CODES,
      undefined,
      { windowSize: 2, windowType: 'moving_stanza' },
    )
    const dflt = buildEpistemicDiscourseModel('m', 't', 'd', lines, STANDARD_EPISTEMIC_CODES)
    expect(density(narrow)).toBe(0)
    expect(density(dflt)).toBeGreaterThan(0)
  })
})
