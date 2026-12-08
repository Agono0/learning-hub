import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { expectEnglishCopy } from './support/english-copy'

/**
 * `capture.ext.popup.staleOne` is the line the extension popup shows when one queued clip is past
 * the CRL-008 rule 5 age. It carries a day count, so the Arabic day word has to follow the count;
 * `check:plural` found it reading one frozen form (`count-not-plural: {days}`).
 *
 * English is asserted as a template plus its value (see support/english-copy). Arabic is asserted
 * as rendered sentences, because Arabic is the copy under test.
 */
const KEY = 'capture.ext.popup.staleOne'
const ar = (days: number) => createTranslator('ar').t(KEY, { days }, { isolate: false })

describe('capture.ext.popup.staleOne', () => {
  it('keeps its English template and the value it is given', () => {
    expect(expectEnglishCopy(KEY, { days: 90 })).toContain('90')
  })

  it('selects the Arabic day form instead of one frozen form', () => {
    // 90 is the only count the popup passes (apps/extension/src/popup.ts), and it is in the 11-99 band.
    expect(ar(90)).toContain('90 يومًا')
    expect(ar(11)).toContain('11 يومًا')
    expect(ar(3)).toContain('3 أيام')
    expect(ar(2)).toContain('يومين')
    expect(ar(1)).toContain('يوم واحد')
    // The defect this test exists for: one form serving every count.
    expect(ar(3)).not.toBe(ar(11).replace('11', '3'))
  })
})
