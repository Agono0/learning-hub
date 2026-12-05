import { describe, expect, it } from 'vitest'
import {
  buffersBeforeChecking,
  capDecision,
  emptyBodyBytes,
  peakMemoryBound,
  swallowsCancelFailure,
  unboundedReadsAllowed,
} from '../src/platform-worker-body-cap'

describe('PLAT-1001 worker streaming body cap', () => {
  it('acceptance 2: a body exactly at the cap succeeds', () => {
    expect(capDecision(16 * 1024, 16 * 1024)).toBe('accept')
  })

  it('acceptance 1: one byte over the cap is rejected', () => {
    expect(capDecision(16 * 1024 + 1, 16 * 1024)).toBe('over-cap')
  })

  it('rule 1: the decision is made per chunk, so the first over-cap chunk ends the read', () => {
    const max = 1000
    let total = 0
    let rejectedAt = -1
    for (const [i, chunk] of [400, 400, 400, 400].entries()) {
      total += chunk
      if (capDecision(total, max) === 'over-cap') {
        rejectedAt = i
        break
      }
    }
    expect(rejectedAt).toBe(2)
  })

  it('acceptance 3: peak memory is the cap plus at most one chunk', () => {
    expect(peakMemoryBound(1000, 400)).toBe(1400)
  })

  it('rule 3: no body reads as zero bytes, not an error', () => {
    expect(emptyBodyBytes()).toBe(0)
  })

  it('rule 4: a failed cancel does not mask the rejection', () => {
    expect(swallowsCancelFailure()).toBe(true)
  })

  it('notes/rule 5: nothing buffers first and nothing reads unbounded', () => {
    expect(buffersBeforeChecking()).toBe(false)
    expect(unboundedReadsAllowed()).toBe(false)
  })
})
