/**
 * The English counted lines that were plain interpolation while their Arabic entries were ICU plurals.
 *
 * The proof is the sentence at a count of one and at a count above it: "1 days ago" and "1 paired
 * devices need attention" are the strings that fail before the fix. Arabic wording is unchanged.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'

const en = () => createTranslator('en')

describe('English counted lines agree with their counts', () => {
  it('nearby.historyStorage.attention', () => {
    expect(en().t('nearby.historyStorage.attention', { count: 1 })).toBe(
      '1 paired device needs attention',
    )
    expect(en().t('nearby.historyStorage.attention', { count: 3 })).toBe(
      '3 paired devices need attention',
    )
  })

  it('nearby.historyStorage.search.found', () => {
    expect(en().t('nearby.historyStorage.search.found', { count: 1 })).toBe(
      '1 match in the sync history',
    )
    expect(en().t('nearby.historyStorage.search.found', { count: 4 })).toBe(
      '4 matches in the sync history',
    )
  })

  it('nearby.preview.line', () => {
    expect(en().t('nearby.preview.line', { rows: 1, tables: 1 })).toBe(
      'A sync now would offer 1 row across 1 table',
    )
    expect(en().t('nearby.preview.line', { rows: 9, tables: 4 })).toBe(
      'A sync now would offer 9 rows across 4 tables',
    )
  })

  it('nearby.held.waiting', () => {
    expect(en().t('nearby.held.waiting', { count: 1 })).toBe('Waiting on 1 item')
    expect(en().t('nearby.held.waiting', { count: 2 })).toBe('Waiting on 2 items')
  })

  it('dash.time.daysAgo', () => {
    expect(en().t('dash.time.daysAgo', { count: 1 })).toBe('1 day ago')
    expect(en().t('dash.time.daysAgo', { count: 5 })).toBe('5 days ago')
  })

  it('dash.untested.more', () => {
    expect(en().t('dash.untested.more', { count: 1 })).toBe('and 1 more read-but-untested item.')
    expect(en().t('dash.untested.more', { count: 3 })).toBe('and 3 more read-but-untested items.')
  })

  it('security.twoFactor.days', () => {
    expect(en().t('security.twoFactor.days', { days: 1 })).toBe('1 day')
    expect(en().t('security.twoFactor.days', { days: 30 })).toBe('30 days')
  })

  it('security.session.hours', () => {
    expect(en().t('security.session.hours', { hours: 1 })).toBe('1 hour')
    expect(en().t('security.session.hours', { hours: 12 })).toBe('12 hours')
  })
})
