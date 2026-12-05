import { describe, expect, it } from 'vitest'
import {
  bypassesNotificationGate,
  focusNotification,
  MAX_FOCUS_CHANNEL,
  MAX_FOCUS_TOAST_TAG,
  toastNarratesEnding,
  watcherCount,
} from '../src/platform-focus-notifier'

describe('PLAT-992 Max Focus notifier', () => {
  it('rule 1: engaged is persistent and carries the shared tag', () => {
    const engaged = focusNotification(true)
    expect(engaged.requireInteraction).toBe(true)
    expect(engaged.tag).toBe(MAX_FOCUS_TOAST_TAG)
    expect(engaged.replaces).toBe(true)
  })

  it('acceptance 1: two engages leave one toast, because both share the tag', () => {
    expect(focusNotification(true).tag).toBe(focusNotification(true).tag)
  })

  it('rule 2: unlock replaces the running toast on the same tag', () => {
    const unlocked = focusNotification(false)
    expect(unlocked.tag).toBe(focusNotification(true).tag)
    expect(unlocked.replaces).toBe(true)
    expect(unlocked.requireInteraction).toBe(false)
  })

  it('rule 2: the toast does not narrate the ending', () => {
    expect(toastNarratesEnding()).toBe(false)
  })

  it('rule 3: one app-wide watcher', () => {
    expect(watcherCount()).toBe(1)
  })

  it('rule 4: delivery goes through the gate on the max_focus channel', () => {
    expect(MAX_FOCUS_CHANNEL).toBe('max_focus')
    expect(bypassesNotificationGate()).toBe(false)
  })
})
