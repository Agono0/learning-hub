import { describe, expect, it } from 'vitest'
import {
  keepsValidSiblings,
  parseStoredSubscriptions,
  repairsDroppedEntries,
  validationDepth,
  writeOutcome,
} from '../src/platform-channel-subscriptions'

const valid = {
  manifest: { channelId: 'chan-1', title: 'Algebra' },
  localItems: [{ id: 1 }],
  localVersion: 3,
}

describe('tolerant channel subscription parsing (PLAT-970)', () => {
  it('never throws and degrades to a list (rule 1, acceptance 1)', () => {
    expect(parseStoredSubscriptions(null)).toEqual([])
    expect(parseStoredSubscriptions('')).toEqual([])
    expect(parseStoredSubscriptions('{not json')).toEqual([])
    expect(parseStoredSubscriptions('{"manifest":{}}')).toEqual([])
    expect(parseStoredSubscriptions('[null, 3, "x"]')).toEqual([])
  })

  it('keeps valid entries and drops malformed siblings (rule 2, acceptance 2)', () => {
    const raw = JSON.stringify([valid, { manifest: {}, localItems: [], localVersion: '3' }, null])
    const parsed = parseStoredSubscriptions<typeof valid>(raw)
    expect(parsed).toHaveLength(1)
    expect(parsed[0]).toEqual(valid)
    expect(keepsValidSiblings()).toBe(true)
  })

  it('stays structural and never repairs what it dropped (rules 2, 5)', () => {
    expect(validationDepth()).toBe('structural')
    expect(repairsDroppedEntries()).toBe(false)
    expect(writeOutcome(false)).toBe(false)
    expect(writeOutcome(true)).toBe(true)
  })
})
