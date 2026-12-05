/**
 * The server-failure sentence may reassure, but it may not claim a rate.
 *
 * It used to read "If it keeps failing, it usually fixes itself within minutes" — a claim about how
 * often a server failure clears, which nothing in the app measures. The sentence now points at the
 * next thing to do instead of predicting when the failure ends.
 */
import { describe, expect, it } from 'vitest'
import { classifyError } from '@learning-hub/core/errors'

describe('the server-failure recovery sentence', () => {
  it('does not claim how often a failure clears', () => {
    const { recovery } = classifyError({ status: 500, message: 'request failed: 500' })
    expect(recovery).not.toMatch(/usually/i)
    expect(recovery).not.toMatch(/fixes itself/i)
    expect(recovery).not.toMatch(/within minutes/i)
  })

  it('still says what to do next', () => {
    const { recovery } = classifyError({ status: 500, message: 'request failed: 500' })
    expect(recovery).toMatch(/try again in a few minutes/i)
  })
})
