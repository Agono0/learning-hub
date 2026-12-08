/**
 * Four English count messages read as a fixed form: "1 characters", "1 hours", "1 days".
 * Their Arabic twins already select a form, so the English was the only place the count was
 * pasted into a plural noun.
 *
 * The assertion compares the two renderings with the digits removed. A fixed form renders the
 * same sentence at one and at two, so it fails; a message that selects a form renders a different
 * noun and passes. Nothing here types a catalog sentence, so the copy can change without the test
 * lying about it.
 */
import { describe, expect, it } from 'vitest'
import { formatMessage } from '@learning-hub/core/i18n/index'
import { en as pagesEn } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'
import { ar as pagesAr } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph.ar'
import { en as callersEn } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-callers'
import { ar as callersAr } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-callers.ar'

const stripDigits = (text: string) => text.replace(/[0-9\u0660-\u0669]/g, '#')

const COUNTED: Array<[Record<string, string>, string, string]> = [
  [pagesEn, 'access.request.note-too-long', 'max'],
  [pagesEn, 'access.request.cooldown', 'hours'],
  [pagesEn, 'access.request.expired', 'days'],
  [callersEn, 's5.reading-callers.error.code.invalid_snooze', 'days'],
]

const ARABIC: Array<[Record<string, string>, string, string]> = [
  [pagesAr, 'access.request.note-too-long', 'max'],
  [pagesAr, 'access.request.cooldown', 'hours'],
  [pagesAr, 'access.request.expired', 'days'],
  [callersAr, 's5.reading-callers.error.code.invalid_snooze', 'days'],
]

describe('the English count messages select a form', () => {
  for (const [lane, key, param] of COUNTED) {
    it(`${key} reads differently at one and at two`, () => {
      const template = lane[key] ?? ''
      expect(template, `${key} is missing`).not.toBe('')
      const one = formatMessage(template, { [param]: 1 }, 'en')
      const two = formatMessage(template, { [param]: 2 }, 'en')
      expect(one, `${key} left a placeholder on screen`).not.toMatch(/[{}]/)
      expect(
        stripDigits(one),
        `${key} says the same thing at one and at two, so the count is pasted into a fixed form`,
      ).not.toBe(stripDigits(two))
    })
  }
})

describe('the Arabic twins still render', () => {
  for (const [lane, key, param] of ARABIC) {
    it(`${key} renders at one and at eleven with no placeholder left`, () => {
      const template = lane[key] ?? ''
      expect(template, `${key} is missing in Arabic`).not.toBe('')
      for (const n of [1, 11]) {
        const rendered = formatMessage(template, { [param]: n }, 'ar')
        expect(rendered, `${key} at ${n}`).not.toMatch(/[{}]/)
      }
    })
  }
})
