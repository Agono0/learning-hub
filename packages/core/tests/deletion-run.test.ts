/**
 * The deletion run (spec 22.17, REL-1905): one transaction per account, retries bounded, a second
 * pass that deletes nothing, the keep groups untouched, and an audit row written inside the same
 * transaction as the deletes.
 */
import { describe, expect, it } from 'vitest'

import { deletionPlan, type RegistryEntry } from '../src/deletion/registry'
import { MAX_ACCOUNT_ATTEMPTS, runAccount, runDue, type DeletionStore } from '../src/deletion/run'

const REGISTRY: readonly RegistryEntry[] = [
  { table: 'notes', key: 'user_id', action: 'delete', reason: 'Your notes are removed.' },
  { table: 'cards', key: 'user_id', action: 'delete', reason: 'Your cards are removed.' },
  {
    table: 'review_votes',
    key: 'user_id',
    action: 'anonymise',
    reason:
      'Kept with your identifier replaced, because a vote is counted in someone else’s score.',
  },
  {
    table: 'certificates',
    key: 'user_id',
    action: 'keep_for_retention',
    reason: 'Kept for its own window, because a certificate is a record issued to you.',
  },
]

/** Rows by table, keyed by the personal key value. Enough to prove the rules without a database. */
function makeStore(rows: Record<string, string[]>) {
  const tables: Record<string, string[]> = Object.fromEntries(
    Object.entries(rows).map(([table, keys]) => [table, [...keys]]),
  )
  const audit: { accountRef: string; at: string; counts: Record<string, number> }[] = []
  const state = { failNext: false, transactions: 0, audit }
  const store: DeletionStore = {
    inTransaction<T>(fn: () => T): T {
      state.transactions += 1
      // Snapshot, so a throw rolls back what the callback did — the rule this test is about.
      const snapshot = Object.fromEntries(
        Object.entries(tables).map(([table, keys]) => [table, [...keys]]),
      )
      try {
        const result = fn()
        if (state.failNext) throw new Error('boom')
        return result
      } catch (error) {
        for (const [table, keys] of Object.entries(snapshot)) tables[table] = keys
        throw error
      }
    },
    count(table, _key, accountId) {
      return (tables[table] ?? []).filter((key) => key === accountId).length
    },
    deleteRows(table, _key, accountId) {
      const before = (tables[table] ?? []).length
      tables[table] = (tables[table] ?? []).filter((key) => key !== accountId)
      return before - tables[table]!.length
    },
    anonymiseRows(table, _key, accountId, anonymisedAs) {
      let changed = 0
      tables[table] = (tables[table] ?? []).map((key) => {
        if (key !== accountId) return key
        changed += 1
        return anonymisedAs
      })
      return changed
    },
    writeAuditRow(row) {
      audit.push({ accountRef: row.accountRef, at: row.at, counts: { ...row.counts } })
    },
  }
  return { store, tables, state }
}

const COUNTS = { notes: 3, cards: 2, review_votes: 1, certificates: 1 }

function account(accountId: string, attempts = 0) {
  return {
    requestId: `req-${accountId}`,
    accountId,
    anonymisedAs: `anon-${accountId}`,
    plan: deletionPlan(COUNTS, REGISTRY),
    registry: REGISTRY,
    now: '2026-12-06T00:00:00.000Z',
    attempts,
  }
}

