/**
 * The vault search surface (ENC-033, ENC-111): a locked vault shows no search box and says it is
 * locked, and a result names the item and where it matched, never the matched value.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { VaultSearch } from '@/components/VaultSearch'
import { VAULT_LOCKED_MESSAGE } from '@learning-hub/core/vault/search'
import { en as vaultEn } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'

const items = [
  { id: 'a', title: 'Bank account', body: 'IBAN and the branch code' },
  { id: 'b', title: 'Library card', body: 'Expires in May' },
]

const render = (props: Partial<Parameters<typeof VaultSearch>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(VaultSearch, { locked: false, items, ...props } as Parameters<
      typeof VaultSearch
    >[0]),
  )

describe('a locked vault', () => {
  it('says it is locked and offers no search box', () => {
    const html = render({ locked: true })
    expect(html).toContain(VAULT_LOCKED_MESSAGE)
    expect(html).not.toContain('<input')
    expect(html).not.toContain('Search the vault')
  })

  it('never says nothing was found', () => {
    expect(render({ locked: true })).not.toMatch(/nothing found/i)
  })
})

describe('an unlocked vault', () => {
  it('offers the box and the opt-in switch', () => {
    const html = render()
    expect(html).toContain('Search the vault')
    expect(html).toContain('Also search inside items')
  })

  it('shows a hit with a label for where it matched', () => {
    const html = render({ initialQuery: 'bank' })
    expect(html).toContain('Bank account')
    expect(html).toContain('title')
  })

  it('names the field a body match came from, never the matched text', () => {
    const html = render({ initialQuery: 'IBAN', initialSearchInside: true })
    expect(html).toContain('Bank account')
    expect(html).toContain('inside')
    // The body said "IBAN and the branch code": none of it is rendered, only the label.
    expect(html).not.toContain('and the branch code')
  })

  it('finds nothing in the body unless the person asked it to look there', () => {
    // The sentence is the catalog's, so a change to it is a change in one place.
    expect(render({ initialQuery: 'IBAN' })).toContain(vaultEn['privatevault.search.nothing'])
  })
})
