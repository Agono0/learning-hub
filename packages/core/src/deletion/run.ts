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
  /** Rule 6: one row per account, holding the date and the counts and no identifier. */
  writeAuditRow(row: {
    readonly accountRef: string
    readonly at: string
    readonly counts: Readonly<Record<string, number>>
  }): void
  /**
   * Rows this account is named in on someone else's object: a plan share it accepted, an invite it
   * answered. Those rows carry no personal key column, so no registry line can reach them, and the
   * store has to revoke them by name before the delete loop runs. Called first, inside the same
   * transaction, so the share answers not-found rather than briefly outliving its owner.
   *
   * Optional because a store may not have any such rows to revoke yet; when it is absent the run
   * records nothing for this and says so in the counts.
   */
  revokeAccount?(accountId: string): {
    readonly sharesWithdrawn: number
    readonly invitesVoided: number
    /**
     * Plan-share invites voided: one the account accepted on another person's share, and one it
     * issued on its own (#3793). Optional: older stores omit it.
     */
    readonly planInvitesRevoked?: number
    /** Workspace memberships the account held, scrubbed and detached. Optional: older stores omit it. */
    readonly membershipsRemoved?: number
    /**
     * Workspaces the account created that still hold another member: ownership moved to the earliest
     * surviving member (#6163). Optional: older stores omit it.
     */
    readonly workspacesOwnershipTransferred?: number
    /**
     * Workspaces the account created whose surviving members all have `actor_id = NULL`: the creator
     * was replaced with the ref an anonymised row carries (#6163). Optional: older stores omit it.
     */
    readonly workspacesAnonymised?: number
    /**
     * Workspaces the account was the last member of: kept for the window, marked
     * `read-only-deleting`, and taken by the purge (#6163). Optional: older stores omit it.
     */
    readonly workspacesLeftOwnerless?: number
    /** Access grants that named the account as their principal and were removed (#7608). */
    readonly grantsRevoked?: number
    /** Access grants the account created for others, kept with the creator replaced (#7608). */
    readonly grantsAnonymised?: number
    /** Page shares that named the account as principal and were removed (#8172). */
    readonly shareGrantsRevoked?: number
    /** Collection shares that named the account as principal and were removed (#8172). */
    readonly collectionSharesRevoked?: number
    /** Grant-change rows whose subject or actor was the account, both columns replaced (#8172). */
    readonly grantChangesAnonymised?: number
    /** Saved audit filters stored under the account's workspace member rows (#8172). */
    readonly savedFiltersRemoved?: number
    readonly buddyPairingsEnded?: number
    readonly presenceRowsRemoved?: number
  }
}

/**
 * The counts a revocation reports, under their own names in the audit row. They are deliberately
 * not registry table names: a registry over personal key columns cannot see a row that keys on
 * someone else's object, so counting them as if they were a table would be a lie about what the
 * registry covers.
 */
