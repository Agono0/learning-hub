import { describe, expect, it } from 'vitest'
import {
  OPERATOR_ACTIONS,
  monthlyReview,
  operatorRecord,
  recordVisibility,
  rotationWritesTheRecordFirst,
} from '../src/secrets/audit'

describe('operator record', () => {
  it('records the four fields and no value', () => {
    const result = operatorRecord({
      action: 'key_rotation',
      actor: 'op-1',
      target: 'sessionSigning',
      reason: 'scheduled',
      at: '2026-12-02T00:00:00Z',
    })
    expect(result.fields).toEqual(['actor', 'target', 'reason', 'at'])
    expect(result.holdsAValue).toBe(false)
    expect(result.record.action).toBe('key_rotation')
  })

  it('lists the five recorded actions', () => {
    expect(OPERATOR_ACTIONS).toEqual([
      'key_read_outside_startup',
      'key_rotation',
      'credential_change',
      'migration_run',
      'direct_database_write',
    ])
  })
})

describe('rotation order', () => {
  it('writes the record before the key changes', () => {
    const order = rotationWritesTheRecordFirst()
    expect(order.recordWrittenFirst).toBe(true)
    expect(order.order[0]).toBe('record')
    expect(order.order.indexOf('record')).toBeLessThan(order.order.indexOf('change_the_key'))
  })
})

describe('monthly review', () => {
  it('flags a record with no reason and one outside the window', () => {
    const review = monthlyReview([
      { action: 'key_rotation', actor: 'a', target: 't', reason: '', at: 'x' },
      { action: 'migration_run', actor: 'b', target: 't', reason: 'outside_window', at: 'x' },
      { action: 'key_rotation', actor: 'c', target: 't', reason: 'scheduled', at: 'x' },
    ])
    expect(review.withoutAReason).toBe(1)
    expect(review.outsideAChangeWindow).toBe(1)
    expect(review.needsAWrittenAnswer).toBe(true)
  })

  it('needs no answer when every record is clean', () => {
    const review = monthlyReview([
      { action: 'key_rotation', actor: 'a', target: 't', reason: 'scheduled', at: 'x' },
    ])
    expect(review.needsAWrittenAnswer).toBe(false)
  })
})

describe('visibility', () => {
  it('is readable by the operator role only', () => {
    const visibility = recordVisibility()
    expect(visibility.readableBy).toEqual(['operator'])
    expect(visibility.inTheYearlyCounts).toBe(true)
  })
})
