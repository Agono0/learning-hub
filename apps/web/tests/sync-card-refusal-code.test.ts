/**
 * #6445 class 2, the sync card: the stored merge message is a diagnostic, not a sentence.
 *
 * `recordMergeReport` stores whatever the caught error said - a SQLite text, a validation sentence
 * from the db package. The card painted it into `s4.el.sync.report.refused`, so the template was
 * translated and the one variable part was not: an Arabic reader was shown English.
 *
 * The fix is a code stored beside the message. The card chooses the sentence from the code, and the
 * message survives behind the row's disclosure, because a fallback that discarded it would lose the
 * only evidence anyone has for a past failure.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

const card = () =>
  readFileSync(resolve(__dirname, '../src/components/backup/SyncActivityCard.tsx'), 'utf8')

describe('the sync card says why a merge was refused', () => {
  it('chooses the sentence from the code, not from the stored message', () => {
    const src = card()
    expect(src).not.toContain('error: r.error ??')
    expect(src).toContain('refusedPayload')
    expect(src).toContain('refusedStorage')
  })

  it('keeps the message, behind a disclosure', () => {
    const src = card()
    expect(src).toContain('s4.el.sync.report.technical')
    expect(src).toContain('{r.error}')
  })

  it.each([
    's4.el.sync.report.refusedPayload',
    's4.el.sync.report.refusedStorage',
    's4.el.sync.report.technical',
  ])('%s has a sentence in both languages', (key) => {
    expect(en[key]?.length).toBeGreaterThan(5)
    expect(ar[key]?.length).toBeGreaterThan(5)
    expect(ar[key]).not.toBe(en[key])
  })
})
