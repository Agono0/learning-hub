/**
 * The two English storage lines, which used to interpolate a count with no plural block while their
 * Arabic counterparts were ICU plurals (spec 13 FMT-004).
 *
 * The proof is the sentence, in both languages: a count of one used to read "1 events and 1 sessions" in
 * English while Arabic said "حدث واحد وجلسة واحدة", and a count that is not a number used to print
 * straight through the English sentence. The English entries are plurals now and the wording of both
 * languages is unchanged.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'

const en = () => createTranslator('en')
const ar = () => createTranslator('ar')

describe('the nearby storage lines', () => {
  it('agrees with a count of one in English, as Arabic already did', () => {
    expect(en().t('nearby.historyStorage.line', { events: 1, sessions: 1 })).toBe(
      '1 event and 1 session kept on this device',
    )
    expect(en().t('nearby.historyStorage.clear.body', { events: 1, sessions: 1 })).toBe(
      'This forgets 1 event and 1 session on this device. Your synced content is not touched.',
    )
    // Arabic is untouched: one event and one session, in its own words.
    expect(ar().t('nearby.historyStorage.line', { events: 1, sessions: 1 })).toContain('حدث واحد')
  })

  it('pluralises a count above one in English', () => {
    expect(en().t('nearby.historyStorage.line', { events: 3, sessions: 2 })).toBe(
      '3 events and 2 sessions kept on this device',
    )
  })

  it('renders the sentence without the figures when the count is not a number', () => {
    // The English line used to interpolate whatever it was handed ("many events and few
    // sessions"), and the plural block then refused the value outright (FMT-004 rule 3). The
    // refusal blanked the Arabic page while English rendered the same payload (#5891), so the
    // block now falls back to the `other` form with the figure left out. The reader gets a
    // sentence, and the caller's bad value never reaches the screen.
    const line = en().t('nearby.historyStorage.line', { events: 'many', sessions: 'few' })
    expect(line).not.toMatch(/many|few|NaN|\{events\}|\{sessions\}/)
    expect(line.trim().length).toBeGreaterThan(0)
  })
})
