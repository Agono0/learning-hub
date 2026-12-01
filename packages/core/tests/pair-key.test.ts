/**
 * The pair key (spec 26, DISC-031 rules 4 and 5, DISC-032 rule 5): both sides
 * derive the same passphrase, the code alone is not the secret, and nothing that
 * leaves the module carries key material.
 */
import { describe, expect, it } from 'vitest'
import {
  PAIR_KEY_BYTES,
  derivePairPassphrase,
  describePairKey,
  pairKeyHandle,
  pairPassphrasesMatch,
} from '../src'

// A low iteration count keeps the suite quick; the default is the envelope's.
const fast = { iterations: 1000 }

describe('deriving the pair passphrase (DISC-031 rules 3 and 5)', () => {
  it('gives both sides the same passphrase whatever order the commitments arrive in', async () => {
    const mine = await derivePairPassphrase({
      code: 'ABCD-2345',
      commitments: ['commit-a', 'commit-b'],
      pairId: 'pair-1',
      ...fast,
    })
    const theirs = await derivePairPassphrase({
      code: 'abcd-2345',
      commitments: ['commit-b', 'commit-a'],
      pairId: 'pair-1',
      ...fast,
    })
    expect(mine).toBe(theirs)
    expect(pairPassphrasesMatch(mine, theirs)).toBe(true)
    expect(mine).toMatch(/^[A-Za-z0-9+/]+={0,2}$/)
    expect(PAIR_KEY_BYTES).toBe(32)
  })

  it('is not the code: the commitments change the key (DISC-032 rule 5)', async () => {
    const withOne = await derivePairPassphrase({
      code: 'ABCD-2345',
      commitments: ['commit-a', 'commit-b'],
      pairId: 'pair-1',
      ...fast,
    })
    const withOther = await derivePairPassphrase({
      code: 'ABCD-2345',
      commitments: ['commit-a', 'commit-c'],
      pairId: 'pair-1',
      ...fast,
    })
    expect(withOne).not.toBe(withOther)
  })

  it('rotates on a re-pair, and keeps two pairs on one device apart (rule 2)', async () => {
    const first = await derivePairPassphrase({
      code: 'ABCD-2345',
      commitments: ['commit-a', 'commit-b'],
      pairId: 'pair-1',
      ...fast,
    })
    const repaired = await derivePairPassphrase({
      code: 'WXYZ-6789',
      commitments: ['commit-a2', 'commit-b2'],
      pairId: 'pair-1',
      ...fast,
    })
    const otherPair = await derivePairPassphrase({
      code: 'ABCD-2345',
      commitments: ['commit-a', 'commit-b'],
      pairId: 'pair-2',
      ...fast,
    })
    expect(new Set([first, repaired, otherPair]).size).toBe(3)
  })

  it('refuses to derive from nothing', async () => {
    await expect(
      derivePairPassphrase({ code: '  ', commitments: ['a', 'b'], pairId: 'p', ...fast }),
    ).rejects.toThrow(/code/)
    await expect(
      derivePairPassphrase({ code: 'ABCD', commitments: ['a', 'b'], pairId: ' ', ...fast }),
    ).rejects.toThrow(/pair id/)
    await expect(
      derivePairPassphrase({ code: 'ABCD', commitments: ['a', ''], pairId: 'p', ...fast }),
    ).rejects.toThrow(/commitments/)
  })
})

describe('the handle carries no key material (DISC-031 rule 4)', () => {
  it('requires a reference and describes itself without the key', () => {
    const handle = pairKeyHandle('vault://pair-1', 1_800_000_000_000)
    expect(handle).toEqual({ ref: 'vault://pair-1', pairedAt: 1_800_000_000_000 })
    expect(describePairKey(handle)).toBe('[pair-key vault://pair-1]')
    expect(() => pairKeyHandle('   ', 0)).toThrow(/reference/)
  })

  it('cannot leak a passphrase through JSON, because it never holds one', async () => {
    const passphrase = await derivePairPassphrase({
      code: 'ABCD-2345',
      commitments: ['commit-a', 'commit-b'],
      pairId: 'pair-1',
      ...fast,
    })
    const serialized = JSON.stringify(pairKeyHandle('vault://pair-1', 1))
    expect(serialized).not.toContain(passphrase)
    expect(Object.keys(JSON.parse(serialized))).toEqual(['ref', 'pairedAt'])
  })

  it('compares passphrases without matching a different length', () => {
    expect(pairPassphrasesMatch('abc', 'abc')).toBe(true)
    expect(pairPassphrasesMatch('abc', 'abd')).toBe(false)
    expect(pairPassphrasesMatch('abc', 'abcd')).toBe(false)
  })
})
