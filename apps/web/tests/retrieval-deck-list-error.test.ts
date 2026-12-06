/**
 * RFG-101 rule 4: a failed deck list on /retrieval-forgetting is shown to the user, with a retry, and is
 * not swallowed. The page only fetches on the client, so these checks read its source and the catalog
 * keys in both locales rather than rendering it.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator } from '@learning-hub/core/i18n/index'

const page = readFileSync(join(__dirname, '../app/retrieval-forgetting/page.tsx'), 'utf8')

describe('retrieval forgetting page: deck list failure', () => {
  it('no longer swallows a failed deck list', () => {
    expect(page).not.toContain('.catch(() => undefined)')
    expect(page).toContain('.catch(() => setDecksFailed(true))')
  })

  it('shows the failure as an alert with a retry that refetches the deck list', () => {
    expect(page).toContain('role="alert"')
    expect(page).toContain("t('rfg.decks.error')")
    expect(page).toContain("t('rfg.decks.retry')")
    expect(page).toContain('onClick={loadDecks}')
  })

  it('keeps the deck select usable on the all-decks option after a failure', () => {
    // The label is the catalog's (rfg.deck.all), so the check follows the key, not the words.
    expect(page).toContain('<option value="">')
    expect(page).toContain("t('rfg.deck.all')")
  })

  it('has EN and AR copy for both strings, and the Arabic copy is not the English text', () => {
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    for (const key of ['rfg.decks.error', 'rfg.decks.retry']) {
      expect(en(key)).not.toBe(key)
      expect(ar(key)).not.toBe(key)
      expect(ar(key)).not.toBe(en(key))
      expect(/[؀-ۿ]/.test(ar(key))).toBe(true)
    }
  })
})
