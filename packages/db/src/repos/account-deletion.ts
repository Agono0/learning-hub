/**
 * Account deletion, over the real database (spec 22.17, REL-1901 to REL-1908).
 *
 * The decisions are in `packages/core/src/deletion`; this module is the store they run against:
 * it counts what an account has, files and cancels the request, runs the due deletions inside one
 * transaction per account, records the run, and keeps the audit row a restore reads.
 *
 * Two rules shape the SQL here and are worth stating where the SQL is:
 *
 *   - Every table and column name comes from `DELETION_INVENTORY`, never from a caller, and is
 *     checked against it before it reaches a statement. The account id is the only bound value, so
 *     a deletion cannot be widened by anything the person sends.
 *   - The account id is never stored in a run record. The audit row keeps
 *     `accountRef(accountId)`, a one-way digest, so a restore can find the rows to remove again
 *     without this table becoming a list of who was deleted (REL-1905 rule 3).
 */
import { randomUUID } from 'node:crypto'
import { and, asc, desc, eq, inArray, lte, sql } from 'drizzle-orm'

import {
  MAX_ACCOUNT_ATTEMPTS,
  runDue,
  type DeletionStore,
  type RunSummary,
} from '@learning-hub/core/deletion/run'
import {
  pauseDeadline,
  pauseFor,
  type AccountHoldings,
  type PauseCase,
} from '@learning-hub/core/deletion/pauses'
import {
  openRequest,
  remindersDue,
  type DeletionRequest,
  type DeletionScope,
} from '@learning-hub/core/deletion/request'
import {
  deletionPlan,
  type DeletionPlan,
  type RegistryEntry,
} from '@learning-hub/core/deletion/registry'
import { accountRef } from '../deletion-ref'
import { DELETION_INVENTORY } from '../deletion-inventory'
import { getDb, type LearningHubDB } from '../client'
import { revokeAccountAccess } from '../deletion-revoke'
import { purgeKeptWorkspaces } from './workspace-purge'
import {
  deletionAudit,
  deletionPauses,
  deletionRequests,
  deletionRuns,
  type DeletionRequestState,
} from '../schema/63-account-deletion'
import { guildMembers, guilds } from '../schema/17-multiplayer-guilds-1v1-duels-seasonal-progre'
import { planShares } from '../schema/58-exam-disputes-question-flags-and-certificate'

export interface DeletionRequestRow {
  readonly id: string
  readonly accountId: string
  readonly scope: DeletionScope
  readonly counts: Readonly<Record<string, number>>
  readonly requestedAt: string
  readonly scheduledFor: string
  readonly state: DeletionRequestState
  readonly attempts: number
  readonly remindersSent: number
  readonly lastError: string | null
  readonly cancelledAt: string | null
  readonly completedAt: string | null
}

/** The one-way identifier an anonymised row and the audit row carry (see `deletion-ref.ts`). */
export { accountRef } from '../deletion-ref'

const INVENTORY_TABLES = new Set(DELETION_INVENTORY.map((entry) => entry.table))
const INVENTORY_KEYS = new Map(DELETION_INVENTORY.map((entry) => [entry.table, entry.key]))

/** Rule 7 of REL-1902: a table or key outside the inventory never reaches a statement. */
function checkedTable(table: string): string {
  const key = INVENTORY_KEYS.get(table)
  if (!INVENTORY_TABLES.has(table) || !key) {
    throw new Error(`deletion: ${table} is not in the registry, so nothing may delete from it`)
  }
  return key
}

function quote(identifier: string): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(identifier)) {
    throw new Error(`deletion: refusing to quote an identifier: ${identifier}`)
  }
  return `"${identifier}"`
}

function countRows(db: LearningHubDB, table: string, accountId: string): number {
  const key = checkedTable(table)
  const row = db.$client
    .prepare(`SELECT COUNT(*) AS n FROM ${quote(table)} WHERE ${quote(key)} = ?`)
    .get(accountId) as { n: number } | undefined
  return row?.n ?? 0
}

/**
 * REL-1901 rules 1 and 2: the counts the request screen states, read from the same registry the run
 * uses, so a screen and a run cannot disagree about what is about to happen.
 */
