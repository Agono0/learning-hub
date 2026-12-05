/**
 * The planner day store (spec 08.05, AMB-501/504/506): three small documents the day surfaces read and
 * write whole. Keys are validated by the route, not here, so this file stays a plain read and write.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { plannerDayStore } from '../schema'

export interface PlannerDayRow {
  key: string
  value: string
  updatedAt: string
}

export function listPlannerDayStore(options: { database?: LearningHubDB } = {}): PlannerDayRow[] {
  const db = options.database ?? getDb()
  return db.select().from(plannerDayStore).all()
}

export function getPlannerDayValue(
  key: string,
  options: { database?: LearningHubDB } = {},
): string | null {
  const db = options.database ?? getDb()
  const row = db.select().from(plannerDayStore).where(eq(plannerDayStore.key, key)).get()
  return row?.value ?? null
}

/** Write one document; the value is stored exactly as given so the client reads back what it wrote. */
export function setPlannerDayValue(
  key: string,
  value: string,
  options: { database?: LearningHubDB } & { now?: string } = {},
): PlannerDayRow {
  const db = options.database ?? getDb()
  const updatedAt = options.now ?? new Date().toISOString()
  db.insert(plannerDayStore)
    .values({ key, value, updatedAt })
    .onConflictDoUpdate({ target: plannerDayStore.key, set: { value, updatedAt } })
    .run()
  return { key, value, updatedAt }
}
