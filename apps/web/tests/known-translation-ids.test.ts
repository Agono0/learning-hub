import { describe, expect, it } from 'vitest'
import { createAppTranslator } from '../src/lib/app-translator'
import { tKnown } from '../src/lib/t-known'
import { QUALITY_COPY } from '../src/components/quality-checks-copy'
import {
  QUALITY_RULE_KEYS,
  BUDGET_ACTION_KEYS,
  OUTAGE_REASON_KEYS,
  OUTAGE_VERDICT_KEYS,
  TARGET_REFUSAL_KEYS,
  CERTIFICATE_REASON_KEYS,
  CERTIFICATE_RULE_KEYS,
} from '../src/components/diagnostic-copy-keys'
import { A11Y_RULES } from '@learning-hub/core/quality-suites'
import { budgetAction, budgetState, isOutage } from '@learning-hub/core/reliability'
import { SIZE_FAMILIES, type SizeFamily } from '@learning-hub/core/diagnostics/size'
import { en as capacityEn } from '@learning-hub/core/i18n/catalogs/lanes/w2-diagnostics-space'
import { ar as capacityAr } from '@learning-hub/core/i18n/catalogs/lanes/w2-diagnostics-space.ar'

const CAPACITY_FAMILY_KEYS = Object.fromEntries(
  SIZE_FAMILIES.map((family) => [family, `diagnostics.space.family.${family}`]),
) as Record<SizeFamily, `diagnostics.space.family.${SizeFamily}`>

const maps = [
  BUDGET_ACTION_KEYS,
  OUTAGE_REASON_KEYS,
  OUTAGE_VERDICT_KEYS,
  TARGET_REFUSAL_KEYS,
  CERTIFICATE_REASON_KEYS,
  CERTIFICATE_RULE_KEYS,
]

describe('known translation ids', () => {
  for (const locale of ['en', 'ar'] as const) {
    it(`resolves every mapped id in ${locale}`, () => {
      const { t } = createAppTranslator(locale, 'auto')
      for (const map of maps) {
        for (const [id, key] of Object.entries(map)) {
          const value = tKnown(t, map, id, 'exam.verify.notValid')
          expect(value).toBe(t(key))
          expect(value).not.toBe(key)
          expect(value.length).toBeGreaterThan(0)
          if (locale === 'ar') expect(value).toMatch(/[\u0600-\u06ff]/)
        }
      }
      for (const id of A11Y_RULES) {
        const value = tKnown((key) => QUALITY_COPY[locale][key], QUALITY_RULE_KEYS, id, 'pageFound')
        expect(value).toBe(QUALITY_COPY[locale][QUALITY_RULE_KEYS[id]])
        expect(value.length).toBeGreaterThan(0)
      }
    })

    it(`uses existing fallback copy for unknown and inherited ids in ${locale}`, () => {
      const { t } = createAppTranslator(locale, 'auto')
      for (const id of ['future-id', '__proto__', 'constructor', 'toString', '']) {
        for (const map of maps) {
          expect(tKnown(t, map, id, 'exam.verify.notValid')).toBe(t('exam.verify.notValid'))
        }
        expect(tKnown((key) => QUALITY_COPY[locale][key], QUALITY_RULE_KEYS, id, 'pageFound')).toBe(
          QUALITY_COPY[locale].pageFound,
        )
      }
    })
  }

  it('maps every capacity family to an existing English and Arabic key', () => {
    for (const [locale, catalog] of [
      ['en', capacityEn],
      ['ar', capacityAr],
    ] as const) {
      const { t } = createAppTranslator(locale, 'auto')
      for (const family of SIZE_FAMILIES) {
        const key = CAPACITY_FAMILY_KEYS[family]
        const value = tKnown(t, CAPACITY_FAMILY_KEYS, family, 'diagnostics.space.family.rest')
        expect(value).toBe(catalog[key])
        expect(value).toBe(t(key))
        expect(value).not.toBe(key)
        expect(value.length).toBeGreaterThan(0)
        if (locale === 'ar') expect(value).toMatch(/[\u0600-\u06ff]/)
      }
      for (const id of ['future-family', '__proto__', 'constructor', 'toString', '']) {
        expect(tKnown(t, CAPACITY_FAMILY_KEYS, id, 'diagnostics.space.family.rest')).toBe(
          t('diagnostics.space.family.rest'),
        )
      }
    }
  })

  it('maps each budget action produced by core', () => {
    for (const failed of [0, 60, 100, 200]) {
      const decision = budgetAction(budgetState({ surface: 'web', total: 100000, failed }))
      expect(BUDGET_ACTION_KEYS[decision.action]).toBe(`reliability.${decision.messageKey}`)
    }
  })

  it('maps outage reasons including the definition-met result', () => {
    for (const surface of ['web', 'worker', 'sync', 'ai', 'updates'] as const) {
      for (const minutes of [0, 1000]) {
        for (const failed of [0, 100000]) {
          const result = isOutage({ surface, minutes, failed, total: 100000 })
          expect(OUTAGE_REASON_KEYS[result.reason]).toBeDefined()
        }
      }
    }
  })
})
