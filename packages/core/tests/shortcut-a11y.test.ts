/**
 * The single key setting (spec 04 PGS-305 rules 1 and 2): a bare printable key acts only with a
 * selection or a list focused, never in a text field, never with the setting off, never while an
 * input method composes. Chords with a modifier are not subject to the setting.
 */
import { describe, expect, it } from 'vitest'
import { needsSingleKeySetting, singleKeyAllowed } from '../src/pages/shortcut-a11y'

describe('single key shortcuts', () => {
  it('acts only with a selection or a list focused', () => {
    expect(singleKeyAllowed({ settingOn: true, focus: 'selection' })).toBe(true)
    expect(singleKeyAllowed({ settingOn: true, focus: 'list' })).toBe(true)
    expect(singleKeyAllowed({ settingOn: true, focus: 'text-field' })).toBe(false)
    expect(singleKeyAllowed({ settingOn: true, focus: 'page' })).toBe(false)
    expect(singleKeyAllowed({ settingOn: true, focus: 'dialog' })).toBe(false)
  })

  it('is off when the setting is off and while an input method composes', () => {
    expect(singleKeyAllowed({ settingOn: false, focus: 'list' })).toBe(false)
    expect(singleKeyAllowed({ settingOn: true, focus: 'list', composing: true })).toBe(false)
  })
})

describe('which chords the setting covers', () => {
  it('covers a bare printable key and not a chord with a modifier', () => {
    expect(needsSingleKeySetting('e')).toBe(true)
    expect(needsSingleKeySetting('mod+k')).toBe(false)
  })
})
