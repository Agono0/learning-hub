import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  backdropDismisses,
  tabDomId,
  tabPanelDomId,
  tabPanelProps,
  toggleStateKey,
  toggleThumbClass,
} from '@/lib/control-a11y'

describe('toggle state word and RTL thumb (UIK-001)', () => {
  it('picks the on and off keys', () => {
    expect(toggleStateKey(true)).toBe('ui.toggle.on')
    expect(toggleStateKey(false)).toBe('ui.toggle.off')
  })
  it('has the state words in English and Arabic', () => {
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    expect(en('ui.toggle.on')).toBe('On')
    expect(en('ui.toggle.off')).toBe('Off')
    expect(ar('ui.toggle.on')).not.toBe('ui.toggle.on')
    expect(ar('ui.toggle.off')).not.toBe('ui.toggle.off')
    expect(ar('ui.toggle.on')).not.toBe(en('ui.toggle.on'))
  })
  it('flips the thumb in RTL for both states', () => {
    expect(toggleThumbClass(true)).toBe('translate-x-2 rtl:-translate-x-2')
    expect(toggleThumbClass(false)).toBe('-translate-x-2 rtl:translate-x-2')
  })
})

describe('tab and panel ids (UIK-002)', () => {
  it('pairs a tab with its panel', () => {
    const p = tabPanelProps('study', 'cards')
    expect(p.id).toBe(tabPanelDomId('study', 'cards'))
    expect(p['aria-labelledby']).toBe(tabDomId('study', 'cards'))
    expect(p.role).toBe('tabpanel')
    expect(p.tabIndex).toBe(0)
  })
  it('keeps ids unique per prefix and key', () => {
    const ids = new Set([
      tabDomId('a', 'x'),
      tabDomId('b', 'x'),
      tabDomId('a', 'y'),
      tabPanelDomId('a', 'x'),
    ])
    expect(ids.size).toBe(4)
  })
})

describe('modal backdrop rule (UIC-001)', () => {
  it('closes a dialog on backdrop click by default', () => {
    expect(backdropDismisses('dialog')).toBe(true)
  })
  it('keeps an alertdialog open on a stray click', () => {
    expect(backdropDismisses('alertdialog')).toBe(false)
  })
  it('lets the caller override either default', () => {
    expect(backdropDismisses('alertdialog', true)).toBe(true)
    expect(backdropDismisses('dialog', false)).toBe(false)
  })
})
