/**
 * The three channels newer than the `notif.channel` family carry their own copy.
 *
 * `billing_renewal`, `capture_waiting` and `course_announcement` were added to NOTIFICATION_CHANNELS
 * after the `notif.channel.*` family was written, so they had no entry and NotificationCenter's
 * `copy(key, fallback)` printed the English literal in both locales. These keys are written, not
 * restored: no commit deleted them.
 */
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n'
import { NOTIFICATION_CHANNELS } from '@learning-hub/core'

const NEWER = ['billing_renewal', 'capture_waiting', 'course_announcement'] as const

describe('the channels newer than the notif.channel family', () => {
  it.each(NEWER)('%s has a title and a description in both locales', (id) => {
    for (const kind of ['title', 'description'] as const) {
      const key = `notif.channel.${id}.${kind}`
      const english = CATALOGS.en[key]
      const arabic = CATALOGS.ar[key]
      expect(english, `en has no copy for ${key}`).toBeTruthy()
      expect(arabic, `ar has no copy for ${key}`).toBeTruthy()
      expect(arabic).not.toBe(english)
    }
  })

  it.each(NEWER)('%s keeps the English literal as its title, so nothing was renamed', (id) => {
    expect(CATALOGS.en[`notif.channel.${id}.title`]).toBe(NOTIFICATION_CHANNELS[id].title)
  })
})
