/**
 * @file packages/core/tests/wording-confirm.test.ts
 * @description What a confirmation says (spec 16.55 CNF-002).
 *
 * The cases follow the rules in order: the button names the verb and the thing, a bulk action carries
 * its count, Cancel is the default focus, and a label that names nothing is caught.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { confirmWording, isWeakConfirmLabel } from '../src/destructive/wording'

/** The catalog wraps every interpolated value in FSI/PDI for Arabic (src/i18n/isolate.ts); these cases assert the wrapped form. */
const iso = (value: string | number) => `\u2068${value}\u2069`

const en = createTranslator('en')
const ar = createTranslator('ar')

describe('CNF-002 confirm dialog wording', () => {
  it('puts the verb on the button, with the thing it acts on', () => {
    const wording = confirmWording({ verb: 'Delete', noun: 'note', nounPlural: 'notes' }, en)
    expect(wording.confirm).toBe('Delete note')
    expect(wording.cancel).toBe('Cancel')
    expect(wording.defaultFocus).toBe('cancel')
  })

  it('carries the count for a bulk action', () => {
    const wording = confirmWording(
      { verb: 'Delete', noun: 'note', nounPlural: 'notes', count: 12 },
      en,
    )
    expect(wording.confirm).toBe('Delete 12 notes')
  })

  it('treats a count of one as a single item', () => {
    const wording = confirmWording(
      { verb: 'Delete', noun: 'note', nounPlural: 'notes', count: 1 },
      en,
    )
    expect(wording.confirm).toBe('Delete note')
  })

  it('reads in Arabic', () => {
    const wording = confirmWording({ verb: 'احذف', noun: 'ملاحظة', nounPlural: 'ملاحظات' }, ar)
    expect(wording.cancel).toBe('إلغاء')
    expect(wording.confirm).toBe(`${iso('احذف')} ${iso('ملاحظة')}`)
  })

  it('catches a button that names nothing', () => {
    expect(isWeakConfirmLabel('OK')).toBe(true)
    expect(isWeakConfirmLabel(' ok ')).toBe(true)
    expect(isWeakConfirmLabel('Confirm')).toBe(true)
    expect(isWeakConfirmLabel('Yes')).toBe(true)
    expect(isWeakConfirmLabel('Delete note')).toBe(false)
    expect(isWeakConfirmLabel('احذف ملاحظة')).toBe(false)
  })
})