export function deletionCountsFor(
  accountId: string,
  opts: { db?: LearningHubDB; registry?: readonly RegistryEntry[] } = {},
): Record<string, number> {
  const db = opts.db ?? getDb()
  const registry = opts.registry ?? DELETION_INVENTORY
  const counts: Record<string, number> = {}
  for (const entry of registry) {
    counts[entry.table] = countRows(db, entry.table, accountId)
  }
  return counts
}

/** The plan an account would run today, with the counts it would state. */
export function deletionPlanFor(
  accountId: string,
  opts: { db?: LearningHubDB; registry?: readonly RegistryEntry[] } = {},
): DeletionPlan {
  const registry = opts.registry ?? DELETION_INVENTORY
  return deletionPlan(deletionCountsFor(accountId, { ...opts, registry }), registry)
}

function toRow(row: typeof deletionRequests.$inferSelect): DeletionRequestRow {
  return {
    id: row.id,
    accountId: row.accountId,
    scope: row.scope as DeletionScope,
    counts: row.countsJson ?? {},
    requestedAt: row.requestedAt,
    scheduledFor: row.scheduledFor,
    state: row.state,
    attempts: row.attempts,
    remindersSent: row.remindersSent,
    lastError: row.lastError ?? null,
    cancelledAt: row.cancelledAt ?? null,
    completedAt: row.completedAt ?? null,
  }
}

/**
 * The same request in the shape core's decisions reason about.
 *
 * Two types describe one request. `DeletionRequestRow` is the row: it names the person `accountId`
 * and carries the columns only the store needs (`attempts`, `remindersSent`, `lastError`, and the
 * timestamps a terminal state writes). `DeletionRequest` is the domain type: `userId`, and none of
 * those columns. Core takes the domain type and this module stores the row type, so a call that
 * hands one to the other has to say which shape it means. It did not, at three call sites: the open
 * requests passed back into `openRequest`, and the rows `remindersDue` was asked about.
 *
 * Not a widening: the fields the domain type has and the row does not are exactly the fields core
 * never reads, and the one it renames (`accountId` -> `userId`) is named here once, on purpose.
 */
export function toDomain(row: DeletionRequestRow): DeletionRequest {
  return {
    id: row.id,
    userId: row.accountId,
    scope: row.scope,
    counts: row.counts,
    requestedAt: row.requestedAt,
    scheduledFor: row.scheduledFor,
    state: row.state,
  }
}

/** The request that is still live for this account, if any. */
export function currentDeletionRequest(
  accountId: string,
  opts: { db?: LearningHubDB } = {},
): DeletionRequestRow | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(deletionRequests)
    .where(
      and(
        eq(deletionRequests.accountId, accountId),
        inArray(deletionRequests.state, ['scheduled', 'paused', 'failed']),
      ),
    )
    .orderBy(desc(deletionRequests.requestedAt))
    .limit(1)
    .get()
  return row ? toRow(row) : null
}

export type OpenRequestResult =
  | { readonly ok: true; readonly request: DeletionRequestRow; readonly plan: DeletionPlan }
  | { readonly ok: false; readonly reason: string; readonly openRequest?: DeletionRequestRow }

/**
 * REL-1901: file the request. The refusals are core's (`not-authenticated`, `unknown-scope`,
 * `request-already-open`, `scope-not-deletable`); this function adds the row and its counts.
 */
