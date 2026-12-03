/** @file packages/core/tests/wording.test.ts — a toggle states what it is set to (BIN-001). */
import { describe, expect, it } from 'vitest'
import { EN_STATE_WORDS, lintWording, toggleWording } from '../src/state/wording'

describe('toggleWording', () => {
  it('names the feature and then its state', () => {
    expect(toggleWording('Notifications', 'on')).toEqual({
      label: 'Notifications',
      stateWord: 'On',
      text: 'Notifications: On',
    })
    expect(toggleWording('Dark mode', 'off').text).toBe('Dark mode: Off')
  })

  it('takes the state words from one place', () => {
    expect(toggleWording('Notifications', 'on', { on: 'مفعّل', off: 'متوقف' }).text).toBe(
      'Notifications: مفعّل',
    )
    expect(EN_STATE_WORDS.off).toBe('Off')
  })

  it('trims a label with stray spaces', () => {
    expect(toggleWording('  Notifications  ', 'on').text).toBe('Notifications: On')
  })
})

describe('lintWording', () => {
  it('passes a label that carries its state', () => {
    expect(lintWording({ label: 'Notifications: On', stateWord: 'On' })).toEqual([])
    expect(lintWording({ label: 'Dark mode off', stateWord: 'off' })).toEqual([])
  })

  it('fails a bare label with no state word', () => {
    expect(lintWording({ label: 'Notifications', stateWord: null })).toEqual([
      { code: 'state_missing', label: 'Notifications' },
    ])
  })

  it('fails a state shown only by colour, with its own code', () => {
    expect(lintWording({ label: 'Notifications', stateWord: null, colorOnly: true })).toEqual([
      { code: 'state_color_only', label: 'Notifications' },
    ])
  })

  it('fails a double negative', () => {
    expect(lintWording({ label: 'Disable notifications', stateWord: 'Off' })).toEqual([
      { code: 'double_negative', label: 'Disable notifications' },
    ])
/**
 * @file packages/core/tests/wording.test.ts
 * @description What a confirmation says (spec 16.55 CNF-002).
 *
 * The cases follow the rules in order: the button names the verb and the thing, a bulk action carries
 * its count, Cancel is the default focus, and a label that names nothing is caught.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { confirmWording, isWeakConfirmLabel } from '../src/destructive/wording'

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
    expect(wording.confirm).toBe('احذف ملاحظة')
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