describe('REL-1905 the deletion run', () => {
  it('removes the delete lines, rewrites the anonymised ones and leaves the kept ones alone', () => {
    const { store, tables } = makeStore({
      notes: ['me', 'me', 'me'],
      cards: ['me', 'me'],
      review_votes: ['me'],
      certificates: ['me'],
    })
    const outcome = runAccount(account('me'), store)
    expect(outcome.status).toBe('completed')
    if (outcome.status !== 'completed') return
    expect(outcome.counts.deleted).toEqual({ notes: 3, cards: 2 })
    expect(outcome.counts.anonymised).toEqual({ review_votes: 1 })
    expect(outcome.deletedSetEmpty).toBe(true)
    expect(tables.notes).toEqual([])
    expect(tables.review_votes).toEqual(['anon-me'])
    // Rule 5: a kept row is never in the plan the run executes.
    expect(tables.certificates).toEqual(['me'])
    expect(outcome.touchedKeptTables).toEqual([])
  })

  it('reports zero counts on a second pass, because it counts the rows it removed', () => {
    const { store } = makeStore({ notes: ['me'], cards: [], review_votes: [], certificates: [] })
    expect(runAccount(account('me'), store).status).toBe('completed')
    const second = runAccount(account('me'), store)
    expect(second.status).toBe('completed')
    if (second.status !== 'completed') return
    expect(second.counts.deleted).toEqual({ notes: 0, cards: 0 })
    expect(second.counts.anonymised).toEqual({ review_votes: 0 })
  })

  it('leaves one account intact when its transaction throws, and runs the others', () => {
    const { store, tables } = makeStore({
      notes: ['a', 'b'],
      cards: ['a', 'b'],
      review_votes: [],
      certificates: [],
    })
    // A store that fails while deleting `b`: the account's own transaction rolls back, and `a`,
    // which ran before it in the same batch, keeps its result.
    const flaky: DeletionStore = {
      ...store,
      deleteRows(table, key, accountId) {
        if (accountId === 'b') throw new Error('disk full')
        return store.deleteRows(table, key, accountId)
      },
    }
    const summary = runDue(
      [
        { requestId: 'req-a', accountId: 'a', plan: deletionPlan(COUNTS, REGISTRY), attempts: 0 },
        { requestId: 'req-b', accountId: 'b', plan: deletionPlan(COUNTS, REGISTRY), attempts: 0 },
      ],
      flaky,
      {
        now: '2026-12-06T00:00:00.000Z',
        registry: REGISTRY,
        anonymisedAsFor: (id) => `anon-${id}`,
      },
    )
    expect(summary.completed).toBe(1)
    expect(summary.failed).toBe(1)
    expect(tables.notes).toEqual(['b'])
    const failure = summary.outcomes[1]!.outcome
    expect(failure.status).toBe('failed')
    if (failure.status !== 'failed') return
    expect(failure.attempts).toBe(1)
    expect(failure.willRetry).toBe(true)
  })

  it('stops retrying at the stated maximum and surfaces the account', () => {
    const { store } = makeStore({ notes: ['me'], cards: [], review_votes: [], certificates: [] })
    const failing: DeletionStore = {
      ...store,
      inTransaction<T>(_fn: () => T): T {
        throw new Error('locked')
      },
    }
    const attempts = Array.from({ length: MAX_ACCOUNT_ATTEMPTS }, (_, index) =>
      runAccount(account('me', index), failing),
    )
    expect(attempts.map((outcome) => outcome.status)).toEqual(['failed', 'failed', 'failed'])
    const last = attempts[attempts.length - 1]!
    if (last.status !== 'failed') return
    expect(last.attempts).toBe(MAX_ACCOUNT_ATTEMPTS)
    expect(last.willRetry).toBe(false)
  })

  it('writes the audit row inside the transaction, with the counts and no account id', () => {
    const { store, state } = makeStore({
      notes: ['me'],
      cards: ['me'],
      review_votes: [],
      certificates: [],
    })
    runAccount(account('me'), store)
    expect(state.audit).toHaveLength(1)
    expect(state.audit[0]!.accountRef).toBe('anon-me')
    expect(state.audit[0]!.counts).toEqual({ notes: 1, cards: 1 })
    expect(JSON.stringify(state.audit[0])).not.toContain('"me"')
  })

  it('skips a paused account without attempting it', () => {
    const { store } = makeStore({ notes: ['me'], cards: [], review_votes: [], certificates: [] })
    const summary = runDue(
      [{ requestId: 'req-me', accountId: 'me', plan: deletionPlan(COUNTS, REGISTRY), attempts: 0 }],
      store,
      {
        now: '2026-12-06T00:00:00.000Z',
        registry: REGISTRY,
        anonymisedAsFor: (id) => `anon-${id}`,
        pauseFor: () => 'group-with-members-no-coleader',
      },
    )
    expect(summary.paused).toBe(1)
    expect(summary.completed).toBe(0)
    expect(summary.outcomes[0]!.outcome.status).toBe('paused')
  })
})

describe("rows on someone else's object (a plan share, an invite)", () => {
  const plan = deletionPlan({ notes: 1 }, REGISTRY)
  const input = {
    requestId: 'req-1',
    accountId: 'u-1',
    anonymisedAs: 'anon-u1',
    plan,
    registry: REGISTRY,
    now: '2026-12-31T00:00:00.000Z',
    attempts: 0,
  }

  it('revokes before the first delete, inside the same transaction, and counts what it revoked', () => {
    const order: string[] = []
    const audit: Record<string, number>[] = []
    const store: DeletionStore = {
      inTransaction<T>(fn: () => T): T {
        order.push('transaction')
        return fn()
      },
      count: () => 0,
      deleteRows: () => {
        order.push('delete')
        return 1
      },
      anonymiseRows: () => 0,
      writeAuditRow: (row) => {
        order.push('audit')
        audit.push({ ...row.counts })
      },
      revokeAccount: () => {
        order.push('revoke')
        return { sharesWithdrawn: 11, invitesVoided: 2 }
      },
    }
    const outcome = runAccount(input, store)
    expect(order.slice(0, 2)).toEqual(['transaction', 'revoke'])
    expect(order.indexOf('revoke')).toBeLessThan(order.indexOf('delete'))
    expect(order.at(-1)).toBe('audit')
    expect(outcome.status).toBe('completed')
    if (outcome.status !== 'completed') return
    expect(outcome.counts.revoked).toEqual({ sharesWithdrawn: 11, invitesVoided: 2 })
    expect(audit[0]?.plan_shares_withdrawn).toBe(11)
    expect(audit[0]?.plan_invites_voided).toBe(2)
  })

  it('fails the account and rolls back when the revocation throws, so nothing is half-revoked', () => {
    let deleted = 0
    const store: DeletionStore = {
      inTransaction<T>(fn: () => T): T {
        return fn()
      },
      count: () => 0,
      deleteRows: () => {
        deleted += 1
        return 1
      },
      anonymiseRows: () => 0,
      writeAuditRow: () => {},
      revokeAccount: () => {
        throw new Error('plan shares are unavailable')
      },
    }
    const outcome = runAccount(input, store)
    expect(outcome.status).toBe('failed')
    expect(deleted).toBe(0)
  })

  it('records nothing for a store that has no revocation step, rather than a zero that implies one', () => {
    const store: DeletionStore = {
      inTransaction: (fn) => fn(),
      count: () => 0,
      deleteRows: () => 1,
      anonymiseRows: () => 0,
      writeAuditRow: () => {},
    }
    const outcome = runAccount(input, store)
    expect(outcome.status).toBe('completed')
    if (outcome.status !== 'completed') return
    expect(outcome.counts.revoked).toBeNull()
  })
})
