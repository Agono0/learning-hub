/**
 * Focus page clarity (lane 06, stacked on #3426). Three things a first-time member relies on:
 * the Max Focus tab has its body again (#3426 had removed it), the Standard disclosure only opens on
 * the Standard tab, and each tab says in one line what it does, in both languages. The copy keys are
 * read from the two catalogs so a missing Arabic line fails here rather than on a screen.
 */
import { en as p1DesignerPanelsEn } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { ar as p1DesignerPanelsAr } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels.ar'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/foc-phone'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/foc-phone.ar'

const page = readFileSync(join(process.cwd(), 'app', 'focus', 'page.tsx'), 'utf8')

const HINT_KEYS = ['focPhone.page.hintStandard', 'focPhone.page.hintMax'] as const

describe('focus page tabs', () => {
  it('the Max Focus tab renders its body again', () => {
    expect(page).toContain("{activeTab === 'max' && (")
    expect(page).toContain('<MaxFocusPrecheck')
    expect(page).toContain('<MaxFocusExitGate')
    expect(page).toContain('<SiteBlockList')
    expect(page).toContain('startMaxSessionMutation.mutate(')
  })

  it('the Standard disclosure is hidden on the Max tab', () => {
    expect(page).toContain("hidden={activeTab !== 'standard'}")
  })

  it('a hint under the tabs says what the open tab does', () => {
    expect(page).toContain('data-focus-tab-hint')
    expect(page).toContain("'focPhone.page.hintMax' : 'focPhone.page.hintStandard'")
  })

  it('the task field says it is optional, in both languages', () => {
    expect(en['focPhone.block.task']).toContain('(optional)')
    expect(ar['focPhone.block.task']).toContain('(اختياري)')
  })
})

describe('focus copy catalogs', () => {
  it('the tab hints exist in both languages, and the Arabic is Arabic', () => {
    for (const key of HINT_KEYS) {
      expect(en[key], key).toBeTypeOf('string')
      expect(ar[key], key).toBeTypeOf('string')
      expect(ar[key]).toMatch(/[؀-ۿ]/)
      expect(ar[key]).not.toBe(en[key])
    }
  })

  it('the unused page subtitle is gone from both catalogs', () => {
    expect(en).not.toHaveProperty('focPhone.page.subtitle')
    expect(ar).not.toHaveProperty('focPhone.page.subtitle')
  })

  it('the page title is a plain word in both languages', () => {
    expect(en['focPhone.page.title']).toBe(p1DesignerPanelsEn['designer.group.focus'])
    expect(ar['focPhone.page.title']).toBe(p1DesignerPanelsAr['designer.group.focus'])
  })

  it('the empty history line drops the internal word "leak"', () => {
    expect(en['focPhone.history.emptyBody']).not.toMatch(/leak|honest/i)
    expect(ar['focPhone.history.emptyBody']).not.toContain('الصادق')
  })
})
