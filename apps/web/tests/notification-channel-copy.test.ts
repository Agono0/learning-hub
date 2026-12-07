/**
 * The notification channel copy, checked as data rather than as a screen.
 *
 * The panel that shows a channel row asks the catalog for four strings per channel - its name, what
 * it sends, the most it sends, and what is lost when it is off - and falls back to the core English
 * literal when a key is missing. That fallback is right for a channel added before its copy lands,
 * and it is also how an Arabic screen shows English without anything failing: the row renders, the
 * type checks, and the only symptom is the wrong language.
 *
 * So the assertions here are about the catalog itself, for every channel, in both locales. They are
 * the ones that would have caught the state this file was written for: 46 `notif.channel.*` keys in
 * English, none in Arabic, and a panel that quietly said "Reviews due" in the middle of an Arabic
 * screen. A test that read one channel would have passed; this reads the list the app iterates.
 */
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n'
import {
  NOTIFICATION_CHANNEL_IDS,
  NOTIFICATION_CHANNELS,
} from '@learning-hub/core/notification-center'
import {
  channelDescription,
  channelMaxFrequency,
  channelOffConsequence,
  channelTitle,
} from '@/components/notification-channel-copy'

const en = CATALOGS.en as Record<string, string>
const ar = CATALOGS.ar as Record<string, string>

/** The four keys a channel row asks for. */
const keysFor = (id: (typeof NOTIFICATION_CHANNEL_IDS)[number]) => ({
  title: `notif.channel.${id}.title`,
  description: `notif.channel.${id}.description`,
  maxFrequency: `notifications.channel.${id}.maxFrequency`,
  offConsequence: `notifications.channel.${id}.offConsequence`,
})

const hasArabic = (value: string) => /[\u0600-\u06FF]/.test(value)

describe('notification channel copy', () => {
  it('names every channel in both locales, in all four sentences', () => {
    const missing: string[] = []
    for (const id of NOTIFICATION_CHANNEL_IDS) {
      for (const [field, key] of Object.entries(keysFor(id))) {
        if (!en[key]) missing.push(`en ${field}: ${key}`)
        if (!ar[key]) missing.push(`ar ${field}: ${key}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('gives every Arabic sentence its own words rather than the English ones', () => {
    const untranslated: string[] = []
    const noArabic: string[] = []
    for (const id of NOTIFICATION_CHANNEL_IDS) {
      for (const [field, key] of Object.entries(keysFor(id))) {
        if (ar[key] === en[key]) untranslated.push(`${field}: ${key}`)
        if (!hasArabic(ar[key] ?? '')) noArabic.push(`${field}: ${key}`)
      }
    }
    expect(untranslated).toEqual([])
    expect(noArabic).toEqual([])
  })

  it('resolves the catalog value for a reader, not the core English literal', () => {
    const t = (key: string) => ar[key] ?? key
    const id = NOTIFICATION_CHANNEL_IDS[0]
    expect(channelTitle(t, id)).toBe(ar[`notif.channel.${id}.title`])
    expect(channelDescription(t, id)).toBe(ar[`notif.channel.${id}.description`])
    expect(channelMaxFrequency(t, id)).toBe(ar[`notifications.channel.${id}.maxFrequency`])
    expect(channelOffConsequence(t, id)).toBe(ar[`notifications.channel.${id}.offConsequence`])
  })

  it('falls back to the core English name only when the key is genuinely absent', () => {
    // A channel added before its copy lands: `t` returns the key itself, and the row still names the
    // channel instead of printing a dotted key at the reader.
    const t = (key: string) => key
    const id = NOTIFICATION_CHANNEL_IDS[0]
    expect(channelTitle(t, id)).toBe(NOTIFICATION_CHANNELS[id].title)
    expect(channelDescription(t, id)).toBe(NOTIFICATION_CHANNELS[id].description)
  })
})
