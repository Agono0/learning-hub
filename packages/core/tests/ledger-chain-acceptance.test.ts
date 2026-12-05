/**
 * Proving tests for the coin ledger's acceptance list (spec 31/03, ECO-301,
 * ECO-303, ECO-304). These are the pure-function guarantees the ledger relies
 * on: the first row signs against genesis, a null reference signs as an empty
 * string, every signed field changes the signature, and the verifier reports the
 * first broken index (a zero-based array position, not a database id).
 */
import { describe, expect, it } from 'vitest'
import {
  GENESIS_LEDGER_HASH,
  computeLedgerSignature,
  verifyLedgerChain,
  type LedgerEntryPayload,
} from '../src/world/ledger'

const first: LedgerEntryPayload = {
  userId: 'default',
  amount: 50,
  balanceAfter: 50,
  reason: 'welcome_bonus',
  referenceId: 'welcome',
  createdAt: '2026-01-01T00:00:00.000Z',
}

function chain(entries: LedgerEntryPayload[]) {
  let prev = GENESIS_LEDGER_HASH
  return entries.map((entry) => {
    const signature = computeLedgerSignature(prev, entry)
    prev = signature
    return { ...entry, signature }
  })
}

describe('the first row signs against genesis (ECO-303)', () => {
  it('hashes the genesis value when no predecessor exists', () => {
    const signed = computeLedgerSignature(GENESIS_LEDGER_HASH, first)
    expect(signed).toMatch(/^[0-9a-f]{64}$/)
    expect(signed).toBe(computeLedgerSignature('', first))
  })

  it('signs a null reference as an empty string', () => {
    const withNull = computeLedgerSignature(GENESIS_LEDGER_HASH, { ...first, referenceId: null })
    const withUndefined = computeLedgerSignature(GENESIS_LEDGER_HASH, {
      ...first,
      referenceId: undefined,
    })
    const withEmpty = computeLedgerSignature(GENESIS_LEDGER_HASH, { ...first, referenceId: '' })
    expect(withNull).toBe(withEmpty)
    expect(withUndefined).toBe(withEmpty)
    // A reference that is present must change the signature.
    expect(withNull).not.toBe(computeLedgerSignature(GENESIS_LEDGER_HASH, first))
  })

  it('changes the signature when any signed field changes', () => {
    const base = computeLedgerSignature(GENESIS_LEDGER_HASH, first)
    const mutations: Array<Partial<LedgerEntryPayload>> = [
      { userId: 'someone-else' },
      { amount: 51 },
      { balanceAfter: 51 },
      { reason: 'verified_review' },
      { referenceId: 'other' },
      { createdAt: '2026-01-01T00:00:00.001Z' },
    ]
    for (const mutation of mutations) {
      expect(computeLedgerSignature(GENESIS_LEDGER_HASH, { ...first, ...mutation })).not.toBe(base)
    }
  })
})

describe('the verifier reports the first broken index (ECO-304)', () => {
  const second: LedgerEntryPayload = {
    userId: 'default',
    amount: -30,
    balanceAfter: 20,
    reason: 'market_purchase',
    referenceId: 'head_straw_hat',
    createdAt: '2026-01-01T00:01:00.000Z',
  }
  const third: LedgerEntryPayload = {
    userId: 'default',
    amount: 5,
    balanceAfter: 25,
    reason: 'verified_review',
    referenceId: 'revlog-7',
    createdAt: '2026-01-01T00:02:00.000Z',
  }

  it('accepts an intact chain and an empty one', () => {
    expect(verifyLedgerChain([])).toEqual({ valid: true })
    expect(verifyLedgerChain(chain([first, second, third]))).toEqual({ valid: true })
  })

  it('returns invalid with the index of a tampered amount', () => {
    const signed = chain([first, second, third])
    signed[1] = { ...signed[1]!, amount: -1 }
    const result = verifyLedgerChain(signed)
    expect(result.valid).toBe(false)
    expect(result.brokenAtId).toBe(1)
    expect(result.reason).toContain('expected')
  })

  it('returns invalid at the earlier index of a reordered pair', () => {
    const signed = chain([first, second, third])
    const reordered = [signed[0]!, signed[2]!, signed[1]!]
    const result = verifyLedgerChain(reordered)
    expect(result.valid).toBe(false)
    expect(result.brokenAtId).toBe(1)
  })

  it('still accepts a truncated chain, because a row binds only to its predecessor', () => {
    const signed = chain([first, second, third])
    expect(verifyLedgerChain(signed.slice(0, 2))).toEqual({ valid: true })
  })
})
