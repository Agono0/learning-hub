/**
 * @file packages/core/tests/notify-shared.test.ts
 * @description What a notification says on a shared device (spec 16.46 PRO-006).
 *
 * The cases follow the rules in order: generic text by default, titles per profile, quiet hours per
 * profile including a period that runs past midnight, and the sentence that explains the risk.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import {
  DEFAULT_NOTIFICATION_PRIVACY,
  FOLLOWS_OS_LOCK_SCREEN,
  inQuietHours,
  notificationText,
  privacyForProfile,
  titlesRiskNote,
} from '../src/privacy/notify-shared'

const en = createTranslator('en')

describe('PRO-006 notification privacy on shared devices', () => {
  it('shows generic text by default', () => {
    expect(DEFAULT_NOTIFICATION_PRIVACY.showTitles).toBe(false)
    expect(notificationText(DEFAULT_NOTIFICATION_PRIVACY, 'Chapter 4 review', en)).toBe(
      'Learning HUB has something for you',
    )
  })

  it('shows the title when the profile asked for titles', () => {
    expect(notificationText({ showTitles: true, quiet: null }, 'Chapter 4 review', en)).toBe(
      'Chapter 4 review',
    )
  })

  it('keeps the choice per profile, and defaults a profile that never chose', () => {
    const prefs = { ahmed: { showTitles: true, quiet: null } }
    expect(privacyForProfile(prefs, 'ahmed').showTitles).toBe(true)
    expect(privacyForProfile(prefs, 'salma')).toEqual(DEFAULT_NOTIFICATION_PRIVACY)
  })

  it('follows the operating system on the locked screen', () => {
    expect(FOLLOWS_OS_LOCK_SCREEN).toBe(true)
  })

  it('handles quiet hours, including one that runs past midnight', () => {
    expect(inQuietHours(null, 23)).toBe(false)
    const evening = { fromHour: 22, toHour: 6 }
    expect(inQuietHours(evening, 23)).toBe(true)
    expect(inQuietHours(evening, 5)).toBe(true)
    expect(inQuietHours(evening, 6)).toBe(false)
    expect(inQuietHours(evening, 12)).toBe(false)
    const daytime = { fromHour: 9, toHour: 17 }
    expect(inQuietHours(daytime, 12)).toBe(true)
    expect(inQuietHours(daytime, 18)).toBe(false)
    expect(inQuietHours({ fromHour: 9, toHour: 9 }, 9)).toBe(false)
  })

  it('explains the risk beside the setting', () => {
    expect(titlesRiskNote(en)).toContain('anyone holding it can read a notification title')
  })
})
