import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n/index'

/**
 * ENC-830 rule 1: the screen that shows a file's scan state must say plainly that a store
 * cannot scan an encrypted item. That screen renders `quarantine.subtitle`
 * (`apps/web/src/components/FileQuarantineStudio.tsx`), so the claim is asserted on the key
 * that actually ships, in both languages, and not on an intent.
 */
const en = CATALOGS.en as Record<string, string>
const ar = CATALOGS.ar as Record<string, string>

const subtitle = (locale: Record<string, string>) => locale['quarantine.subtitle'] ?? ''

describe('quarantine subtitle states the encrypted limit', () => {
  it('keeps the hold rule', () => {
    expect(subtitle(en)).toMatch(/not served until a scan says they are clean/)
    expect(subtitle(ar)).toMatch(/ولا تُقدَّم حتى يقول الفحص إنها سليمة/)
  })

  it('says in English that a store cannot scan an encrypted item', () => {
    expect(subtitle(en)).toMatch(/An encrypted item cannot be scanned by the store/)
  })

  it('says in Arabic that a store cannot scan an encrypted item', () => {
    expect(subtitle(ar)).toMatch(/لا يستطيع المخزن فحصه/)
  })

  it('says no scan clears it and it stays held', () => {
    expect(subtitle(en)).toMatch(/no scan clears it/)
    expect(subtitle(ar)).toMatch(/لا فحص يرفع عنه الحجز/)
  })

  it('uses the same words for the unscannable state that the state label uses', () => {
    expect(subtitle(en).toLowerCase()).toContain(
      (en['quarantine.state.unscannable'] ?? '').toLowerCase(),
    )
    expect(subtitle(ar)).toContain(ar['quarantine.state.unscannable'] ?? '')
  })

  it('does not leave the English sentence as the Arabic one', () => {
    expect(subtitle(ar)).not.toBe(subtitle(en))
    expect(subtitle(ar)).toBeTruthy()
  })
})
