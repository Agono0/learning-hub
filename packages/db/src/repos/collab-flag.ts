/**
 * Learning HUB, live editing switch (migration 394, spec 09 COL-001). Off unless a row says on.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { collabFlags } from '../schema'

type Opts = { db?: LearningHubDB; now?: number }

export function isLive(workspaceId: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const row = db.select().from(collabFlags).where(eq(collabFlags.workspaceId, workspaceId)).get()
  return row?.live === true
}

export function setLive(workspaceId: string, live: boolean, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const updatedAt = opts.now ?? Date.now()
  db.insert(collabFlags)
    .values({ workspaceId, live, updatedAt })
    .onConflictDoUpdate({ target: collabFlags.workspaceId, set: { live, updatedAt } })
    .run()
  return live
}