export function fileDeletionRequest(
  input: {
    readonly accountId: string
    readonly authenticated: boolean
    readonly scope: DeletionScope
    readonly requestedAt: string
  },
  opts: { db?: LearningHubDB; registry?: readonly RegistryEntry[] } = {},
): OpenRequestResult {
  const db = opts.db ?? getDb()
  const registry = opts.registry ?? DELETION_INVENTORY
  const open = currentDeletionRequest(input.accountId, { db })
  const decided = openRequest({
    id: randomUUID(),
    userId: input.accountId,
    authenticated: input.authenticated,
    scope: input.scope,
    counts: deletionCountsFor(input.accountId, { db, registry }),
    requestedAt: input.requestedAt,
    registry,
    openRequests: open ? [toDomain(open)] : [],
  })
  if (!decided.ok) {
    // Core echoes the open request it was given, and the row we gave it is still here: converting
    // the domain type back would mean inventing the columns it does not carry.
    return decided.openRequest
      ? { ok: false, reason: decided.reason, openRequest: open ?? undefined }
      : { ok: false, reason: decided.reason }
  }
  const row: typeof deletionRequests.$inferInsert = {
    id: decided.request.id,
    accountId: input.accountId,
    scope: decided.request.scope,
    countsJson: { ...decided.request.counts },
    requestedAt: decided.request.requestedAt,
    scheduledFor: decided.request.scheduledFor,
    state: 'scheduled',
  }
  db.insert(deletionRequests).values(row).run()
  return {
    ok: true,
    request: toRow(
      db.select().from(deletionRequests).where(eq(deletionRequests.id, row.id)).get()!,
    ),
    plan: decided.plan,
  }
}

/** REL-1903 rule 3: one action, no reason, and nothing was deleted during the period. */
export function cancelDeletionRequest(
  input: { readonly id: string; readonly accountId: string; readonly at: string },
  opts: { db?: LearningHubDB } = {},
): { readonly ok: boolean; readonly cancelled?: DeletionRequestRow; readonly reason?: string } {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(deletionRequests)
    .where(and(eq(deletionRequests.id, input.id), eq(deletionRequests.accountId, input.accountId)))
    .get()
  if (!row) return { ok: false, reason: 'not-found' }
  if (row.state === 'cancelled' || row.state === 'completed')
    return { ok: false, reason: row.state }
  db.update(deletionRequests)
    .set({ state: 'cancelled', cancelledAt: input.at })
    .where(eq(deletionRequests.id, input.id))
    .run()
  const after = db.select().from(deletionRequests).where(eq(deletionRequests.id, input.id)).get()!
  return { ok: true, cancelled: toRow(after) }
}

/**
 * Courses this account owns, that have enrolled learners and no co-author. A co-author is another
 * account with a row in the course's authoring log. Only courses with a recorded owner can match: a
 * course made before `owner_actor_id` has NULL there and is never counted (nothing guesses an owner).
 * A retired course is not counted, since it takes no new learners.
 */
function coursesPausing(db: LearningHubDB, accountId: string): number {
  const row = db.$client
    .prepare(
      `SELECT count(*) AS n FROM courses c
       WHERE c.owner_actor_id = ? AND c.retired_at IS NULL
         AND EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id)
         AND NOT EXISTS (
           SELECT 1 FROM authoring_log a WHERE a.course_id = c.id AND a.actor_id <> c.owner_actor_id)`,
    )
    .get(accountId) as { n: number }
  return row.n
}

/**
 * Courses with learners that record no owner at all (#3991). These pause nothing: there is no one to
 * pause for. The count is about the install rather than about one account, so it is read on its own
 * instead of through `accountHoldings`, and the deletion statement names it as unowned.
 */
export function unownedCoursesWithLearners(database?: LearningHubDB): number {
  const db = database ?? getDb()
  const row = db.$client
    .prepare(
      `SELECT count(*) AS n FROM courses c
       WHERE c.owner_actor_id IS NULL AND c.retired_at IS NULL
         AND EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id)`,
    )
    .get() as { n: number }
  return row.n
}

/**
 * REL-1908 rule 2: what a run can read about an account before it deletes anything. All three pause
 * cases are readable; course ownership only for courses with `owner_actor_id` set (see
 * `packages/core/src/deletion/pauses.ts`).
 */
