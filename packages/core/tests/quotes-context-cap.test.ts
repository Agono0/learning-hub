/** QTS-201: the quote context line is capped at 140 characters, in one place. */
import { describe, expect, it } from 'vitest'
import { QUOTE_CONTEXT_MAX } from '../src/quotes'

describe('quote context cap', () => {
  it('is 140 characters', () => {
    expect(QUOTE_CONTEXT_MAX).toBe(140)
  })
})
