import { describe, expect, it } from 'vitest'

import {
  SEARCH_KEY_INFO,
  SEARCH_LIMITS,
  SEARCH_STOPWORDS_V1,
  SEARCH_STOPWORD_COUNT,
  TOKEN_BYTES,
  TOKEN_EPOCH_RETENTION_DAYS,
  TOKEN_LEAKS,
  afterRotation,
  attachmentNotice,
  blindToken,
  deriveSearchKey,
  epochRowsToDrop,
  epochRotatedAudit,
  equalityTestable,
  exportBundle,
  exportIndexCovers,
  exportWithoutIndex,
  hkdfSha256,
  lookupTokens,
  recordTokens,
  rotationTrigger,
  savedSearchStorage,
  searchRefusal,
  stopwordProducesToken,
  tokenForQuery,
  tokenLeaks,
  tokenPayload,
  tokenRow,
  tokensArePerVault,
  type TokenRow,
} from '../src/private-vault/search-tokens'

const hex = (text: string) => {
  const out = new Uint8Array(text.length / 2)
  for (let index = 0; index < out.length; index += 1) {
    out[index] = Number.parseInt(text.slice(index * 2, index * 2 + 2), 16)
  }
  return out
}
const toHex = (bytes: Uint8Array) =>
  [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')

describe('the search key', () => {
  it('matches the published HKDF-SHA-256 test case', () => {
    const okm = hkdfSha256({
      ikm: hex('0b'.repeat(22)),
      salt: hex('000102030405060708090a0b0c'),
      info: hex('f0f1f2f3f4f5f6f7f8f9'),
      length: 42,
    })
    expect(toHex(okm)).toBe(
      '3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865',
    )
  })

  it('derives thirty-two bytes with the fixed info and is stable', () => {
    const key = deriveSearchKey('vault-key-a')
    expect(key).toHaveLength(64)
    expect(key).toMatch(/^[0-9a-f]{64}$/)
    expect(deriveSearchKey('vault-key-a')).toBe(key)
    expect(deriveSearchKey('vault-key-b')).not.toBe(key)
    expect(key).not.toContain('vault-key-a')
    expect(SEARCH_KEY_INFO).toBe('lh-search-v1')
  })
})

describe('blind tokens', () => {
  const key = deriveSearchKey('vault-key-a')

  it('is an HMAC over the normalized term and the field, truncated to sixteen bytes', () => {
    expect(TOKEN_BYTES).toBe(16)
    const token = blindToken(key, 'Card', 'title')
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(token.length).toBeLessThanOrEqual(24)
    expect(blindToken(key, 'Card', 'title')).toBe(token)
    expect(blindToken(key, 'Card', 'body')).not.toBe(token)
  })

  it('normalizes before hashing', () => {
    expect(blindToken(key, 'أحمد', 'title')).toBe(blindToken(key, 'احمد', 'title'))
    expect(tokenPayload('بطاقة', 'tag')).toContain('بطاقه')
  })

  it('gives a different token for the same word in two vaults', () => {
    expect(tokensArePerVault('vault-key-a', 'vault-key-b', 'card', 'title')).toBe(true)
    expect(tokensArePerVault('vault-key-a', 'vault-key-a', 'card', 'title')).toBe(false)
  })

  it('builds a query token from a typed query', () => {
    const fromQuery = tokenForQuery(key, 'أحمد', 'title')
    expect(fromQuery.token).toBe(blindToken(key, 'احمد', 'title'))
    expect(fromQuery.payload).toContain('title')
  })
})

describe('a lookup is pinned to one epoch', () => {
  const key = deriveSearchKey('vault-key-a')
  const token = blindToken(key, 'card', 'title')
  const rows: TokenRow[] = [
    tokenRow({ recordId: 'r1', token, field: 'title', vaultId: 'v1', keyEpoch: 1 }),
    tokenRow({ recordId: 'r2', token, field: 'title', vaultId: 'v1', keyEpoch: 2 }),
    tokenRow({ recordId: 'r3', token: 'other', field: 'title', vaultId: 'v1', keyEpoch: 2 }),
  ]

  it('matches only rows on the requested epoch', () => {
    expect(lookupTokens(rows, { tokens: [token], epoch: 2 }).recordIds).toEqual(['r2'])
    expect(lookupTokens(rows, { tokens: [token], epoch: 1 }).recordIds).toEqual(['r1'])
  })

  it('returns empty rather than falling back to an older epoch', () => {
    const result = lookupTokens(rows, { tokens: [token], epoch: 9 })
    expect(result.recordIds).toEqual([])
    expect(result.fellBack).toBe(false)
  })

  it('returns ids once each in a shuffled order', () => {
    const wide: TokenRow[] = ['r1', 'r2', 'r3'].map((recordId) =>
      tokenRow({ recordId, token, field: 'title', vaultId: 'v1', keyEpoch: 3 }),
    )
    const shuffled = lookupTokens(wide, { tokens: [token, token], epoch: 3 })
    expect(shuffled.recordIds).toHaveLength(3)
    expect(new Set(shuffled.recordIds).size).toBe(3)
    const custom = lookupTokens(wide, {
      tokens: [token],
      epoch: 3,
      shuffle: (ids) => [...ids].sort(),
    })
    expect(custom.recordIds).toEqual(['r1', 'r2', 'r3'])
  })
})

describe('rotating the search key', () => {
  const key = deriveSearchKey('vault-key-a')
  const token = blindToken(key, 'card', 'title')

  it('shares the content key trigger', () => {
    expect(rotationTrigger()).toBe('contentKeyRotation')
  })

  it('finds an old-epoch record locally and rewrites on the next write', () => {
    expect(afterRotation({ recordId: 'r1', localIndexHit: true, written: false })).toEqual({
      foundLocally: true,
      rewriteTokens: false,
    })
    expect(
      afterRotation({ recordId: 'r1', localIndexHit: true, written: true }).rewriteTokens,
    ).toBe(true)
  })

  it('drops old-epoch rows after ninety days', () => {
    expect(TOKEN_EPOCH_RETENTION_DAYS).toBe(90)
    const day = 24 * 60 * 60 * 1000
    const rows = [
      tokenRow({ recordId: 'r1', token, field: 'title', vaultId: 'v1', keyEpoch: 1 }),
      tokenRow({ recordId: 'r2', token, field: 'title', vaultId: 'v1', keyEpoch: 2 }),
    ]
    expect(epochRowsToDrop(rows, { currentEpoch: 2, retiredAt: 0, now: 89 * day })).toHaveLength(0)
    expect(epochRowsToDrop(rows, { currentEpoch: 2, retiredAt: 0, now: 91 * day })).toEqual([
      rows[0],
    ])
    expect(
      epochRowsToDrop(rows, { currentEpoch: 2, retiredAt: null, now: 400 * day }),
    ).toHaveLength(0)
  })

  it('audits the rotation with the vault and the epoch', () => {
    expect(epochRotatedAudit('v1', 4)).toEqual({
      key: 'vault.index_epoch_rotated',
      params: { vault: 'v1', epoch: 4 },
    })
  })
})

describe('what the token index leaks', () => {
  it('states four leaks', () => {
    expect(tokenLeaks()).toEqual([...TOKEN_LEAKS])
    expect(TOKEN_LEAKS).toHaveLength(4)
  })

  it('is honest about testable equality', () => {
    expect(equalityTestable(true)).toBe(true)
    expect(equalityTestable(false)).toBe(false)
  })
})

describe('stop words are not stored', () => {
  it('keeps one hundred and twenty words per language, each once', () => {
    expect(SEARCH_STOPWORD_COUNT).toBe(120)
    expect(SEARCH_STOPWORDS_V1.en).toHaveLength(120)
    expect(SEARCH_STOPWORDS_V1.ar).toHaveLength(120)
    expect(new Set(SEARCH_STOPWORDS_V1.en).size).toBe(120)
    expect(new Set(SEARCH_STOPWORDS_V1.ar).size).toBe(120)
  })

  it('produces no token for a stop word and one for a real term', () => {
    expect(stopwordProducesToken('en', 'the')).toBe(false)
    expect(stopwordProducesToken('en', 'zebra')).toBe(true)
    expect(stopwordProducesToken('ar', 'في')).toBe(false)
    expect(stopwordProducesToken('ar', 'جواز')).toBe(true)
  })

  it('leaves stop words out of a record token list', () => {
    const rows = recordTokens({
      searchKey: deriveSearchKey('vault-key-a'),
      recordId: 'r1',
      vaultId: 'v1',
      keyEpoch: 1,
      language: 'en',
      fields: { title: ['the', 'card'], body: ['in', 'safe'] },
    })
    expect(rows.map((row) => row.field)).toEqual(['title', 'body'])
    expect(rows).toHaveLength(2)
  })
})

describe('searching an encrypted export', () => {
  it('carries its own index and never the tokens, the epoch or the search key', () => {
    const bundle = exportBundle({ indexBytes: 4096, records: 100 })
    expect(bundle.carriesIndex).toBe(true)
    expect(bundle.carriesTokens).toBe(false)
    expect(bundle.carriesEpoch).toBe(false)
    expect(bundle.carriesSearchKey).toBe(false)
    expect(bundle.statesIndexIncluded).toBe(true)
  })

  it('builds an index when the bundle has none and states the time', () => {
    const build = exportWithoutIndex(5000)
    expect(build.buildsOnOpen).toBe(true)
    expect(build.estimateMs).toBe(10000)
    expect(build.line.params).toEqual({ records: 5000, seconds: 10 })
  })

  it('indexes the records the bundle index does not cover', () => {
    expect(exportIndexCovers(100, 90)).toBe(10)
    expect(exportIndexCovers(100, 100)).toBe(0)
  })
})

describe('what search will not do', () => {
  const base = {
    mode: 'exact' as const,
    vaultId: 'v1',
    currentVaultId: 'v1',
    unlocked: true,
    ranking: 'device' as const,
    savedSearchTarget: 'device' as const,
    attachmentExtracted: true,
  }

  it('refuses a fuzzy match that needs plaintext on the service', () => {
    expect(searchRefusal({ ...base, mode: 'fuzzy' })).toBe('fuzzy_requires_plaintext')
  })

  it('refuses a cross-vault search and a locked vault', () => {
    expect(searchRefusal({ ...base, vaultId: 'v2' })).toBe('cross_vault')
    expect(searchRefusal({ ...base, unlocked: false })).toBe('vault_locked')
  })

  it('refuses server ranking and a saved search stored on the server', () => {
    expect(searchRefusal({ ...base, ranking: 'server' })).toBe('server_ranking')
    expect(searchRefusal({ ...base, savedSearchTarget: 'server' })).toBe('saved_search_on_server')
  })

  it('says when a match may be inside an attachment that was not extracted', () => {
    expect(searchRefusal({ ...base, attachmentExtracted: false })).toBe('attachment_not_extracted')
    expect(attachmentNotice('lease.pdf').line.params).toEqual({ file: 'lease.pdf' })
  })

  it('allows an exact search on the unlocked vault and keeps saved searches on the device', () => {
    expect(searchRefusal(base)).toBeNull()
    expect(savedSearchStorage()).toEqual({ where: 'device', encrypted: true })
    expect(SEARCH_LIMITS).toHaveLength(6)
  })
})