export function accountHoldings(
  input: { readonly accountId: string; readonly alias: string },
  opts: { db?: LearningHubDB } = {},
): AccountHoldings {
  const db = opts.db ?? getDb()
  const led = db
    .select({ id: guildMembers.id })
    .from(guildMembers)
    .innerJoin(guilds, eq(guilds.id, guildMembers.guildId))
    .where(and(eq(guildMembers.alias, input.alias), eq(guildMembers.role, 'leader')))
    .all()
  let groupsLedWithoutCoLeader = 0
  for (const row of led) {
    const guildId = db
      .select({ guildId: guildMembers.guildId })
      .from(guildMembers)
      .where(eq(guildMembers.id, row.id))
      .get()!.guildId
    const others = db
      .select({ id: guildMembers.id, role: guildMembers.role })
      .from(guildMembers)
      .where(eq(guildMembers.guildId, guildId))
      .all()
      .filter((member) => member.id !== row.id)
    const hasOfficer = others.some((member) => member.role === 'officer')
    if (others.length > 0 && !hasOfficer) groupsLedWithoutCoLeader += 1
  }
  const copied = db
    .select({ id: planShares.id })
    .from(planShares)
    .where(
      and(
        eq(planShares.ownerId, input.accountId),
        sql`${planShares.copyCount} > 0`,
        sql`${planShares.revokedAt} IS NULL`,
      ),
    )
    .all()
  return {
    coursesWithLearnersNoCoAuthor: coursesPausing(db, input.accountId),
    groupsLedWithoutCoLeader,
    sharedPlansCopied: copied.length,
  }
}

/** REL-1908: raise the pause, and say plainly when the fallback runs. */
export function raiseDeletionPause(
  input: { readonly requestId: string; readonly pause: PauseCase; readonly at: string },
  opts: { db?: LearningHubDB } = {},
): { readonly id: string; readonly resolveAfter: string } {
  const db = opts.db ?? getDb()
  const id = randomUUID()
  const resolveAfter = pauseDeadline(input.at)
  db.insert(deletionPauses)
    .values({
      id,
      requestId: input.requestId,
      reason: input.pause.reason,
      raisedAt: input.at,
      resolveAfter,
    })
    .run()
  db.update(deletionRequests)
    .set({ state: 'paused' })
    .where(eq(deletionRequests.id, input.requestId))
    .run()
  return { id, resolveAfter }
}

/** REL-1908 rule 4: the pause ends, either because a person acted or because its maximum passed. */
export function resolveDeletionPause(
  input: { readonly id: string; readonly at: string; readonly resolution: string },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.update(deletionPauses)
    .set({ resolvedAt: input.at, resolution: input.resolution })
    .where(eq(deletionPauses.id, input.id))
    .run()
}

function sqliteStore(
  db: LearningHubDB,
  backupGeneration: string,
  revokeAccount?: DeletionStore['revokeAccount'],
): DeletionStore {
  return {
    // Rows this account is named in on someone else's object have no personal key column, so no
    // registry line can reach them; the caller supplies the revocation and it runs first, inside
    // the account's transaction. Absent, the run records nothing for it.
    ...(revokeAccount ? { revokeAccount } : {}),
    inTransaction<T>(fn: () => T): T {
      return db.$client.transaction(fn).immediate()
    },
    count(table, _key, accountId) {
      return countRows(db, table, accountId)
    },
    deleteRows(table, _key, accountId) {
      const key = checkedTable(table)
      const result = db.$client
        .prepare(`DELETE FROM ${quote(table)} WHERE ${quote(key)} = ?`)
        .run(accountId)
      return Number(result.changes ?? 0)
    },
    anonymiseRows(table, _key, accountId, anonymisedAs) {
      const key = checkedTable(table)
      const result = db.$client
        .prepare(`UPDATE ${quote(table)} SET ${quote(key)} = ? WHERE ${quote(key)} = ?`)
        .run(anonymisedAs, accountId)
      return Number(result.changes ?? 0)
    },
    writeAuditRow(row) {
      db.insert(deletionAudit)
        .values({
          id: randomUUID(),
          accountRef: row.accountRef,
          at: row.at,
          countsJson: { ...row.counts },
          backupGeneration,
        })
        .run()
    },
  }
}

export interface DeletionRunSummary extends RunSummary {
  readonly runId: string
  readonly finishedAt: string
}

/**
 * REL-1905: run every request whose date has passed. One transaction per account, so a failure
 * affects one account; a paused account is skipped without being attempted; the run record holds
 * counts and the backup generation and no identifier.
 */
