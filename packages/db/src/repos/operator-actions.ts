/**
 * Operator console records (spec 15.13 SUP-003, spec 27.18 ENC-178). The rule - which action may
 * run, what a record holds, and that a secret-shaped parameter is refused - lives in
 * `@learning-hub/core/operator/console`; this file stores and reads the rows it produced.
 */
import { desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { operatorActions } from '../schema'

export interface OperatorActionRecord {
  id: string
  actor: string
  target: string
  action: string
  reason: string
  allowed: boolean
  params: Record<string, string | number | boolean>
  at: number
}

const toRecord = (row: typeof operatorActions.$inferSelect): OperatorActionRecord => ({
  id: row.id,
  actor: row.actor,
  target: row.target,
  action: row.action,
  reason: row.reason,
  allowed: row.allowed === 1,
  params: row.params ?? {},
  at: row.at,
})

export function recordOperatorAction(
  input: {
    id: string
    actor: string
    target: string
    action: string
    reason: string
    allowed: boolean
    params?: Record<string, string | number | boolean>
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): OperatorActionRecord {
  const db = opts.db ?? getDb()
  const [row] = db
    .insert(operatorActions)
    .values({
      id: input.id,
      actor: input.actor,
      target: input.target,
      action: input.action,
      reason: input.reason,
      allowed: input.allowed ? 1 : 0,
      params: input.params ?? {},
      at: opts.now ?? Date.now(),
    })
    .returning()
    .all()
  if (!row) throw new Error('operator action insert returned no row')
  return toRecord(row)
}

/** The log, newest first: one workspace's rows when `target` is given, otherwise the whole install. */
export function listOperatorActions(
  input: { target?: string; limit?: number } = {},
  opts: { db?: LearningHubDB } = {},
): OperatorActionRecord[] {
  const db = opts.db ?? getDb()
  const query = db.select().from(operatorActions)
  const rows = (input.target ? query.where(eq(operatorActions.target, input.target)) : query)
    .orderBy(desc(operatorActions.at))
    .limit(Math.min(Math.max(input.limit ?? 50, 1), 200))
    .all()
  return rows.map(toRecord)
}

/** How many attempts a workspace has, and how many were refused - the console's header count. */
export function operatorActionCounts(
  input: { target: string },
  opts: { db?: LearningHubDB } = {},
): { total: number; refused: number } {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(operatorActions)
    .where(eq(operatorActions.target, input.target))
    .all()
  return { total: rows.length, refused: rows.filter((row) => row.allowed === 0).length }
}
