/** Do not disturb for a session (AMB-3200). */
import { describe, expect, it } from 'vitest'
import {
  defaultDnd,
  duringSession,
  scope,
  summaryLine,
  touchesDeviceSettings,
} from '../src/notifications/dnd'

describe('AMB-3200 do not disturb', () => {
  it('is off by default and per session', () => {
    expect(defaultDnd()).toBe(false)
    expect(scope()).toBe('session')
  })

  it('suppresses banners and chimes while on', () => {
    expect(duringSession({ dnd: true, kind: 'banner', suppressBreakReminders: false }).shown).toBe(
      'suppressed',
    )
    expect(duringSession({ dnd: true, kind: 'chime', suppressBreakReminders: true }).shown).toBe(
      'suppressed',
    )
    expect(duringSession({ dnd: false, kind: 'banner', suppressBreakReminders: false }).shown).toBe(
      'normal',
    )
  })

  it('still shows an error as one quiet line', () => {
    expect(duringSession({ dnd: true, kind: 'error', suppressBreakReminders: false }).shown).toBe(
      'quiet-line',
    )
  })

  it('never touches the device settings', () => {
    expect(touchesDeviceSettings()).toBe(false)
  })

  it('states what is suppressed in one line', () => {
    expect(summaryLine({ dnd: false, suppressBreakReminders: false })).toMatch(/stay on/i)
    expect(summaryLine({ dnd: true, suppressBreakReminders: true })).toMatch(
      /break reminders included/i,
    )
    expect(summaryLine({ dnd: true, suppressBreakReminders: false })).toMatch(
      /except break reminders/i,
    )
  })
})
