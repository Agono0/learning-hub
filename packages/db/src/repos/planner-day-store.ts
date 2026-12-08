/**
 * The planner day store (spec 08.05, AMB-501/504/506): three small documents the day surfaces read and
 * write whole. Keys are validated by the route, not here, so this file stays a plain read and write.
 *
 * Whose document (#8197). The table used to hold one row per key for the whole install, so a second
 * workspace's energy fit replaced the first's and every seat shared one night guard. A row is now
 * either the install's own - no workspace and no learner - or one seat's, named by
 * `(workspace_id, learner_id)`. `scope` is how a caller says which of those it is reading or writing,
 * and it defaults to the install's own, which is what every caller was before the column existed.
 *
 * A seat that has never written a document reads the install's own for that key rather than nothing.
 * A blank panel where the owner has a value is a regression, not a default.
 */
import { and, eq, isNull, type SQL } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { plannerDayStore } from '../schema'

export interface PlannerDayRow {
  key: string
  value: string
  updatedAt: string
}

/** Which document a caller reads or writes. Both null is the install's own. */
export interface PlannerDayScope {
  workspaceId: string | null
  learnerId: string | null
}

/** The install's own documents: the rows every install already has. */
export const INSTALL_DAY_SCOPE: PlannerDayScope = { workspaceId: null, learnerId: null }

/** The rows this scope names, as a condition rather than a post-hoc filter. */
function named(scope: PlannerDayScope): SQL {
  const workspace =
    scope.workspaceId === null
      ? isNull(plannerDayStore.workspaceId)
      : eq(plannerDayStore.workspaceId, scope.workspaceId)
  const learner =
    scope.learnerId === null
      ? isNull(plannerDayStore.learnerId)
      : eq(plannerDayStore.learnerId, scope.learnerId)
  return and(workspace, learner) as SQL
}

const toRow = (row: typeof plannerDayStore.$inferSelect): PlannerDayRow => ({
  key: row.key,
  value: row.value,
  updatedAt: row.updatedAt,
})

/**
 * The documents a caller reads: the install's own, with the seat's own laid over them per key. A seat
 * with no document for a key reads the install's, and a seat reading as the install's own reads only
 * those.
 */
export function listPlannerDayStore(
  options: { database?: LearningHubDB; scope?: PlannerDayScope } = {},
): PlannerDayRow[] {
  const db = options.database ?? getDb()
  const scope = options.scope ?? INSTALL_DAY_SCOPE
  const own = db.select().from(plannerDayStore).where(named(INSTALL_DAY_SCOPE)).all()
  if (scope.learnerId === null) return own.map(toRow)
  const byKey = new Map(own.map((row) => [row.key, row]))
  for (const row of db.select().from(plannerDayStore).where(named(scope)).all()) {
    byKey.set(row.key, row)
  }
  return [...byKey.values()].map(toRow)
}

export function getPlannerDayValue(
  key: string,
  options: { database?: LearningHubDB; scope?: PlannerDayScope } = {},
): string | null {
  const db = options.database ?? getDb()
  const scope = options.scope ?? INSTALL_DAY_SCOPE
  const seatRow = db
    .select()
    .from(plannerDayStore)
    .where(and(named(scope), eq(plannerDayStore.key, key)))
    .get()
  if (seatRow) return seatRow.value
  if (scope.learnerId === null) return null
  const own = db
    .select()
    .from(plannerDayStore)
    .where(and(named(INSTALL_DAY_SCOPE), eq(plannerDayStore.key, key)))
    .get()
  return own?.value ?? null
}

/**
 * Write one document; the value is stored exactly as given so the client reads back what it wrote.
 * The row is the one this scope names, created on first write - which is the row a member's first
 * save lands in, under `(workspace_id, learner_id, key)`.
 */
export function setPlannerDayValue(
  key: string,
  value: string,
  options: { database?: LearningHubDB } & { now?: string; scope?: PlannerDayScope } = {},
): PlannerDayRow {
  const db = options.database ?? getDb()
  const scope = options.scope ?? INSTALL_DAY_SCOPE
  const updatedAt = options.now ?? new Date().toISOString()
  const existing = db
    .select({ id: plannerDayStore.id })
    .from(plannerDayStore)
    .where(and(named(scope), eq(plannerDayStore.key, key)))
    .get()
  if (existing) {
    db.update(plannerDayStore).set({ value, updatedAt }).where(eq(plannerDayStore.id, existing.id)).run()
    return { key, value, updatedAt }
  }
  db.insert(plannerDayStore)
    .values({
      workspaceId: scope.workspaceId,
      learnerId: scope.learnerId,
      key,
      value,
      updatedAt,
    })
    .run()
  return { key, value, updatedAt }
}