export const REVOKED_SHARES_KEY = 'plan_shares_withdrawn'
export const REVOKED_INVITES_KEY = 'plan_invites_voided'
export const REVOKED_PLAN_INVITES_KEY = 'plan_share_invites_revoked'
export const REVOKED_MEMBERSHIPS_KEY = 'workspace_memberships_removed'
export const REVOKED_WORKSPACE_CREATORS_KEY = 'workspace_creators_anonymised'
export const REVOKED_WORKSPACE_TRANSFERS_KEY = 'workspace_ownership_transferred'
export const REVOKED_WORKSPACE_OWNERLESS_KEY = 'workspaces_left_ownerless'
export const REVOKED_GRANTS_KEY = 'access_grants_revoked'
export const REVOKED_GRANTS_CREATOR_KEY = 'access_grants_anonymised'
export const REVOKED_SHARE_GRANTS_KEY = 'page_shares_revoked'
export const REVOKED_COLLECTION_SHARES_KEY = 'collection_shares_revoked'
export const REVOKED_GRANT_CHANGES_KEY = 'grant_changes_anonymised'
export const REVOKED_SAVED_FILTERS_KEY = 'audit_saved_filters_removed'
export const REVOKED_BUDDIES_KEY = 'buddy_pairings_ended'
export const REVOKED_PRESENCE_KEY = 'presence_rows_removed'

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
  /** What the store revoked on other people's objects, or null when the store has no such step. */
  readonly revoked: ReturnType<NonNullable<DeletionStore['revokeAccount']>> | null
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
      // First, before anything is deleted: a share or an invite that names this account lives on
      // someone else's object and has no personal key column, so the delete loop cannot see it. It
      // is revoked by name here, inside the transaction, so it stops resolving at the same moment
      // the account's own rows go rather than a moment later.
      const revoked = store.revokeAccount?.(input.accountId) ?? null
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
      const auditCounts: Record<string, number> = { ...deleted }
      if (revoked) {
        auditCounts[REVOKED_SHARES_KEY] = revoked.sharesWithdrawn
        auditCounts[REVOKED_INVITES_KEY] = revoked.invitesVoided
        if (revoked.planInvitesRevoked !== undefined) {
          auditCounts[REVOKED_PLAN_INVITES_KEY] = revoked.planInvitesRevoked
        }
        if (revoked.membershipsRemoved !== undefined) {
          auditCounts[REVOKED_MEMBERSHIPS_KEY] = revoked.membershipsRemoved
        }
        if (revoked.workspacesOwnershipTransferred !== undefined) {
          auditCounts[REVOKED_WORKSPACE_TRANSFERS_KEY] = revoked.workspacesOwnershipTransferred
        }
        if (revoked.workspacesAnonymised !== undefined) {
          auditCounts[REVOKED_WORKSPACE_CREATORS_KEY] = revoked.workspacesAnonymised
        }
        if (revoked.workspacesLeftOwnerless !== undefined) {
          auditCounts[REVOKED_WORKSPACE_OWNERLESS_KEY] = revoked.workspacesLeftOwnerless
        }
        if (revoked.grantsRevoked !== undefined) {
          auditCounts[REVOKED_GRANTS_KEY] = revoked.grantsRevoked
        }
        if (revoked.grantsAnonymised !== undefined) {
          auditCounts[REVOKED_GRANTS_CREATOR_KEY] = revoked.grantsAnonymised
        }
        if (revoked.shareGrantsRevoked !== undefined) {
          auditCounts[REVOKED_SHARE_GRANTS_KEY] = revoked.shareGrantsRevoked
        }
        if (revoked.collectionSharesRevoked !== undefined) {
          auditCounts[REVOKED_COLLECTION_SHARES_KEY] = revoked.collectionSharesRevoked
        }
        if (revoked.grantChangesAnonymised !== undefined) {
          auditCounts[REVOKED_GRANT_CHANGES_KEY] = revoked.grantChangesAnonymised
        }
        if (revoked.savedFiltersRemoved !== undefined) {
          auditCounts[REVOKED_SAVED_FILTERS_KEY] = revoked.savedFiltersRemoved
        }
        if (revoked.buddyPairingsEnded !== undefined) {
          auditCounts[REVOKED_BUDDIES_KEY] = revoked.buddyPairingsEnded
        }
        if (revoked.presenceRowsRemoved !== undefined) {
          auditCounts[REVOKED_PRESENCE_KEY] = revoked.presenceRowsRemoved
        }
      }
      store.writeAuditRow({
        accountRef: input.anonymisedAs,
        at: input.now,
        counts: auditCounts,
      })
      return { counts: { deleted, anonymised, revoked }, remaining }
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
      if (outcome.counts.revoked) {
        counts[REVOKED_SHARES_KEY] =
          (counts[REVOKED_SHARES_KEY] ?? 0) + outcome.counts.revoked.sharesWithdrawn
        counts[REVOKED_INVITES_KEY] =
          (counts[REVOKED_INVITES_KEY] ?? 0) + outcome.counts.revoked.invitesVoided
        if (outcome.counts.revoked.planInvitesRevoked !== undefined) {
          counts[REVOKED_PLAN_INVITES_KEY] =
            (counts[REVOKED_PLAN_INVITES_KEY] ?? 0) + outcome.counts.revoked.planInvitesRevoked
        }
        if (outcome.counts.revoked.membershipsRemoved !== undefined) {
          counts[REVOKED_MEMBERSHIPS_KEY] =
            (counts[REVOKED_MEMBERSHIPS_KEY] ?? 0) + outcome.counts.revoked.membershipsRemoved
        }
        if (outcome.counts.revoked.workspacesOwnershipTransferred !== undefined) {
          counts[REVOKED_WORKSPACE_TRANSFERS_KEY] =
            (counts[REVOKED_WORKSPACE_TRANSFERS_KEY] ?? 0) +
            outcome.counts.revoked.workspacesOwnershipTransferred
        }
        if (outcome.counts.revoked.workspacesAnonymised !== undefined) {
          counts[REVOKED_WORKSPACE_CREATORS_KEY] =
            (counts[REVOKED_WORKSPACE_CREATORS_KEY] ?? 0) + outcome.counts.revoked.workspacesAnonymised
        }
        if (outcome.counts.revoked.workspacesLeftOwnerless !== undefined) {
          counts[REVOKED_WORKSPACE_OWNERLESS_KEY] =
            (counts[REVOKED_WORKSPACE_OWNERLESS_KEY] ?? 0) +
            outcome.counts.revoked.workspacesLeftOwnerless
        }
        if (outcome.counts.revoked.grantsRevoked !== undefined) {
          counts[REVOKED_GRANTS_KEY] =
            (counts[REVOKED_GRANTS_KEY] ?? 0) + outcome.counts.revoked.grantsRevoked
        }
        if (outcome.counts.revoked.grantsAnonymised !== undefined) {
          counts[REVOKED_GRANTS_CREATOR_KEY] =
            (counts[REVOKED_GRANTS_CREATOR_KEY] ?? 0) + outcome.counts.revoked.grantsAnonymised
        }
        if (outcome.counts.revoked.shareGrantsRevoked !== undefined) {
          counts[REVOKED_SHARE_GRANTS_KEY] =
            (counts[REVOKED_SHARE_GRANTS_KEY] ?? 0) + outcome.counts.revoked.shareGrantsRevoked
        }
        if (outcome.counts.revoked.collectionSharesRevoked !== undefined) {
          counts[REVOKED_COLLECTION_SHARES_KEY] =
            (counts[REVOKED_COLLECTION_SHARES_KEY] ?? 0) +
            outcome.counts.revoked.collectionSharesRevoked
        }
        if (outcome.counts.revoked.grantChangesAnonymised !== undefined) {
          counts[REVOKED_GRANT_CHANGES_KEY] =
            (counts[REVOKED_GRANT_CHANGES_KEY] ?? 0) + outcome.counts.revoked.grantChangesAnonymised
        }
        if (outcome.counts.revoked.savedFiltersRemoved !== undefined) {
          counts[REVOKED_SAVED_FILTERS_KEY] =
            (counts[REVOKED_SAVED_FILTERS_KEY] ?? 0) + outcome.counts.revoked.savedFiltersRemoved
        }
        if (outcome.counts.revoked.buddyPairingsEnded !== undefined) {
          counts[REVOKED_BUDDIES_KEY] =
            (counts[REVOKED_BUDDIES_KEY] ?? 0) + outcome.counts.revoked.buddyPairingsEnded
        }
        if (outcome.counts.revoked.presenceRowsRemoved !== undefined) {
          counts[REVOKED_PRESENCE_KEY] =
            (counts[REVOKED_PRESENCE_KEY] ?? 0) + outcome.counts.revoked.presenceRowsRemoved
        }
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
  const record: Record<string, number> = Object.fromEntries(
    tables.map((table) => [table, counts[table] ?? 0]),
  )
  // The two revocation counts are not registry tables, but a deletion that revoked eleven shares
  // has to say eleven, so they travel with the record under their own names.
  for (const key of [
    REVOKED_SHARES_KEY,
    REVOKED_INVITES_KEY,
    REVOKED_PLAN_INVITES_KEY,
    REVOKED_MEMBERSHIPS_KEY,
    REVOKED_BUDDIES_KEY,
    REVOKED_PRESENCE_KEY,
    REVOKED_WORKSPACE_CREATORS_KEY,
  ]) {
    if (counts[key] !== undefined) record[key] = counts[key] as number
  }
  return record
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
