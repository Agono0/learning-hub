import { describe, expect, it } from 'vitest'
import { reviewSuggestion } from '../src/prompts/review'

describe('review prompt (NDG-003)', () => {
  it('shows the count and opens a session', () => {
    const suggestion = reviewSuggestion(7, { enabled: true })
    expect(suggestion.params).toEqual({ count: '7' })
    expect(suggestion.action).toBe('start_review')
  })

  it('says nothing when nothing is due', () => {
    expect(reviewSuggestion(0, { enabled: true }).show).toBe(false)
  })

  it('carries no streak or day count', () => {
    expect(Object.keys(reviewSuggestion(7, { enabled: true }).params)).toEqual(['count'])
  })

  it('can be turned off', () => {
    expect(reviewSuggestion(7, { enabled: false }).show).toBe(false)
  })
})
