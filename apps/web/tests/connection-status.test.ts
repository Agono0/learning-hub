import { describe, expect, it } from 'vitest'
import { describeConnection } from '../src/lib/connection-status'

describe('describeConnection', () => {
  it('shows Live when connected, no retry button', () => {
    expect(describeConnection('connected', null)).toMatchObject({
      tone: 'success',
      label: 'Live',
      canRetry: false,
    })
  })
  it('counts reconnect attempts', () => {
    const v = describeConnection('reconnecting', { n: 2, max: 5 })
    expect(v).toMatchObject({ tone: 'warning', label: 'Reconnecting 2 of 5', canRetry: false })
    expect(describeConnection('disconnected', null).label).toBe('Reconnecting')
  })
  it('offers Reconnect only after giving up', () => {
    expect(describeConnection('gave_up', { n: 5, max: 5 })).toMatchObject({
      tone: 'danger',
      label: 'Connection lost',
      canRetry: true,
    })
    for (const s of ['connecting', 'connected', 'reconnecting', 'error'] as const) {
      expect(describeConnection(s, null).canRetry).toBe(false)
    }
  })
})
