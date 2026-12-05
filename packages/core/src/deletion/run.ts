/**
 * The deletion run and the record it leaves (spec 22.17, REL-1905).
 *
 * One account per transaction, so a failure affects one account and never the batch (rule 1). A
 * failed account keeps its scheduled date and is retried on the next run, at most
 * {@link MAX_ACCOUNT_ATTEMPTS} times, and after that it is surfaced to a person instead of retried
 * for ever (rule 2). The run record holds counts per registry entry and the time and no identifiers
 * (rule 3), so it cannot become a second copy of what it deleted. A second pass on the same account
 * deletes nothing and reports zero (rule 4), because the deletes are counted from the rows the
 * store actually removed rather than from the plan. Nothing in the keep groups is touched (rule 5),
 * and the audit row is written inside the same transaction as the deletes, so a run that fails
 * leaves no record claiming it succeeded (rule 6).
 *
 * The store is the caller's: `packages/db/src/repos/account-deletion.ts` implements it over the real
 * database, and the tests here implement it in memory so the ordering and the retry rule can be
 * driven without one.
 */

import {
  planTables,
  type DeletionPlan,
  type DeletionPlanLine,
  type RegistryEntry,
} from './registry'

/** Rule 2: after this many failures the account is surfaced to a person, not retried again. */
export const MAX_ACCOUNT_ATTEMPTS = 3

export interface DeletionStore {
  /** Rule 1: one account per transaction. Whatever the callback writes commits together or not at all. */
  inTransaction<T>(fn: () => T): T
  /** Rows still carrying this account's key in `table`, read inside the transaction. */
  count(table: string, key: string, accountId: string): number
  /** Rule 4: the number of rows actually removed, never the number the plan expected. */
  deleteRows(table: string, key: string, accountId: string): number
  /** Rule 3 of REL-1902: rewrite the key, keep the row and everything it counts. */
  anonymiseRows(table: string, key: string, accountId: string, anonymisedAs: string): number
  /**
   * Access the account's own columns never mention, revoked inside the same transaction (PLN-236).
   *
   * A plan invite is the case this exists for: the row names a share and a handle, never a person,
   * so a registry over personal columns cannot see it and nothing can count or delete it. The row
   * that grants the deleted account access lives on someone else's share, so no delete scoped to
   * this account will ever reach it. Optional, so a store with no sharing model need not answer.
   * Idempotent: a retried run reports zero.
   */
  revokeAccess?(accountId: string): {
    readonly sharesWithdrawn: number
    readonly invitesVoided: number
  }
  /** Rule 6: one row per account, holding the date and the counts and no identifier. */
  writeAuditRow(row: {
    readonly accountRef: string
    readonly at: string
    readonly counts: Readonly<Record<string, number>>
  }): void
}

export interface AccountRunInput {
  readonly requestId: string
  readonly accountId: string
  /** The identifier the anonymised rows carry afterwards, already irreversible. */
  readonly anonymisedAs: string
  readonly plan: DeletionPlan
  readonly registry: readonly RegistryEntry[]
  readonly now: string
  /** Failures this account already has, from the request row. */
  readonly attempts: number
}

export interface AccountRunCounts {
  readonly deleted: Readonly<Record<string, number>>
  readonly anonymised: Readonly<Record<string, number>>
}

export type AccountRunOutcome =
  | {
      readonly status: 'completed'
      readonly counts: AccountRunCounts
      /** Rule 8 of REL-1902 and rule 4 here: every delete line reads zero afterwards. */
      readonly deletedSetEmpty: boolean
      /** Rule 5: the keep lines were never in the plan the run executed. */
      readonly touchedKeptTables: readonly string[]
    }
  | {
      readonly status: 'failed'
      readonly reason: string
      readonly attempts: number
      readonly willRetry: boolean
    }

/**
 * Rule 1 to 6 for one account. The whole thing runs inside one transaction: a throw from the store
 * rolls the deletes back, so a failure leaves the account intact rather than half-deleted.
 */