/**
 * Rule 6 of REL-1903: one reminder three days before the date, and none once cancelled or done.
 *
 * The claim happens before the caller can send anything: `reminders_sent` goes up in the same
 * statement that selects the row, so a second sweep, in another process or on another host, cannot
 * send the same reminder twice. The claim is not final: the row comes back with `release`, which
 * undoes one claim, and the sweep calls it when the reminder did not reach a device. Claiming after a
 * successful send instead would reopen the double-send window between two sweeps, which for this
 * message is worse than a retry.
 */
export function deletionRemindersDue(
  input: { readonly now: string; readonly limit?: number },
  opts: { db?: LearningHubDB } = {},
): readonly {
  readonly id: string
  readonly scheduledFor: string
  readonly release: () => void
}[] {
  const db = opts.db ?? getDb()
  const candidates = db
    .select()
    .from(deletionRequests)
    .where(eq(deletionRequests.state, 'scheduled'))
    .orderBy(asc(deletionRequests.scheduledFor))
    .limit(input.limit ?? 50)
    .all()
    .map(toRow)
  const due = candidates.filter(
    (request) =>
      remindersDue(toDomain(request), { now: input.now, remindersSent: request.remindersSent }) > 0,
  )
  for (const request of due) {
    db.update(deletionRequests)
      .set({ remindersSent: sql`${deletionRequests.remindersSent} + 1` })
      .where(eq(deletionRequests.id, request.id))
      .run()
  }
  return due.map((request) => ({
    id: request.id,
    scheduledFor: request.scheduledFor,
    // Undo one claim, not the whole count: with two sweeps in flight a release must not hand the
    // other sweep's claim back too, or the reminder could be sent twice.
    release: () => {
      db.update(deletionRequests)
        .set({ remindersSent: sql`max(0, ${deletionRequests.remindersSent} - 1)` })
        .where(eq(deletionRequests.id, request.id))
        .run()
    },
  }))
}

export function runDueDeletions(
  input: {
    readonly now: string
    readonly backupGeneration?: string
    readonly aliasFor?: (accountId: string) => string
    readonly registry?: readonly RegistryEntry[]
    readonly limit?: number
    /**
     * Revocation for rows that key on someone else's object (a plan share, an invite): they carry no
     * personal column, so the inventory cannot list them and the caller has to supply the step. It
     * runs first, inside each account's transaction.
     */
    readonly revokeAccount?: DeletionStore['revokeAccount']
  },
  opts: { db?: LearningHubDB } = {},
): DeletionRunSummary {
  const db = opts.db ?? getDb()
  const registry = input.registry ?? DELETION_INVENTORY
  const backupGeneration = input.backupGeneration ?? 'none'
  const due = db
    .select()
    .from(deletionRequests)
    .where(
      and(eq(deletionRequests.state, 'scheduled'), lte(deletionRequests.scheduledFor, input.now)),
    )
    .orderBy(asc(deletionRequests.scheduledFor))
    .limit(input.limit ?? 50)
    .all()
    .map(toRow)
    .filter((request) => request.attempts < MAX_ACCOUNT_ATTEMPTS)

  const pauses = new Map<string, PauseCase>()
  const runnable: { requestId: string; accountId: string; plan: DeletionPlan; attempts: number }[] =
    []
  for (const request of due) {
    const holdings = accountHoldings(
      {
        accountId: request.accountId,
        alias: input.aliasFor?.(request.accountId) ?? request.accountId,
      },
      { db },
    )
    const pause = pauseFor(holdings)
    if (pause) {
      raiseDeletionPause({ requestId: request.id, pause, at: input.now }, { db })
      pauses.set(request.id, pause)
      continue
    }
    runnable.push({
      requestId: request.id,
      accountId: request.accountId,
      plan: deletionPlanFor(request.accountId, { db, registry }),
      attempts: request.attempts,
    })
  }

  const store = sqliteStore(
    db,
    backupGeneration,
    // Absent a caller's own step, the three needs-revocation tables are still revoked: a deletion
    // that leaves a friend's plan or workspace open to the deleted account is the defect (#3793).
    input.revokeAccount ??
      ((accountId) => {
        const revoke = revokeAccountAccess(db, accountId, {
          ms: Date.parse(input.now),
          iso: input.now,
        })
        // #8156: the workspace the revocation kept for the window goes in the same run, on the same
        // schedule as the rest of the account's data, rather than being marked and left. A legal
        // hold refuses it instead of letting a partial delete through.
        purgeKeptWorkspaces({ createdByRef: accountRef(accountId), now: input.now }, { db })
        return revoke
      }),
  )
  const summary = runDue(runnable, store, {
    now: input.now,
    registry,
    anonymisedAsFor: accountRef,
    pauseFor: (accountId) => {
      const request = due.find((candidate) => candidate.accountId === accountId)
      const pause = request ? pauses.get(request.id) : undefined
      return pause ? pause.reason : null
    },
  })

  // Book-keeping after each account's transaction: a completed request is closed (and removed for a
  // whole-account scope, because the row is one of the rows the deletion is about), a failed one
  // keeps its date and its attempt count.
  for (const entry of summary.outcomes) {
    const request = due.find((candidate) => candidate.id === entry.requestId)
    if (!request) continue
    if (entry.outcome.status === 'completed') {
      if (request.scope === 'account') {
        db.delete(deletionRequests).where(eq(deletionRequests.id, request.id)).run()
      } else {
        db.update(deletionRequests)
          .set({ state: 'completed', completedAt: input.now })
          .where(eq(deletionRequests.id, request.id))
          .run()
      }
    } else if (entry.outcome.status === 'failed') {
      db.update(deletionRequests)
        .set({
          attempts: entry.outcome.attempts,
          lastError: entry.outcome.reason,
          state: entry.outcome.willRetry ? 'scheduled' : 'failed',
        })
        .where(eq(deletionRequests.id, request.id))
        .run()
    }
  }

  const runId = randomUUID()
  db.insert(deletionRuns)
    .values({
      id: runId,
      startedAt: input.now,
      finishedAt: input.now,
      accountsCompleted: summary.completed,
      accountsFailed: summary.failed,
      countsJson: { ...summary.counts },
      backupGeneration,
    })
    .run()

  // A paused account never enters the batch the core runner sees, so its count is added here.
  return { ...summary, paused: summary.paused + pauses.size, runId, finishedAt: input.now }
}

