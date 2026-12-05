import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'
import {
  adviceFor,
  FIXED_COPY,
  fixedCopyKey,
  summarizeInterference,
  type InfAudit,
  type PairKind,
} from '../src/interference'

const lane = LANE_FILES['interference-page']!
const none = { onlyA: [], onlyB: [], shared: [] }
const audit = (over: Partial<InfAudit>): InfAudit =>
  ({
    scanned: 5,
    pairs: [],
    byKind: { 'near-duplicate': 0 },
    dismissed: 0,
    confirmed: 0,
    truncated: false,
    skippedWords: 0,
    skippedGroups: 0,
    unlinkedCards: 0,
    cardsAffected: 0,
    ...over,
  }) as unknown as InfAudit

describe('the interference fixed copy', () => {
  it('has an English and an Arabic catalog entry for every constant, and no two share a sentence', () => {
    for (const [key, text] of Object.entries(FIXED_COPY)) {
      expect(lane.en[key], key).toBe(text)
      expect(lane.ar[key], key).toBeTruthy()
      expect(lane.ar[key], key).not.toBe(text)
      expect(fixedCopyKey(text)).toBe(key)
    }
    expect(new Set(Object.values(FIXED_COPY)).size).toBe(Object.keys(FIXED_COPY).length)
  })

  it('is what the report and the advice actually say', () => {
    const kinds: PairKind[] = [
      'near-duplicate',
      'same-cue-different-target',
      'same-target-different-cue',
      'lookalike',
    ]
    const said = new Set<string>()
    for (const kind of kinds) {
      const a = adviceFor(kind, none, none)
      for (const line of [a.headline, ...a.steps]) said.add(line)
    }
    const pair = { kind: 'lookalike', band: 'low', evidence: { verdict: 'insufficient' } }
    for (const a of [
      audit({ scanned: 1 }),
      audit({ truncated: true, pairs: [pair] as never, byKind: { 'near-duplicate': 0 } as never }),
    ]) {
      const r = summarizeInterference(a)
      for (const line of [r.headline, ...r.advice, ...r.caveats]) said.add(line)
    }
    for (const text of Object.values(FIXED_COPY)) expect(said, text).toContain(text)
  })

  it('leaves composed text alone', () => {
    expect(fixedCopyKey('3 lookalike pair(s) across 6 cards.')).toBeNull()
  })
})
