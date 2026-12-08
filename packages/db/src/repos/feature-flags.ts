/**
 * The feature-flag store (spec FFL-001 / FFL-002, unit T6): the rows `evaluateFlag` reads its
 * snapshot from, and the one write that flips a flag's rollout share.
 *
 * Every reader and writer takes the workspace it acts for (#6956). The rows are one workspace's:
 * the table's key is `(workspace_id, name)`, so two workspaces may each hold a flag of the same
 * name and neither read can see the other's. `'local'` is the single-device install's own bucket
 * and nothing here special-cases it: a caller that wants a flag to apply across workspaces wants
 * config, not a flag.
 *
 * The evaluation itself stays in `@learning-hub/core/flags/evaluate` - this file only hands it the
 * shape it already expects, and reports `reachable: false` rather than an empty snapshot when the
 * read fails, so a caller can fall back to its last good snapshot instead of reading every flag off.
 */
import { and, eq } from 'drizzle-orm'
import type { FlagDefinition, FlagStore } from '@learning-hub/core/flags/evaluate'
import { getDb } from '../client'
import { featureFlags } from '../schema'

interface FlagRow {
  name: string
  workspaceId: string
  gates: string
  ownerId: string
  createdAt: string
  surfaces: string
  rolloutPercent: number
}

const toDefinition = (row: FlagRow): FlagDefinition => ({
  name: row.name,
  gates: row.gates,
  ownerId: row.ownerId,
  createdAt: row.createdAt,
  surfaces: row.surfaces === '' ? [] : row.surfaces.split(','),
  rolloutPercent: row.rolloutPercent,
})

/**
 * Read one workspace's flags as a snapshot. A failed read is `reachable: false`, not an empty
 * snapshot, and another workspace's rows are not in it.
 */
export function readFlagStore(workspaceId: string): FlagStore {
  try {
    const rows = getDb()
      .select()
      .from(featureFlags)
      .where(eq(featureFlags.workspaceId, workspaceId))
      .all() as FlagRow[]
    const snapshot: Record<string, FlagDefinition> = {}
    for (const row of rows) snapshot[row.name] = toDefinition(row)
    return { reachable: true, snapshot }
  } catch {
    return { reachable: false, snapshot: {} }
  }
}

/**
 * Define or replace one flag in one workspace. Surfaces are stored comma-joined; the reader splits
 * them. The insert-or-update target is the composite key, so a second workspace's flag of the same
 * name is a different row and is left alone.
 */
export function writeFlag(flag: FlagDefinition, workspaceId: string): FlagDefinition {
  const row = {
    name: flag.name,
    workspaceId,
    gates: flag.gates,
    ownerId: flag.ownerId,
    createdAt: flag.createdAt,
    surfaces: flag.surfaces.join(','),
    rolloutPercent: flag.rolloutPercent,
  }
  getDb()
    .insert(featureFlags)
    .values(row)
    .onConflictDoUpdate({
      target: [featureFlags.workspaceId, featureFlags.name],
      set: { gates: row.gates, surfaces: row.surfaces, rolloutPercent: row.rolloutPercent },
    })
    .run()
  return flag
}

/** Read one flag back in one workspace, for a caller that has just written it. */
export function readFlag(name: string, workspaceId: string): FlagDefinition | null {
  const row = getDb()
    .select()
    .from(featureFlags)
    .where(and(eq(featureFlags.workspaceId, workspaceId), eq(featureFlags.name, name)))
    .get() as FlagRow | undefined
  return row ? toDefinition(row) : null
}

/** Flip one workspace's flag. Returns null when that workspace has no flag by that name. */
export function flipFlag(
  name: string,
  rolloutPercent: number,
  workspaceId: string,
): FlagDefinition | null {
  const existing = readFlag(name, workspaceId)
  if (!existing) return null
  return writeFlag({ ...existing, rolloutPercent }, workspaceId)
}
