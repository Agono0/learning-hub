/**
 * Per-person home preferences (spec 04.44 PGS-550, PGS-551): the layout a person arranged, their
 * landing choice and the workspace notes they dismissed. Values are validated by core
 * `pages/home-layout.ts` on read, so a stored row of the wrong shape reads as the default.
 */
import { and, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { homePrefs } from '../schema'

type Opts = { db?: LearningHubDB }

export interface HomePrefsRecord {
  layout: unknown
  landing: unknown
  dismissedNoteIds: string[]
  updatedAt: number
}

/** The person's stored preferences, or null when they never saved any. */
export function getHomePrefs(
  workspaceId: string,
  actorId: string,
  opts: Opts = {},
): HomePrefsRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(homePrefs)
    .where(and(eq(homePrefs.workspaceId, workspaceId), eq(homePrefs.actorId, actorId)))
    .get()
  if (!row) return null
  return {
    layout: row.layout,
    landing: row.landing,
    dismissedNoteIds: Array.isArray(row.dismissedNoteIds)
      ? row.dismissedNoteIds.filter((id): id is string => typeof id === 'string')
      : [],
    updatedAt: row.updatedAt,
  }
}

/** Write the parts the caller changed; the rest keep their stored values. */
export function setHomePrefs(
  workspaceId: string,
  actorId: string,
  patch: { layout?: unknown; landing?: unknown; dismissedNoteIds?: readonly string[] },
  opts: Opts & { now?: number } = {},
): void {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const current = getHomePrefs(workspaceId, actorId, { db })
  const next = {
    layout: patch.layout !== undefined ? patch.layout : (current?.layout ?? []),
    landing: patch.landing !== undefined ? patch.landing : (current?.landing ?? {}),
    dismissedNoteIds:
      patch.dismissedNoteIds !== undefined
        ? [...patch.dismissedNoteIds]
        : (current?.dismissedNoteIds ?? []),
  }
  db.insert(homePrefs)
    .values({ workspaceId, actorId, ...next, updatedAt: now })
    .onConflictDoUpdate({
      target: [homePrefs.workspaceId, homePrefs.actorId],
      set: { ...next, updatedAt: now },
    })
    .run()
}