export function runAccount(input: AccountRunInput, store: DeletionStore): AccountRunOutcome {
  try {
    const result = store.inTransaction((): { counts: AccountRunCounts; remaining: string[] } => {
      const deleted: Record<string, number> = {}
      const anonymised: Record<string, number> = {}
      // Before the rows go: the access the account holds through someone else's row is revoked
      // first, so the audit row records it and a failure rolls it back with everything else.
      const revoked = store.revokeAccess?.(input.accountId) ?? {
        sharesWithdrawn: 0,
        invitesVoided: 0,
      }
      for (const line of input.plan.deletes) {
        deleted[line.table] = store.deleteRows(line.table, line.key, input.accountId)
      }
      for (const line of input.plan.anonymises) {
        anonymised[line.table] = store.anonymiseRows(
          line.table,
          line.key,
          input.accountId,
          input.anonymisedAs,
        )
      }
      // Rule 4: read back inside the transaction, so a delete that silently matched nothing is a
      // failed account rather than a run that reports a clean zero.
      const remaining = input.plan.deletes
        .filter((line) => store.count(line.table, line.key, input.accountId) > 0)
        .map((line) => line.table)
      if (remaining.length > 0) {
        throw new Error(`rows remain after the delete: ${remaining.join(', ')}`)
      }
      // The audit row is the record of what the run did, including the revocations a table count
      // cannot express. The keys are named for what they count, not for a table, and they are only
      // present when something was revoked, so a run with no shares records exactly what it deleted.
      const counts: Record<string, number> = { ...deleted }
      if (revoked.sharesWithdrawn > 0) counts.plan_shares_withdrawn = revoked.sharesWithdrawn
      if (revoked.invitesVoided > 0) counts.plan_share_invites_voided = revoked.invitesVoided
      store.writeAuditRow({ accountRef: input.anonymisedAs, at: input.now, counts })
      return { counts: { deleted, anonymised }, remaining }
    })

    const keptTables = new Set(
      input.registry.filter((entry) => entry.action.startsWith('keep')).map((entry) => entry.table),
    )
    const touchedKeptTables = planTables(input.plan).filter((table) => keptTables.has(table))
    return {
      status: 'completed',
      counts: result.counts,
      // Rule 8 of REL-1902: the read-back inside the transaction found nothing left to delete.
      deletedSetEmpty: result.remaining.length === 0,
      touchedKeptTables,
    }
  } catch (error) {
    const attempts = input.attempts + 1
    return {
      status: 'failed',
      reason: error instanceof Error ? error.message : String(error),
      attempts,
      willRetry: attempts < MAX_ACCOUNT_ATTEMPTS,
    }
  }
}

export interface DueAccount {
  readonly requestId: string
  readonly accountId: string
  readonly plan: DeletionPlan
  readonly attempts: number
}

export interface RunSummary {
  readonly completed: number
  readonly failed: number
  readonly paused: number
  readonly counts: Readonly<Record<string, number>>
  readonly outcomes: readonly {
    readonly requestId: string
    readonly outcome: AccountRunOutcome | { readonly status: 'paused'; readonly reason: string }
  }[]
}

/**
 * Rule 1, 2 and 7 of REL-1905: process the due accounts one at a time. A paused account is skipped
 * without being attempted (REL-1908), and a failure stops nothing: the rest of the batch still runs.
 */
export function runDue(
  accounts: readonly DueAccount[],
  store: DeletionStore,
  opts: {
    readonly now: string
    readonly registry: readonly RegistryEntry[]
    readonly anonymisedAsFor: (accountId: string) => string
    /** REL-1908: a case that needs a person before anything is deleted. */
    readonly pauseFor?: (accountId: string) => string | null
  },
): RunSummary {
  let completed = 0
  let failed = 0
  let paused = 0
  const counts: Record<string, number> = {}
  const outcomes: RunSummary['outcomes'][number][] = []

  for (const account of accounts) {
    const pause = opts.pauseFor?.(account.accountId) ?? null
    if (pause) {
      paused += 1
      outcomes.push({ requestId: account.requestId, outcome: { status: 'paused', reason: pause } })
      continue
    }
    const outcome = runAccount(
      {
        requestId: account.requestId,
        accountId: account.accountId,
        anonymisedAs: opts.anonymisedAsFor(account.accountId),
        plan: account.plan,
        registry: opts.registry,
        now: opts.now,
        attempts: account.attempts,
      },
      store,
    )
    if (outcome.status === 'completed') {
      completed += 1
      for (const [table, count] of Object.entries(outcome.counts.deleted)) {
        counts[table] = (counts[table] ?? 0) + count
      }
      for (const [table, count] of Object.entries(outcome.counts.anonymised)) {
        counts[table] = (counts[table] ?? 0) + count
      }
    } else {
      failed += 1
    }
    outcomes.push({ requestId: account.requestId, outcome })
  }

  return { completed, failed, paused, counts, outcomes }
}

/** The counts a run record stores: per registry entry, and no identifier anywhere. */
export function runRecordCounts(
  plan: DeletionPlan,
  counts: Readonly<Record<string, number>>,
): Readonly<Record<string, number>> {
  const tables = planTables(plan)
  return Object.fromEntries(tables.map((table) => [table, counts[table] ?? 0]))
}

/** Rule 3: a run record is counts and a time. This is the shape, and the store enforces it. */
export interface DeletionRunRecord {
  readonly id: string
  readonly startedAt: string
  readonly finishedAt: string
  readonly accountsCompleted: number
  readonly accountsFailed: number
  readonly counts: Readonly<Record<string, number>>
}

/** A delete line that matched nothing is still a line: the screen states zero rather than hiding it. */
export function zeroLines(plan: DeletionPlan): readonly DeletionPlanLine[] {
  return plan.deletes.filter((line) => line.count === 0)
}
