/**
 * The workspace access revision (spec 11 PRM-102 rule 2).
 *
 * The cache in `@learning-hub/core/permissions/cache` can tell that an entry is stale, but it cannot
 * find the entries. This is the other half: one counter per workspace, bumped by every write that
 * changes who may do what, so every cached role for the workspace is stale the moment the write
 * lands. The counter is read back after the bump, because two writers racing must not both believe
 * they produced revision 4.
 */
import { eq, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { workspaces } from '../schema'

/** The workspace's current revision, or null when the workspace does not exist. */
export function readWorkspaceAccessRevision(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): number | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ revision: workspaces.accessRevision })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get()
  return row ? row.revision : null
}

/**
 * Bump the revision and answer the value the write produced. One statement, so two writers cannot
 * read the same number: the increment happens in the database, not in the caller.
 */
export function bumpWorkspaceAccessRevision(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): number | null {
  const db = opts.db ?? getDb()
  const updated = db
    .update(workspaces)
    .set({ accessRevision: sql`${workspaces.accessRevision} + 1` })
    .where(eq(workspaces.id, workspaceId))
    .returning({ revision: workspaces.accessRevision })
    .get()
  return updated ? updated.revision : null
}
