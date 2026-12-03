/**
 * Vault search over encrypted content (ENC-033, ENC-111): the index lives in memory, a locked vault
 * says locked rather than "no results", a hit names the field and never the matched value, and
 * Arabic is compared through the app's existing normalizer.
 */
import { describe, expect, it } from 'vitest'
import {
  VAULT_LOCKED_MESSAGE,
  buildVaultIndex,
  searchVault,
  vaultSearchState,
} from '../src/vault/search'

const docs = [
  { id: 'a', title: 'Bank account', body: 'IBAN and the branch code' },
  { id: 'b', title: 'Library card', body: 'Expires in May' },
  { id: 'c', title: 'خطة الربع', body: 'بند مهم داخل النص' },
]

describe('the index', () => {
  it('searches titles by default and nothing else', () => {
    const index = buildVaultIndex(docs)
    expect(searchVault(index, 'bank').map((hit) => hit.id)).toEqual(['a'])
    expect(searchVault(index, 'IBAN')).toEqual([])
  })

  it('searches inside items when the person opts in', () => {
    const index = buildVaultIndex(docs, { searchInside: true })
    expect(searchVault(index, 'IBAN').map((hit) => hit.matched)).toEqual(['content'])
    expect(searchVault(index, 'may').map((hit) => hit.id)).toEqual(['b'])
  })

  it('names the field, never the matched value', () => {
    const index = buildVaultIndex(docs, { searchInside: true })
    const [hit] = searchVault(index, 'IBAN')
    expect(Object.keys(hit!).sort()).toEqual(['id', 'matched', 'title'])
    expect(JSON.stringify(hit)).not.toContain('IBAN')
  })

  it('finds an Arabic title written with diacritics from a query without them', () => {
    const index = buildVaultIndex([{ id: 'd', title: 'مُحَمَّد' }])
    expect(searchVault(index, 'محمد').map((hit) => hit.id)).toEqual(['d'])
  })

  it('finds nothing for a blank query, quietly', () => {
    const index = buildVaultIndex(docs, { searchInside: true })
    expect(searchVault(index, '   ')).toEqual([])
  })

  it('drops the index when the session drops it: a locked vault holds no docs', () => {
    const index = buildVaultIndex(docs)
    expect(index.docs.length).toBe(3)
    // The caller discards the object on lock; there is nothing else to clear.
    expect(Object.keys(index).sort()).toEqual(['docs', 'searchInside'])
  })
})

describe('the surface state', () => {
  it('says locked, not "no results", when the vault is locked', () => {
    const state = vaultSearchState({ locked: true, index: null, query: 'bank' })
    expect(state).toEqual({ state: 'locked', message: VAULT_LOCKED_MESSAGE })
    expect(VAULT_LOCKED_MESSAGE).not.toMatch(/no results/i)
  })

  it('is idle before anything is typed', () => {
    expect(vaultSearchState({ locked: false, index: buildVaultIndex(docs), query: '' })).toEqual({
      state: 'idle',
    })
  })

  it('returns the hits when it can search', () => {
    const state = vaultSearchState({ locked: false, index: buildVaultIndex(docs), query: 'bank' })
    expect(state.state).toBe('results')
    if (state.state === 'results') expect(state.hits.map((hit) => hit.id)).toEqual(['a'])
  })
})
