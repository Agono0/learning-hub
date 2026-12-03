/** The quiet break nudge (AMB-2501). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_NUDGE_FORM,
  NUDGE_FORMS,
  SNOOZE_MINUTES,
  afterIgnored,
  announcement,
  reminderAt,
  snooze,
} from '../src/focus/breaks/nudge'

const base = { strictLockActive: false, alreadyRemindedThisBoundary: false }

describe('AMB-2501 nudge', () => {
  it('has four forms with a silent default', () => {
    expect(NUDGE_FORMS).toHaveLength(4)
    expect(DEFAULT_NUDGE_FORM).toBe('scene')
    expect(reminderAt({ ...base, form: DEFAULT_NUDGE_FORM })).toEqual({
      sound: false,
      banner: false,
      sceneChange: true,
    })
  })

  it('maps each form to its parts', () => {
    expect(reminderAt({ ...base, form: 'chime' })?.sound).toBe(true)
    expect(reminderAt({ ...base, form: 'banner' })?.banner).toBe(true)
    expect(reminderAt({ ...base, form: 'chime-and-banner' })).toMatchObject({
      sound: true,
      banner: true,
    })
  })

  it('shows once per boundary and never under a strict lock', () => {
    expect(reminderAt({ ...base, form: 'banner', alreadyRemindedThisBoundary: true })).toBeNull()
    expect(
      reminderAt({ form: 'banner', strictLockActive: true, alreadyRemindedThisBoundary: false }),
    ).toBeNull()
  })

  it('never repeats or escalates when ignored', () => {
    expect(afterIgnored()).toEqual({ repeats: false, escalates: false, changesScene: false })
  })

  it('offers one five minute snooze per boundary', () => {
    expect(snooze({ alreadySnoozedThisBoundary: false })).toEqual({
      offered: true,
      minutes: SNOOZE_MINUTES,
    })
    expect(snooze({ alreadySnoozedThisBoundary: true }).offered).toBe(false)
  })

  it('announces once, politely, and is keyboard dismissible', () => {
    expect(announcement()).toEqual({ screenReaderTimes: 1, polite: true, keyboardDismiss: true })
  })
})
