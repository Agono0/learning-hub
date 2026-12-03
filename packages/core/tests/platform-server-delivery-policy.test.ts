import { describe, expect, it } from 'vitest'

import {
  DEFAULT_RETRY_POLICY,
  afterAttempt,
  delayBeforeAttempt,
  isRetryableStatus,
  retrySchedule,
  totalWaitMs,
} from '../src/platform-server/retry'
import { acceptsField, planDelivery, type Subscriber } from '../src/platform-server/delivery-plan'

describe('retry policy: statuses', () => {
  it('retries the transient statuses the policy names', () => {
    for (const status of [408, 429, 500, 502, 503, 504]) {
      expect(isRetryableStatus(status)).toBe(true)
    }
  })

  it("does not retry a client error that is the subscriber's own answer", () => {
    for (const status of [400, 401, 403, 404, 410, 422]) {
      expect(isRetryableStatus(status)).toBe(false)
    }
  })

  it('treats a transport failure with no status as retryable', () => {
    expect(isRetryableStatus(undefined)).toBe(true)
  })

  it('accepts a caller policy in place of the default', () => {
    const policy = { ...DEFAULT_RETRY_POLICY, retryableStatuses: [418] }
    expect(isRetryableStatus(418, policy)).toBe(true)
    expect(isRetryableStatus(500, policy)).toBe(false)
  })
})

describe('retry policy: delays', () => {
  it('doubles from the base and stops at the cap', () => {
    expect(delayBeforeAttempt(1)).toBe(1000)
    expect(delayBeforeAttempt(2)).toBe(2000)
    expect(delayBeforeAttempt(3)).toBe(4000)
    expect(delayBeforeAttempt(4)).toBe(8000)
  })

  it('caps a delay that would otherwise run past the ceiling', () => {
    expect(delayBeforeAttempt(10)).toBe(60_000)
    expect(delayBeforeAttempt(40)).toBe(60_000)
  })

  it('has no delay before the first attempt', () => {
    expect(delayBeforeAttempt(0)).toBe(0)
  })

  it('schedules one delay per retry, not per attempt', () => {
    expect(retrySchedule()).toEqual([1000, 2000, 4000, 8000])
    expect(retrySchedule()).toHaveLength(DEFAULT_RETRY_POLICY.maxAttempts - 1)
  })

  it('sums the whole wait for a policy', () => {
    expect(totalWaitMs()).toBe(15_000)
    expect(totalWaitMs({ ...DEFAULT_RETRY_POLICY, maxAttempts: 1 })).toBe(0)
  })
})

describe('retry policy: what to do after an attempt', () => {
  it('calls a 2xx a delivery and stops', () => {
    expect(afterAttempt(200, 1)).toEqual({ kind: 'delivered', status: 200 })
    expect(afterAttempt(204, 4)).toEqual({ kind: 'delivered', status: 204 })
  })

  it('retries a transient failure while the budget lasts', () => {
    expect(afterAttempt(503, 1)).toEqual({ kind: 'retry', status: 503, delayMs: 1000 })
    expect(afterAttempt(503, 3)).toEqual({ kind: 'retry', status: 503, delayMs: 4000 })
  })

  it('gives up on a non-retryable status on the first attempt', () => {
    expect(afterAttempt(404, 1)).toEqual({ kind: 'give-up', status: 404, reason: 'not-retryable' })
  })

  it('gives up when the attempts are spent and says so', () => {
    expect(afterAttempt(500, DEFAULT_RETRY_POLICY.maxAttempts)).toEqual({
      kind: 'give-up',
      status: 500,
      reason: 'attempts-exhausted',
    })
  })

  it('never retries past the last attempt of a one-attempt policy', () => {
    const policy = { ...DEFAULT_RETRY_POLICY, maxAttempts: 1 }
    expect(afterAttempt(undefined, 1, policy)).toEqual({
      kind: 'give-up',
      status: undefined,
      reason: 'attempts-exhausted',
    })
  })
})

describe('delivery plan: who hears about an event', () => {
  const event = { type: 'run.failed', payload: { workspaceId: 'ws-1', severity: 'high' } }

  it('targets the exact type and the wildcard, in declaration order', () => {
    const subscribers: Subscriber[] = [
      { id: 'all', eventType: '*' },
      { id: 'failed', eventType: 'run.failed' },
      { id: 'passed', eventType: 'run.passed' },
    ]
    const plan = planDelivery(subscribers, event)
    expect(plan.targets.map((target) => target.id)).toEqual(['all', 'failed'])
    expect(plan.skipped).toEqual([{ id: 'passed', reason: 'type-mismatch' }])
  })

  it('skips a subscriber whose filter rejects the payload', () => {
    const subscribers: Subscriber[] = [
      { id: 'high-only', eventType: 'run.failed', accepts: acceptsField('severity', 'high') },
      { id: 'low-only', eventType: 'run.failed', accepts: acceptsField('severity', 'low') },
    ]
    const plan = planDelivery(subscribers, event)
    expect(plan.targets.map((target) => target.id)).toEqual(['high-only'])
    expect(plan.skipped).toEqual([{ id: 'low-only', reason: 'rejected-by-filter' }])
  })

  it('checks the type before the filter, so a mismatch reports as a mismatch', () => {
    const subscribers: Subscriber[] = [
      { id: 'other', eventType: 'run.passed', accepts: acceptsField('severity', 'low') },
    ]
    expect(planDelivery(subscribers, event).skipped).toEqual([
      { id: 'other', reason: 'type-mismatch' },
    ])
  })

  it('is fatal on failure only when a target is critical', () => {
    expect(planDelivery([{ id: 'a', eventType: '*' }], event).fatalOnFailure).toBe(false)
    expect(planDelivery([{ id: 'a', eventType: '*', critical: true }], event).fatalOnFailure).toBe(
      true,
    )
  })

  it('is not fatal when the only critical subscriber was skipped', () => {
    const plan = planDelivery(
      [{ id: 'critical-other', eventType: 'run.passed', critical: true }],
      event,
    )
    expect(plan.targets).toEqual([])
    expect(plan.fatalOnFailure).toBe(false)
  })

  it('plans nothing when there are no subscribers', () => {
    expect(planDelivery([], event)).toEqual({ targets: [], skipped: [], fatalOnFailure: false })
  })

  it('matches a field by identity, not by loose equality', () => {
    const accepts = acceptsField('count', 1)
    expect(accepts({ type: 'x', payload: { count: 1 } })).toBe(true)
    expect(accepts({ type: 'x', payload: { count: '1' } })).toBe(false)
  })
})
