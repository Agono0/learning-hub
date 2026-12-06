import { describe, expect, it } from 'vitest'
import { APP_ERROR_CODES, COPY } from '@learning-hub/core/errors'
import { CATALOGS } from '@learning-hub/core/i18n/index'

/**
 * The taxonomy's own sentences, in the reader's language.
 *
 * `packages/core/src/errors` classifies a failure and carries an English title and recovery
 * sentence for each code. The recovery half has been keyed for a while (`s4.el.failure.recovery.*`,
 * rendered by `localizedRecovery`); the title had no key, so a crash callout on an Arabic screen
 * said which part failed and then named the failure in English.
 *
 * The English side of these keys must be core's own sentence character for character, or the
 * localization quietly rewrites the copy it was only supposed to translate. That is what this pins.
 */
describe('the error taxonomy is keyed in both languages', () => {
  for (const code of APP_ERROR_CODES) {
    it(`${code}: the English title is core's own sentence`, () => {
      expect(CATALOGS.en[`s4.el.failure.title.${code}`]).toBe(COPY[code].title)
    })

    it(`${code}: the Arabic title exists and is not the English one`, () => {
      const ar = CATALOGS.ar[`s4.el.failure.title.${code}`]
      expect(ar, code).toBeTruthy()
      expect(ar, code).not.toBe(CATALOGS.en[`s4.el.failure.title.${code}`])
      expect(ar, code).not.toMatch(/[A-Za-z]{3,}/)
    })
  }

  it('the recovery sentence is keyed for every code too', () => {
    for (const code of APP_ERROR_CODES) {
      expect(CATALOGS.ar[`s4.el.failure.recovery.${code}`], code).toBeTruthy()
      expect(CATALOGS.ar[`s4.el.failure.recovery.${code}`], code).not.toMatch(/[A-Za-z]{3,}/)
    }
  })

  it('the two actions and the problem-code line are keyed', () => {
    for (const key of [
      's4.el.failure.retry',
      's4.el.failure.reload',
      's4.el.failure.problemCode',
      's4.el.failure.reportIfRepeats',
    ]) {
      expect(CATALOGS.ar[key], key).toBeTruthy()
      expect(CATALOGS.ar[key], key).not.toBe(CATALOGS.en[key])
    }
  })
})
