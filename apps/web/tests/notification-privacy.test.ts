/**
 * The notification privacy setting: the quieter default is what a notification carries until the
 * person asks for titles, quiet hours parse only when they are a real period, and the preview line
 * is the same function the notification itself uses.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  DEFAULT_NOTIFICATION_PRIVACY,
  inQuietHours,
  notificationText,
} from '@learning-hub/core/privacy/notify-shared'
import { parseQuietHours } from '../src/components/NotificationPrivacyPanel'

const en = createTranslator('en')
const ar = createTranslator('ar')

describe('notification privacy', () => {
  it('carries the generic line by default and the title only when asked', () => {
    expect(DEFAULT_NOTIFICATION_PRIVACY.showTitles).toBe(false)
    expect(notificationText(DEFAULT_NOTIFICATION_PRIVACY, 'Your daily review is ready', en)).toBe(
      en.t('privacy.notify.generic'),
    )
    expect(
      notificationText({ showTitles: true, quiet: null }, 'Your daily review is ready', en),
    ).toBe('Your daily review is ready')
  })

  it('never leaks the title in Arabic either', () => {
    expect(notificationText(DEFAULT_NOTIFICATION_PRIVACY, 'سري', ar)).toBe(
      ar.t('privacy.notify.generic'),
    )
  })

  it('parses quiet hours only when they are a real period', () => {
    expect(parseQuietHours('22-7')).toEqual({ fromHour: 22, toHour: 7 })
    expect(parseQuietHours(' 8-17 ')).toEqual({ fromHour: 8, toHour: 17 })
    expect(parseQuietHours('')).toBeNull()
    expect(parseQuietHours('22')).toBeNull()
    expect(parseQuietHours('25-7')).toBeNull()
    expect(parseQuietHours('seven')).toBeNull()
  })

  it('treats a period that runs past midnight as covering both sides', () => {
    const quiet = { fromHour: 22, toHour: 7 }
    expect(inQuietHours(quiet, 23)).toBe(true)
    expect(inQuietHours(quiet, 2)).toBe(true)
    expect(inQuietHours(quiet, 12)).toBe(false)
  })
})
