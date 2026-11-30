import { describe, expect, it } from 'vitest'
import { GENERIC_RETRY, plainFailureReason } from '../src/lib/plain-error'

describe('plainFailureReason', () => {
  it('passes a plain server sentence through', () => {
    expect(plainFailureReason(new Error('Straw Field Hat does not fit the hand slot'))).toBe(
      'Straw Field Hat does not fit the hand slot',
    )
  })
  it('hides raw error lines, stacks, status codes and empty messages', () => {
    for (const bad of [
      new Error('TypeError: x is not a function'),
      new Error('Request failed with 500'),
      new Error('boom\n    at foo (a.ts:1:2)'),
      new Error(''),
      new Error('x'.repeat(300)),
      undefined,
      null,
      {},
    ]) {
      expect(plainFailureReason(bad)).toBe(GENERIC_RETRY)
    }
  })
})
