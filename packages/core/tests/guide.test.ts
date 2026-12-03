/** @file packages/core/tests/guide.test.ts — the contributor page (MNT-005). */
import { describe, expect, it } from 'vitest'
import {
  GUIDE_SECTIONS,
  everyRuleHasExample,
  missingSections,
  needsYearlyReview,
  type Guide,
} from '../src/maint/guide'

const YEAR = 365 * 24 * 60 * 60 * 1000

const guide: Guide = {
  sections: {
    rules: 'Give every control a name\nNever trap focus',
    examples: 'A named toggle\nA dialog that returns focus',
    tools: 'eslint, the a11y snapshot runner',
    links: 'the checklist, the spec index',
  },
  lastReviewedAt: 0,
}

describe('missingSections', () => {
  it('passes a complete page', () => {
    expect(missingSections(guide)).toEqual([])
  })

  it('names a missing section', () => {
    expect(missingSections({ ...guide, sections: { rules: 'x' } })).toContain('tools')
    expect(GUIDE_SECTIONS).toHaveLength(4)
  })
})

describe('needsYearlyReview', () => {
  it('asks once a year', () => {
    expect(needsYearlyReview(guide, YEAR - 1)).toBe(false)
    expect(needsYearlyReview(guide, YEAR)).toBe(true)
  })
})

describe('everyRuleHasExample', () => {
  it('wants at least one example per rule', () => {
    expect(everyRuleHasExample(guide)).toBe(true)
    expect(
      everyRuleHasExample({ ...guide, sections: { ...guide.sections, examples: 'one' } }),
    ).toBe(false)
    expect(everyRuleHasExample({ ...guide, sections: { ...guide.sections, rules: '' } })).toBe(
      false,
    )
  })
})
