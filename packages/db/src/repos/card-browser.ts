/**
 * The card browser's read path and its bulk writer (spec 10.17 CBR-002 and CBR-003).
 *
 * The rules live in `@learning-hub/core/browser/index` and this file only executes them: the read is
 * one bounded query (never a full-table scan of `cards`), the action is one transaction, and the undo
 * record is the plan's before states, so an undo restores exactly what the action touched.
 *
 * Nothing here decides what a card is: the FSRS columns are read and written back untouched, because
 * a bulk suspend is a queue decision and never a grade (SES-004). The only columns these actions
 * write are the ones a browser action owns: `deck_id`, `tags`, `suspended`, `bury_until`.
 */
import { and, eq, inArray, isNull, sql, type SQL } from 'drizzle-orm'
import { writeSeatBury } from './card-learner-state'
import {
  planBulk,
  planUndo,
  undoRecordOf,
  withMissing,
  type BulkPlan,
  type BulkUndoRecord,
  type CardBulkRequest,
  type UndoPlan,
} from '@learning-hub/core/browser/index'
import { getDb, type LearningHubDB } from '../client'
import { MAX_ROW_LIMIT, rowLimit } from '../limits'
import { cards } from '../schema'
import { computeRecordNaturalKey, recordDeletionTombstone } from '../sync'
import { withTransaction } from '../transaction'
import { logDeletion } from '../deletion-log'
import { appendAuditEvent } from './workspace-audit-trail'

export type BrowserCardRow = typeof cards.$inferSelect

/** SQLite refuses more than a few hundred bound parameters; ids are read and written in batches. */
const ID_BATCH = 400

/**
 * Whose cards a read may see (#6433). A card id arrives from the request, and a capability says
 * nothing about which row it names: the workspace is the filter, not a check after the read.
 *
 * `null` is the install's own content, so it matches `isNull` rather than matching nothing -
 * `eq(column, null)` compiles and never matches, which is the quiet way to lose a row.
 */
export interface BrowserScope {
  workspaceId: string | null
}

function workspaceClause(scope: BrowserScope): SQL {
  return scope.workspaceId === null
    ? isNull(cards.workspaceId)
    : eq(cards.workspaceId, scope.workspaceId)
}

/** The filters SQL can apply. Text and ordering stay in core, where the page rule is tested. */
function filterSql(
  filter: {
    deckId: number | null
    tags: string[]
    state: number | null
    suspended: boolean | null
  },
  scope: BrowserScope,
): SQL[] {
  const clauses: SQL[] = [workspaceClause(scope)]
  if (filter.deckId !== null) clauses.push(eq(cards.deckId, filter.deckId))
  if (filter.state !== null) clauses.push(eq(cards.state, filter.state))
  if (filter.suspended !== null) clauses.push(eq(cards.suspended, filter.suspended))
  for (const tag of filter.tags)
    clauses.push(
      sql`exists (select 1 from json_each(${cards.tags}) where json_each.value = ${tag})`,
    )
  return clauses
}

/**
 * Every card the filter matches, up to the row guard's ceiling, with `truncated` telling the caller
 * whether that ceiling was reached. A total computed from a truncated read is a floor, and the
 * preview says so rather than presenting it as a fact (CBR-003 rule 2).
 *
 * Ordering: the two column sorts are ordered in SQL so the ceiling keeps the rows a reader would
 * expect; a text sort has to see the set before it can order it, so it reads in creation order and
 * the core orders it.
 */
export function readBrowserCandidates(
  filter: {
    deckId: number | null
    tags: string[]
    state: number | null
    suspended: boolean | null
    sort: 'created' | 'due' | 'text'
    dir: 'asc' | 'desc'
  },
  scope: BrowserScope,
  db: LearningHubDB = getDb(),
): { rows: BrowserCardRow[]; truncated: boolean } {
  const clauses = filterSql(filter, scope)
  const limit = rowLimit(MAX_ROW_LIMIT, MAX_ROW_LIMIT)
  const direction = filter.dir === 'asc' ? sql`asc` : sql`desc`

  const order =
    filter.sort === 'due'
      ? [
          sql`case when ${cards.due} is null or ${cards.due} = '' then 1 else 0 end asc`,
          sql`${cards.due} ${direction}`,
          sql`${cards.id} asc`,
        ]
      : filter.sort === 'created'
        ? [sql`${cards.createdAt} ${direction}`, sql`${cards.id} asc`]
        : [sql`${cards.createdAt} desc`, sql`${cards.id} asc`]

  const rows = db
    .select()
    .from(cards)
    .where(clauses.length ? and(...clauses) : undefined)
    .orderBy(...order)
    .limit(limit)
    .all()

  return { rows, truncated: rows.length >= limit }
}

/** The rows a plan is built from and an undo is checked against, by id, in batches. */
export function browserRowsByIds(
  ids: readonly number[],
  scope: BrowserScope,
  db: LearningHubDB = getDb(),
): BrowserCardRow[] {
  const unique = [...new Set(ids)]
  const out: BrowserCardRow[] = []
  for (let at = 0; at < unique.length; at += ID_BATCH) {
    const batch = unique.slice(at, at + ID_BATCH)
    const rows = db
      .select()
      .from(cards)
      .where(and(inArray(cards.id, batch), workspaceClause(scope)))
      .all()
    out.push(...rows)
  }
  return out
}

export interface CardBulkWrite {
  plan: BulkPlan
  undo: BulkUndoRecord | null
  /** Set when the audit row was written; a null workspace means the action ran unaudited. */
  audited: boolean
}

