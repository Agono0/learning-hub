import { describe, expect, it } from 'vitest'
import { linkArrow } from '@/lib/skill-graph-copy'

describe('skill graph link arrow', () => {
  it('points right in English and left in Arabic, where the needed skill is on the right', () => {
    expect(linkArrow('en')).toBe('\u2192')
    expect(linkArrow('ar')).toBe('\u2190')
  })
})