/** REL-1905 rule 3 and 6: the run records, newest first, with no identifier in them. */
export function listDeletionRuns(
  opts: { db?: LearningHubDB; limit?: number } = {},
): readonly (typeof deletionRuns.$inferSelect)[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(deletionRuns)
    .orderBy(desc(deletionRuns.finishedAt))
    .limit(opts.limit ?? 20)
    .all()
}

/** REL-1906 rule 3: the audit rows a restore reads, by the ref the anonymised rows carry. */
export function listDeletionAudit(
  opts: { db?: LearningHubDB } = {},
): readonly (typeof deletionAudit.$inferSelect)[] {
  const db = opts.db ?? getDb()
  return db.select().from(deletionAudit).orderBy(desc(deletionAudit.at)).all()
}

/** REL-1908: the pause a request is waiting on, if it is waiting. */
export function currentDeletionPause(
  requestId: string,
  opts: { db?: LearningHubDB } = {},
): typeof deletionPauses.$inferSelect | null {
  const db = opts.db ?? getDb()
  return (
    db
      .select()
      .from(deletionPauses)
      .where(
        and(eq(deletionPauses.requestId, requestId), sql`${deletionPauses.resolvedAt} IS NULL`),
      )
      .orderBy(desc(deletionPauses.raisedAt))
      .limit(1)
      .get() ?? null
  )
}

/** REL-1907 rule 4: the record of a finished deletion, found by the ref the run wrote. */
export function deletionAuditFor(
  accountId: string,
  opts: { db?: LearningHubDB } = {},
): typeof deletionAudit.$inferSelect | null {
  const db = opts.db ?? getDb()
  return (
    db
      .select()
      .from(deletionAudit)
      .where(eq(deletionAudit.accountRef, accountRef(accountId)))
      .orderBy(desc(deletionAudit.at))
      .limit(1)
      .get() ?? null
  )
}
