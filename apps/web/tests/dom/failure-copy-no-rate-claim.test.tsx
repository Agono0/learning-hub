/**
 * The server-failure sentence may reassure, but it may not claim a rate.
 *
 * It used to read "If it keeps failing, it usually fixes itself within minutes" — a claim about how
 * often a server failure clears, which nothing in the app measures. It then carried two sentences,
 * the second of which said "try again" directly above a button that says the same thing. The
 * sentence now says only that a moment is needed, and the retry control beside it is the one place
 * the action is named.
 */
import { describe, expect, it } from 'vitest'
import { classifyError } from '@learning-hub/core/errors'
import { en as s4S50En } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'

describe('the server-failure recovery sentence', () => {
  it('does not claim how often a failure clears', () => {
    const { recovery } = classifyError({ status: 500, message: 'request failed: 500' })
    expect(recovery).not.toMatch(/usually/i)
    expect(recovery).not.toMatch(/fixes itself/i)
    expect(recovery).not.toMatch(/within minutes/i)
  })

  it('leaves the action to the retry control for an unclassified failure too', () => {
    const { recovery } = classifyError(new Error('boom'))
    const retry = s4S50En['s4.failure.retry']!.toLowerCase()
    expect(recovery.toLowerCase().split(retry)).toHaveLength(1)
    expect(recovery).toMatch(/report/i)
  })

  it('leaves the action to the retry control', () => {
    const { recovery } = classifyError({ status: 500, message: 'request failed: 500' })
    // The sentence sits beside a control that already names the retry, so it does not name it.
    const retry = s4S50En['s4.failure.retry']!.toLowerCase()
    expect(recovery.toLowerCase().split(retry)).toHaveLength(1)
  })
})
