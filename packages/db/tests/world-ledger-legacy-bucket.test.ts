/**
 * The closed legacy ledger bucket.
 *
 * The economy wrote every row under the literal `'default'` before accounts existed. Those rows cannot
 * be re-keyed: `computeLedgerSignature` hashes `userId` into the signature, and `balanceAfter` is a
 * running total per id, so moving a row breaks its own link and the balance of every row after it. So
 * the bucket is closed instead of migrated - new rows carry the owner's actor id, and every read for
 * the owner covers both ids.
 *
 * These tests assert the consequences that matter: the balance is continuous across the join, the chain
 * still verifies as one list, a replayed reference still pays once, and no other actor's ledger sees the
 * bucket.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { ownerIdentity, studyCoinLedger } from '../src/schema'
import {
  getCoinBalance,
  getCoinTransactions,
  getLatestLedgerLink,
  ledgerIdsFor,
  ledgerWriteId,
  LEGACY_LEDGER_ID,
  recordCoinTransaction,
  recordCoinTransactionOnce,
} from '../src/repos/world'
import { computeLedgerSignature, GENESIS_LEDGER_HASH, verifyLedgerChain } from '@learning-hub/core/world'

const OWNER = 'owner-actor-legacy-bucket'
const STRANGER = 'learner-not-the-owner'
const NOW = '2026-01-02T03:04:05.000Z'
const LEGACY_AMOUNT = 100

let tmp: string
let activeDb: LearningHubDB

/** A row as the economy wrote it before the fix: keyed by the literal, signed over its own id. */
function seedLegacyRow() {
  const payload = {
    userId: LEGACY_LEDGER_ID,
    amount: LEGACY_AMOUNT,
    balanceAfter: LEGACY_AMOUNT,
    reason: 'welcome_bonus',
    referenceId: 'legacy-seed',
    createdAt: NOW,
  }
  const signature = computeLedgerSignature(GENESIS_LEDGER_HASH, payload)
  activeDb
    .insert(studyCoinLedger)
    .values({ ...payload, signature })
    .run()
  return signature
}

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'lh-legacy-bucket-'))
  activeDb = await initDb({ path: join(tmp, 'bucket.db') })
  setDb(activeDb)
  activeDb
    .insert(ownerIdentity)
    .values({ id: 'oi-bucket', actorId: OWNER, ownerMode: 'fresh', pairingId: 'p-bucket', createdAt: NOW })
    .run()
})

beforeEach(() => {
  activeDb.delete(studyCoinLedger).run()
  seedLegacyRow()
})

afterAll(() => {
  activeDb.$client.close()
})

describe('the legacy ledger bucket', () => {
  it('names both halves of the owner identity, and only for the owner', () => {
    expect(ledgerIdsFor(OWNER)).toEqual([OWNER, LEGACY_LEDGER_ID])
    expect(ledgerIdsFor(LEGACY_LEDGER_ID)).toEqual([OWNER, LEGACY_LEDGER_ID])
    expect(ledgerIdsFor(STRANGER)).toEqual([STRANGER])
    expect(ledgerWriteId(LEGACY_LEDGER_ID)).toBe(OWNER)
    expect(ledgerWriteId(STRANGER)).toBe(STRANGER)
  })

  it('answers the same balance whether the caller asks as the actor or as the bucket', () => {
    expect(getCoinBalance(OWNER)).toBe(LEGACY_AMOUNT)
    expect(getCoinBalance(LEGACY_LEDGER_ID)).toBe(LEGACY_AMOUNT)
  })

  it('writes a new row under the actor id, continuing the running balance from the bucket', () => {
    const row = recordCoinTransaction({
      userId: LEGACY_LEDGER_ID,
      amount: 25,
      reason: 'welcome_bonus',
      referenceId: 'after-the-fix',
    })
    expect(row.userId).toBe(OWNER)
    expect(row.balanceAfter).toBe(LEGACY_AMOUNT + 25)
    // The new row signs the legacy head as its previous link, which is what keeps one chain.
    const legacyHead = computeLedgerSignature(GENESIS_LEDGER_HASH, {
      userId: LEGACY_LEDGER_ID,
      amount: LEGACY_AMOUNT,
      balanceAfter: LEGACY_AMOUNT,
      reason: 'welcome_bonus',
      referenceId: 'legacy-seed',
      createdAt: NOW,
    })
    expect(row.signature).toBe(
      computeLedgerSignature(legacyHead, {
        userId: OWNER,
        amount: 25,
        balanceAfter: LEGACY_AMOUNT + 25,
        reason: 'welcome_bonus',
        referenceId: 'after-the-fix',
        createdAt: row.createdAt,
      }),
    )
  })

  it('verifies the whole history as one chain across the join', () => {
    recordCoinTransaction({
      userId: LEGACY_LEDGER_ID,
      amount: 25,
      reason: 'welcome_bonus',
      referenceId: 'after-the-fix',
    })
    const rows = getCoinTransactions(OWNER, 100).reverse()
    expect(rows.map((r) => r.userId)).toEqual([LEGACY_LEDGER_ID, OWNER])
    expect(verifyLedgerChain(rows)).toEqual({ valid: true })
    expect(getLatestLedgerLink(OWNER)).toBe(rows[rows.length - 1]!.signature)
  })

  it('does not pay a reference that the bucket already carries', () => {
    const again = recordCoinTransactionOnce({
      userId: LEGACY_LEDGER_ID,
      amount: 50,
      reason: 'welcome_bonus',
      referenceId: 'legacy-seed',
    })
    expect(again.applied).toBe(false)
    expect(again.alreadyApplied).toBe(true)
    expect(getCoinTransactions(OWNER, 100)).toHaveLength(1)
  })

  it('keeps the bucket out of another actor's ledger', () => {
    recordCoinTransaction({ userId: STRANGER, amount: 7, reason: 'welcome_bonus', referenceId: 'own' })
    // Presence first: the stranger's own row is there and it is the whole of their history.
    const mine = getCoinTransactions(STRANGER, 100)
    expect(mine).toHaveLength(1)
    expect(mine[0]!.userId).toBe(STRANGER)
    expect(getCoinBalance(STRANGER)).toBe(7)
  })
})
