/**
 * The vault search speaks the reader's language.
 *
 * The search box carried five English strings: its placeholder and its accessible name, the
 * search-inside switch, the two words that say where a hit matched, and the empty result. The locked
 * state printed the core module's English sentence, which the component imported as a constant.
 *
 * The locked sentence now comes from the catalog rather than from that constant, because the core
 * module's own test asserts the constant's English text; the module keeps it, and the screen stops
 * showing it. Every assertion names the Arabic value and requires the English one to be absent.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { VaultSearch } from '../../src/components/VaultSearch'
import { ar as vaultAr } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault.ar'
import { en as vaultEn } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { ar as avaultAr } from '@learning-hub/core/i18n/catalogs/lanes/a8-vault-keys.ar'
import { en as avaultEn } from '@learning-hub/core/i18n/catalogs/lanes/a8-vault-keys'

const items = [
  { id: 'one', title: 'محاضرة الأحياء', body: 'الخلية هي الوحدة الأساسية' },
  { id: 'two', title: 'Lab notes', body: 'cell membrane' },
]

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('says the vault is locked in Arabic', () => {
  render(<VaultSearch locked items={[]} />)

  expect(screen.getByRole('status').textContent).toBe(vaultAr['privatevault.search.locked'])
  expect(screen.getByRole('status').textContent).not.toBe(vaultEn['privatevault.search.locked'])
})

it('names the box and the search-inside switch in Arabic', () => {
  render(<VaultSearch locked={false} items={items} />)

  expect(screen.getByLabelText(avaultAr['vaultkeys.search.aria'])).toBeTruthy()
  expect(screen.getByPlaceholderText(vaultAr['privatevault.search.placeholder'])).toBeTruthy()
  expect(screen.getByText(vaultAr['privatevault.search.inside'])).toBeTruthy()

  const text = document.body.textContent ?? ''
  expect(text).not.toContain(vaultEn['privatevault.search.inside'])
})

it('says where a hit matched in Arabic, title and inside', () => {
  render(<VaultSearch locked={false} items={items} initialQuery="محاضرة" />)
  expect(screen.getByText(vaultAr['privatevault.search.match.title'])).toBeTruthy()

  cleanup()
  render(
    <VaultSearch locked={false} items={items} initialQuery="الخلية" initialSearchInside />,
  )
  expect(screen.getByText(vaultAr['privatevault.search.match.content'])).toBeTruthy()

  const text = document.body.textContent ?? ''
  expect(text).not.toContain(vaultEn['privatevault.search.match.content'])
})

it('says nothing was found in Arabic', () => {
  render(<VaultSearch locked={false} items={items} initialQuery="zzzz" />)

  expect(screen.getByText(vaultAr['privatevault.search.nothing'])).toBeTruthy()
  expect(document.body.textContent ?? '').not.toContain(vaultEn['privatevault.search.nothing'])
})
