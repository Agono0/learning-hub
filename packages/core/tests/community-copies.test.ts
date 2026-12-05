/** Copying an item, the credit rule, the per copier count and the withdrawn notice (SOC-703). */
import { describe, expect, it } from 'vitest'
import {
  copyWithinLimit,
  copyWritesBack,
  countRisesOnce,
  creditForOwnView,
  creditForShare,
  creditLine,
  hideSettingNote,
  withdrawnNotice,
} from '../src/community/copies'

const credit = { author: 'ann', itemId: 'ci_1', kind: 'deck' }

describe('credit', () => {
  it('names the author, the kind and the item', () => {
    expect(creditLine(credit)).toBe('ann · deck · ci_1')
  })

  it('cannot be dropped from a share, only from the copier own view', () => {
    expect(creditForShare(credit, false)).toBe('ann · deck · ci_1')
    expect(creditForShare(credit, true)).toBe('ann · deck · ci_1')
    expect(creditForOwnView(credit, false)).toBeNull()
    expect(creditForOwnView(credit, true)).toBe('ann · deck · ci_1')
    expect(hideSettingNote(false)).toBe('hidden_in_own_view_only')
  })
})

describe('count', () => {
  it('rises once per copier, not per copy', () => {
    expect(countRisesOnce(false)).toBe(true)
    expect(countRisesOnce(true)).toBe(false)
  })
})

describe('withdrawn original', () => {
  it('leaves the copy readable with a notice, and says nothing for a listed original', () => {
    expect(withdrawnNotice('unshared')).toBe('original_withdrawn')
    expect(withdrawnNotice('listed')).toBeNull()
  })
})

describe('editing and limits', () => {
  it('never writes back to the original', () => {
    expect(copyWritesBack()).toBe(false)
  })

  it('counts toward the copier own library cap', () => {
    expect(copyWithinLimit(2, 3)).toBe(true)
    expect(copyWithinLimit(3, 3)).toBe(false)
  })
})
