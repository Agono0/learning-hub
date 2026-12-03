/** What parity does not mean (AMB-3606). */
import { describe, expect, it } from 'vitest'
import {
  PARITY_STATEMENT,
  PROHIBITED_PHRASES,
  describedAs,
  whereShown,
  wordingCheck,
} from '../src/shells/parity-statement'

describe('AMB-3606 parity statement', () => {
  it('says the session and the record are the same', () => {
    expect(PARITY_STATEMENT).toMatch(/laid out for its screen/i)
    expect(PARITY_STATEMENT).toMatch(/record are the same/i)
  })

  it('claims no identity or completeness', () => {
    expect(PROHIBITED_PHRASES).toContain('feature complete')
    expect(wordingCheck('The desktop app is the full version.').clean).toBe(false)
    expect(wordingCheck('Feature complete on every shell.').clean).toBe(false)
    expect(wordingCheck(PARITY_STATEMENT).clean).toBe(true)
  })

  it('appears once above the differences table', () => {
    expect(whereShown()).toBe('help-above-differences-table')
  })

  it('describes the table as a list of differences', () => {
    expect(describedAs()).toBe('list-of-differences')
  })
})
