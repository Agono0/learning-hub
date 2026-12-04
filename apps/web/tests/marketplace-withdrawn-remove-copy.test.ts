import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { removalBodyKey } from '../src/lib/marketplace-client'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l3-design-marketplace'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l3-design-marketplace.ar'

/**
 * Rule 3: the remove dialog must not promise a reinstall that a withdrawn pack
 * can no longer honour. A withdrawn listing cannot be installed again, so the
 * dialog gets its own body; a normal listing keeps the generic one.
 */
describe('marketplace remove dialog copy', () => {
  it('picks the withdrawn body only when the listing is withdrawn', () => {
    expect(removalBodyKey(true)).toBe('marketplace.remove.withdrawnBody')
    expect(removalBodyKey(false)).toBe('marketplace.remove.body')
  })

  it('says removal cannot be undone and cannot be reinstalled', () => {
    const body = en['marketplace.remove.withdrawnBody']
    expect(body).toBeTruthy()
    expect(body).toMatch(/cannot be undone/i)
    expect(body).toMatch(/cannot be installed again/i)
    expect(body).not.toMatch(/install it again later/i)
  })

  it('ships an Arabic body that is not the English string', () => {
    const body = ar['marketplace.remove.withdrawnBody']
    expect(body).toBeTruthy()
    expect(body).not.toBe(en['marketplace.remove.withdrawnBody'])
    expect(body).toMatch(/[\u0600-\u06FF]/)
  })

  it('renders the chosen key in the remove dialog', () => {
    const src = readFileSync(
      resolve(__dirname, '../src/components/marketplace/MarketplaceDetail.tsx'),
      'utf8',
    )
    expect(src).toContain('t(removalBodyKey(withdrawn))')
    expect(src).not.toContain("t('marketplace.remove.body')")
  })
})
