/**
 * The plan-limit refusal has one published code (ENT-003 rule 8, PAPI-005): a client keys off
 * `plan.limit.exceeded` and never off the message, which is translated.
 */
import { expect, it } from 'vitest'
import { LIMIT_REFUSAL_CODE } from '@learning-hub/core/plans'
import { API_ERROR_CODES, statusFor } from '@learning-hub/core/publicapi/errors'

it('publishes plan.limit.exceeded as a 403 the guard reuses', () => {
  expect(LIMIT_REFUSAL_CODE).toBe('plan.limit.exceeded')
  expect(API_ERROR_CODES[LIMIT_REFUSAL_CODE]).toBe(403)
  expect(statusFor(LIMIT_REFUSAL_CODE)).toBe(403)
})
