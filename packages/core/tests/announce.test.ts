/** @file packages/core/tests/announce.test.ts — what a reader hears when a setting changes (BIN-004). */
import { describe, expect, it } from 'vitest'
import { changeAnnouncement } from '../src/state/announce'

describe('changeAnnouncement', () => {
  it('announces the feature and its new state, politely', () => {
    expect(changeAnnouncement({ label: 'Notifications', previous: 'off', next: 'on' })).toEqual({
      key: 'a16.state.changed',
      params: { label: 'Notifications', state: 'on' },
      politeness: 'polite',
    })
  })

  it('says nothing when the value did not change', () => {
    expect(changeAnnouncement({ label: 'Notifications', previous: 'on', next: 'on' })).toBeNull()
  })

  it('is never assertive', () => {
    const result = changeAnnouncement({ label: 'Quiet hours', previous: 'on', next: 'off' })
    expect(result?.politeness).toBe('polite')
  })
})
