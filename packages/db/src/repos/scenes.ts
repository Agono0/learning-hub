/**
 * Learning HUB — Ambient scenes repository (bundle 5, AMB-001.2).
 *
 * Scenes are stored as whole documents (core `Scene` schema v1). Every write
 * goes through `validateScene`, so the 64 KB cap and timer coherence rules
 * apply no matter which surface saves (scene screen, import, share). Deletes
 * are soft: a tombstone (`deletedAt`) is what sync propagates.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { BUILTIN_SCENES, validateScene, type Scene } from '@learning-hub/core'
import { scenes } from '../schema'
import { getDb, type LearningHubDB } from '../index'

export type SceneRow = typeof scenes.$inferSelect

/** All installed (not deleted) scenes, oldest first so the picker is stable. */
export function listScenes(database?: LearningHubDB): SceneRow[] {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(scenes)
    .where(isNull(scenes.deletedAt))
    .orderBy(asc(scenes.createdAt))
    .all()
}

/** One scene by id, or undefined when missing or deleted. */
export function getScene(id: string, database?: LearningHubDB): SceneRow | undefined {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(scenes)
    .where(and(eq(scenes.id, id), isNull(scenes.deletedAt)))
    .get()
}

/**
 * Inserts the built-in scenes that are missing (AMB-020.5). Idempotent and
 * cheap: called from the list route so a fresh database always offers the
 * two shipped scenes. A built-in the user deleted stays deleted - the row's
 * tombstone is enough, and re-inserting would undo their choice.
 */
export function ensureBuiltinScenes(database?: LearningHubDB): void {
  const conn = database ?? getDb()
  const nowIso = new Date().toISOString()
  for (const scene of BUILTIN_SCENES) {
    const existing = conn.select().from(scenes).where(eq(scenes.id, scene.id)).get()
    if (existing) continue
    conn
      .insert(scenes)
      .values({
        id: scene.id,
        name: scene.name,
        document: scene,
        builtIn: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
      .run()
  }
}

/**
 * Validates and upserts a scene document. Returns the validation errors
 * instead of throwing when the document is invalid, so import and share
 * flows can show the list to the user (AMB-010 acceptance).
 */
export function saveScene(
  input: unknown,
  opts: { builtIn?: boolean } = {},
  database?: LearningHubDB,
): { ok: true; scene: Scene } | { ok: false; errors: string[] } {
  const validation = validateScene(input)
  if (!validation.ok || !validation.scene) {
    return { ok: false, errors: validation.errors }
  }
  const scene = validation.scene
  const conn = database ?? getDb()
  const nowIso = new Date().toISOString()
  conn
    .insert(scenes)
    .values({
      id: scene.id,
      name: scene.name,
      document: scene,
      builtIn: opts.builtIn ?? false,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .onConflictDoUpdate({
      target: scenes.id,
      // An update clears a previous tombstone: re-saving a deleted scene
      // restores it, matching how the editor's save button behaves.
      set: {
        name: scene.name,
        document: scene,
        updatedAt: nowIso,
        deletedAt: null,
      },
    })
    .run()
  return { ok: true, scene }
}

/**
 * Soft-deletes a scene. Built-in scenes cannot be deleted (the UI hides them
 * instead); deleting one is a no-op that reports false.
 */
export function deleteScene(id: string, database?: LearningHubDB): boolean {
  const conn = database ?? getDb()
  const existing = conn.select().from(scenes).where(eq(scenes.id, id)).get()
  if (!existing || existing.builtIn || existing.deletedAt) return false
  conn.update(scenes).set({ deletedAt: new Date().toISOString() }).where(eq(scenes.id, id)).run()
  return true
}
