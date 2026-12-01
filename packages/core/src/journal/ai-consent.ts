/**
 * Consent before any journal text leaves the device (JRA-502).
 *
 * The rule is narrow on purpose: the learner opts in, per install, and even then only
 * the text of the one entry they asked to analyse is sent. Mood, tags, titles, dates
 * and identifiers never travel, because a reflection does not need them and they are
 * exactly what would make a leak recognisable.
 */

export interface JournalAiConsent {
  /** Explicit opt-in. Default off: nothing leaves the device until the learner says so. */
  journalText: boolean
}

/** Consent starts off. Any surface that reads it must treat a missing row as off. */
export const DEFAULT_JOURNAL_AI_CONSENT: JournalAiConsent = { journalText: false }

/** The text fields that may be sent, in the order they are labelled in the payload. */
export const JOURNAL_AI_SENT_FIELDS = ['smallWins', 'gratitude', 'worryDump'] as const

export interface JournalAiEntryText {
  smallWins?: string | null
  gratitude?: string | null
  worryDump?: string | null
}

/**
 * True only when the learner opted in AND a provider is configured. With provider
 * 'none' the reflection is built on the device, so nothing is sent either way.
 */
export function journalAiMayLeaveDevice(
  consent: JournalAiConsent | null,
  provider: string,
): boolean {
  return Boolean(consent?.journalText) && provider !== 'none'
}

/**
 * The exact text handed to the provider: the chosen entry's own words and nothing
 * else. No date, no mood, no tags, no title, no id, and no other entry.
 */
export function journalAiPayload(entry: JournalAiEntryText): string {
  const parts: string[] = []
  for (const field of JOURNAL_AI_SENT_FIELDS) {
    const value = entry[field]
    if (typeof value === 'string' && value.trim().length > 0) {
      parts.push(`${field}: ${value.trim()}`)
    }
  }
  return parts.join('\n')
}