export interface CardBulkOptions {
  /**
   * The workspace whose cards the action may touch, and whose audit chain records it (#6433).
   *
   * One field for both because they are one fact: the rows written are the rows the audit row
   * describes. `null` is the install's own content. An id naming another workspace's card is not
   * found, so the action reports it missing rather than changing a row it cannot see.
   */
  workspaceId?: string | null
  actor?: string | null
  /** The filter key the action ran on, so the audit row says which query changed these cards. */
  query?: string
  /** Injectable clock for tests. */
  now?: Date
  db?: LearningHubDB
}

/**
 * Applies one bulk action to the ids the caller resolved, in a single transaction (rule 5).
 *
 * The rows are re-read inside the transaction, so `before` is the state that is actually replaced and
 * the change count is counted from those rows rather than from what the screen showed a minute ago.
 * A failure anywhere rolls the whole batch back: a half-applied suspend is the partial state rule 5
 * exists to forbid.
 */
export function applyCardBulk(
  ids: readonly number[],
  request: CardBulkRequest,
  opts: CardBulkOptions = {},
): CardBulkWrite {
  const now = opts.now ?? new Date()
  const database = opts.db ?? getDb()
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const rows = browserRowsByIds(ids, { workspaceId: opts.workspaceId ?? null }, handle)
    const plan = withMissing(planBulk(request, rows, now), ids)

    for (const change of plan.changed) {
      if (request.action === 'delete') continue
      handle
        .update(cards)
        .set({
          deckId: change.after.deckId,
          tags: change.after.tags,
          suspended: change.after.suspended,
          buryUntil: change.after.buryUntil,
        })
        .where(eq(cards.id, change.id))
        .run()
      // Burying is per learner (#6794): the seat that ran the action records its own, so a member's
      // bury does not hide the card from another seat. `cards.bury_until` above stays the install's.
      if (opts.actor && change.after.buryUntil !== change.before.buryUntil) {
        writeSeatBury(handle, {
          cardId: change.id,
          seat: opts.actor,
          buryUntil: change.after.buryUntil,
          now,
        })
      }
    }

    if (request.action === 'delete' && plan.changed.length > 0) {
      const deleted = rows.filter((row) => plan.changed.some((change) => change.id === row.id))
      handle
        .delete(cards)
        .where(
          inArray(
            cards.id,
            plan.changed.map((change) => change.id),
          ),
        )
        .run()
      for (const row of deleted) {
        // A tombstone keeps the card from coming back on the next sync from a device that still has
        // it; the natural key is the same one the single-card delete writes.
        try {
          const key = computeRecordNaturalKey('cards', {
            deck_id: row.deckId,
            source_key: row.sourceKey,
            type: row.type,
            content: JSON.stringify(row.content),
          })
          if (key) recordDeletionTombstone('cards', key)
        } catch {
          // Best effort: a failed tombstone must never fail the learner's delete.
        }
        logDeletion({
          itemType: 'card',
          itemId: String(row.id),
          title: cardTitle(row),
          permanent: true,
        })
      }
    }

    let audited = false
    if (opts.workspaceId && opts.actor) {
      appendAuditEvent(handle, {
        workspaceId: opts.workspaceId,
        actor: opts.actor,
        action: `cards.bulk.${request.action}`,
        target: opts.query ?? 'selection',
        newValue: {
          action: request.action,
          total: plan.changed.length + plan.unchanged.length + plan.skipped.length,
          changed: plan.changed.length,
          unchanged: plan.unchanged.length,
          skipped: plan.skipped.length,
          missing: plan.missing.length,
        },
      })
      audited = true
    }

    return {
      plan,
      undo: plan.changed.length > 0 && request.action !== 'delete' ? undoRecordOf(plan, now) : null,
      audited,
    }
  }, database)
}

/**
 * Plays an undo record back (rule 6). Every refusal is reported with its reason: a card reviewed since
 * the action refuses the whole undo, and a card that changed another way is skipped and named rather
 * than overwritten.
 */
export function undoCardBulk(
  record: BulkUndoRecord,
  opts: { db?: LearningHubDB; workspaceId?: string | null; actor?: string | null } = {},
): UndoPlan & { restored: number } {
  const database = opts.db ?? getDb()
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const rows = browserRowsByIds(
      record.cards.map((card) => card.id),
      { workspaceId: opts.workspaceId ?? null },
      handle,
    )
    const plan = planUndo(record, rows)
    for (const change of plan.restore) {
      handle
        .update(cards)
        .set({
          deckId: change.after.deckId,
          tags: change.after.tags,
          suspended: change.after.suspended,
          buryUntil: change.after.buryUntil,
        })
        .where(eq(cards.id, change.id))
        .run()
      // The undo puts back the seat's bury as well as the install's (#6794), so a member's undo does
      // not leave their own row holding a bury the action took back.
      if (opts.actor && change.after.buryUntil !== change.before.buryUntil) {
        writeSeatBury(handle, {
          cardId: change.id,
          seat: opts.actor,
          buryUntil: change.after.buryUntil,
        })
      }
    }
    if (plan.restore.length > 0 && opts.workspaceId && opts.actor) {
      appendAuditEvent(handle, {
        workspaceId: opts.workspaceId,
        actor: opts.actor,
        action: `cards.bulk.undo.${record.action}`,
        target: record.at,
        newValue: { restored: plan.restore.length, skipped: plan.skipped.length },
      })
    }
    return { ...plan, restored: plan.restore.length }
  }, database)
}

/** The title a deletion log row shows: the card's own first line, never its whole content. */
function cardTitle(row: BrowserCardRow): string {
  const content = row.content as Record<string, unknown> | null
  for (const key of ['front', 'text', 'prompt', 'question', 'cloze']) {
    const value = content?.[key]
    if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 200)
  }
  return `card ${row.id}`
}
