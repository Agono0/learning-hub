import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { EDITED_THEME_CHOICES } from '../../../packages/core/src/marketplace/offline-ops'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l3-design-marketplace'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l3-design-marketplace.ar'
import { UpdateOverEditsActions } from '../src/components/marketplace/MarketplaceDetail'

/**
 * Rule 8 (MKT-903): an update that arrives over the person's own edits is not applied for them.
 * They see their version and the incoming one and choose, keeping both is one of the choices, and
 * doing nothing leaves the update waiting instead of turning into a second copy.
 */
const render = (locale: string | null) => {
  const { t } = createTranslator(locale ?? 'en')
  return renderToStaticMarkup(
    createElement(UpdateOverEditsActions, {
      t,
      busy: false,
      onKeepMine: () => {},
      onKeepBoth: () => {},
    }),
  )
}

describe('marketplace update over local edits', () => {
  const detail = readFileSync(
    resolve(__dirname, '../src/components/marketplace/MarketplaceDetail.tsx'),
    'utf8',
  )

  it('offers the person their own version as a button, not only a warning', () => {
    const html = render('en')
    expect(html).toContain('Keep my version')
    expect(html).toContain('Save as new design')
    expect(html.match(/<button/g)).toHaveLength(2)
  })

  it('says the same two things in Arabic, in Arabic', () => {
    const html = render('ar')
    expect(html).toContain('الاحتفاظ بنسختي')
    expect(html).toContain('حفظ كتصميم جديد')
    expect(html).not.toContain('Keep my version')
  })

  it('ships the key in both locales and states the choice rather than promising an outcome', () => {
    expect(en['marketplace.update.keepMine']).toBeTruthy()
    expect(ar['marketplace.update.keepMine']).toBeTruthy()
    expect(ar['marketplace.update.keepMine']).not.toBe(en['marketplace.update.keepMine'])
    expect(ar['marketplace.update.keepMine']).toMatch(/[\u0600-\u06FF]/)
    expect(en['marketplace.update.edited']).toMatch(/until you choose/i)
    expect(en['marketplace.update.edited']).not.toMatch(/will be saved as a new design instead/i)
    expect(ar['marketplace.update.edited']).toMatch(/حتى تختار/)
  })

  it('uses the choices component in the edited dialog and never sends saveAsNew off the edit flag', () => {
    expect(detail).toContain('<UpdateOverEditsActions')
    expect(detail).not.toContain('saveAsNew: update?.editedLocally')
    expect(detail).toContain('saveAsNew: true')
    expect(detail).toContain('saveAsNew: false')
  })

  it('keeps the core rule and the surface offering the same choices', () => {
    expect(EDITED_THEME_CHOICES).toEqual(['keep-mine', 'take-update', 'keep-both'])
  })
})
