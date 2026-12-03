/**
 * The feature-flag store (spec FFL-001 / FFL-002, unit T6): the rows `evaluateFlag` reads its
 * snapshot from, and the one write that flips a flag's rollout share.
 *
 * The evaluation itself stays in `@learning-hub/core/flags/evaluate` - this file only hands it the
 * shape it already expects, and reports `reachable: false` rather than an empty snapshot when the
 * read fails, so a caller can fall back to its last good snapshot instead of reading every flag off.
 */
import { eq } from 'drizzle-orm'
import type { FlagDefinition, FlagStore } from '@learning-hub/core/flags/evaluate'
import { getDb } from '../index'
import { featureFlags } from '../schema'

interface FlagRow {
  name: string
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

/** Read every flag as a snapshot. A failed read is `reachable: false`, not an empty snapshot. */
export function readFlagStore(): FlagStore {
  try {
    const rows = getDb().select().from(featureFlags).all() as FlagRow[]
    const snapshot: Record<string, FlagDefinition> = {}
    for (const row of rows) snapshot[row.name] = toDefinition(row)
    return { reachable: true, snapshot }
  } catch {
    return { reachable: false, snapshot: {} }
  }
}

/** Define or replace one flag. Surfaces are stored comma-joined; the reader splits them. */
export function writeFlag(flag: FlagDefinition): FlagDefinition {
  const row = {
    name: flag.name,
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
      target: featureFlags.name,
      set: { gates: row.gates, surfaces: row.surfaces, rolloutPercent: row.rolloutPercent },
    })
    .run()
  return flag
}

/** Read one flag back, for a caller that has just written it. */
export function readFlag(name: string): FlagDefinition | null {
  const row = getDb().select().from(featureFlags).where(eq(featureFlags.name, name)).get() as
    | FlagRow
    | undefined
  return row ? toDefinition(row) : null
}

/** Flip one flag's rollout share. Returns null when no such flag exists. */
export function flipFlag(name: string, rolloutPercent: number): FlagDefinition | null {
  const existing = readFlag(name)
  if (!existing) return null
  return writeFlag({ ...existing, rolloutPercent })
}
