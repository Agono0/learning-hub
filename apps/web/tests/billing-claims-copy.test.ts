/**
 * The tax-exemption claim screen has its words in both languages (TXE-001, spec 15.45).
 *
 * The section (`apps/web/src/components/billing/ExemptionsSection.tsx`) is the first surface to paint
 * these keys, so a missing or misspelt key would not fail anywhere else: the translator would hand
 * back the key itself and the screen would read `billing.claims.title` at a workspace owner. This
 * pins every key the section calls, in English and in Arabic, so a key that lands in the lane without
 * its Arabic entry fails here instead of in the Arabic interface.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator, ensureCatalog } from '@learning-hub/core/i18n/index'

/** Every key `ExemptionsSection` paints, in the order the section uses them. */
const KEYS = [
  'billing.claims.title',
  'billing.claims.pending-note',
  'billing.claims.empty',
  'billing.claims.kind',
  'billing.claims.authority',
  'billing.claims.evidence',
  'billing.claims.submit',
  'billing.claims.owner-only',
] as const

describe('the tax-exemption claim screen copy', () => {
  it('resolves every key in English', () => {
    const t = createTranslator('en').t
    for (const key of KEYS) {
      const value = t(key)
      expect(value, key).not.toBe(key)
      expect(value.trim(), key).not.toBe('')
    }
  })

  it('resolves every key in Arabic, translated rather than falling back to English', async () => {
    await ensureCatalog('ar')
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    for (const key of KEYS) {
      const value = ar(key)
      expect(value, key).not.toBe(key)
      expect(value, key).not.toBe(en(key))
    }
  })

  it('names the exemption state the claim is in', () => {
    const t = createTranslator('en').t
    expect(t('billing.records.exemption.pending')).toBe('pending review')
    expect(t('billing.records.exemption.verified')).toBe('verified')
  })
})
