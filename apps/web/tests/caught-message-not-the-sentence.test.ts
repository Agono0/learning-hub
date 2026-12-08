/**
 * #6445 class 2: four surfaces put a caught error's own message where the person reads a sentence.
 *
 * The branch right beside each one is already translated, so this is not a missing translation: it
 * is a line that skipped the mechanism its own file uses. `OperatorAreas` calls `t()` sixty-two
 * times and then painted `err.message` into the error line; the reading page composes six feedback
 * sentences from `e.message` and falls back to a translated one only when the error is not an Error.
 *
 * Each assertion below fails on the pre-change tree: the raw message is there, and the key is not.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ar as l6rsAr } from '@learning-hub/core/i18n/catalogs/lanes/l6-reading-sq3r.ar'
import { en as l6rsEn } from '@learning-hub/core/i18n/catalogs/lanes/l6-reading-sq3r'
import { ar as m1Ar } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages.ar'
import { en as m1En } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'
import { ar as s6akAr } from '@learning-hub/core/i18n/catalogs/lanes/s6ak-operator-areas.ar'
import { en as s6akEn } from '@learning-hub/core/i18n/catalogs/lanes/s6ak-operator-areas'
import { ar as uxAr } from '@learning-hub/core/i18n/catalogs/lanes/ui-exercises.ar'
import { en as uxEn } from '@learning-hub/core/i18n/catalogs/lanes/ui-exercises'

const read = (rel: string) => readFileSync(resolve(__dirname, '..', rel), 'utf8')

describe('a caught message is never the sentence a person reads', () => {
  it('the operator areas name the refusal instead of the error text', () => {
    const src = read('src/components/OperatorAreas.tsx')
    expect(src).not.toMatch(/err\.message/u)
    expect(src).toContain("t('s6ak.grants.refused')")
    expect(src).toContain("t('s6ak.grants.readRefused')")
  })

  it('the operator console keeps a key, as its other paths already do', () => {
    const src = read('src/components/OperatorConsole.tsx')
    expect(src).not.toMatch(/err\.message/u)
    expect(src).toContain("key: 'm1.operator.actionFailed'")
  })

  it('the rubric coach speaks the reader\u2019s language', () => {
    const src = read('src/ui/exercises/inputs.tsx')
    expect(src).not.toContain('Rubric coach unavailable')
    expect(src).not.toContain('Rubric coach request failed')
    expect(src).toContain("t.t('ux.coachUnavailable')")
    expect(src).toContain("t.t('ux.coachFailed')")
  })

  it('the reading page composes its feedback from the classification, not the message', () => {
    const src = read('app/reading/page.tsx')
    expect(src).not.toMatch(/\$\{e\.message\}/u)
    expect(src).not.toMatch(/e instanceof Error \? e\.message/u)
    expect(src).toContain('localizedRecovery')
    expect(src).toContain("tIdle('l6rs.ghost.failed')")
  })

  it.each([
    ['s6ak.grants.readRefused', s6akEn, s6akAr],
    ['m1.operator.actionFailed', m1En, m1Ar],
    ['ux.coachUnavailable', uxEn, uxAr],
    ['ux.coachFailed', uxEn, uxAr],
    ['l6rs.ghost.failed', l6rsEn, l6rsAr],
  ] as const)('%s has a sentence in both languages', (key, en, ar) => {
    expect(en[key]?.length).toBeGreaterThan(10)
    expect(ar[key]?.length).toBeGreaterThan(10)
    expect(ar[key]).not.toBe(en[key])
  })
})
