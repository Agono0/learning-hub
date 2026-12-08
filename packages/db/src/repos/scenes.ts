/**
 * Learning HUB — Ambient scenes repository (bundle 5, AMB-001.2).
 *
 * Scenes are stored as whole documents (core `Scene` schema v1). Every write
 * goes through `validateScene`, so the 64 KB cap and timer coherence rules
 * apply no matter which surface saves (scene screen, import, share). Deletes
 * are soft: a tombstone (`deletedAt`) is what sync propagates.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { BUILTIN_SCENES } from '@learning-hub/core/ambient/builtin-scenes'
import {
  SCENE_LIMITS,
  SLOT_BOUNDARY_MINUTES,
  assignSortOrders,
  canAddScene,
  moveScene,
  type SceneSlot,
  type SlotBoundaries,
} from '@learning-hub/core/ambient/scene-catalog'
import { validateScene, type Scene } from '@learning-hub/core/ambient/scene'
import { scenePrefs, scenes, sceneSlots } from '../schema'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import { withTransaction } from '../transaction'

/** Ids the app ships; a save may never create, replace or revive one of them. */
const BUILTIN_SCENE_IDS: ReadonlySet<string> = new Set(BUILTIN_SCENES.map((scene) => scene.id))

export type SceneRow = typeof scenes.$inferSelect

/**
 * The workspace a scene write belongs to (#6955). A session pinned to a workspace writes there; an
 * install with none, and the in-process hub, write to `'local'`, the id the migration and the repo
 * layer already use for a single-device install.
 */
export const LOCAL_SCENE_WORKSPACE = 'local'

export function sceneWorkspaceId(workspaceId: string | null | undefined): string {
  return workspaceId ?? LOCAL_SCENE_WORKSPACE
}

/**
 * A scene read or write names the workspace it is for (#7052). Since 771 the key is
 * `(workspace_id, id)`, so a query that omits the workspace matches one row per workspace and
 * returns whichever the planner reaches first. A caller with no workspace is a bug at the call
 * site, not a licence to read across tenants, so this throws instead of falling back.
 */
function requireWorkspace(workspaceId: string | undefined, fn: string): string {
  if (typeof workspaceId !== 'string' || workspaceId.length === 0)
    throw new Error(
      `scenes.${fn}: a workspace is required - 771 made a built-in one row per workspace (#7052)`,
    )
  return workspaceId
}

/**
 * All installed (not deleted) scenes, oldest first so the picker is stable.
 *
 * Exactly one workspace's rows: since 771 (#7052) a built-in is one row per workspace, so there is
 * no "visible everywhere" half to add, and a workspace that never seeded its built-ins has none
 * until `ensureBuiltinScenes` writes them. The workspace is required; a read that names none would
 * mix every workspace's scenes into one catalog.
 */
export function listScenes(workspaceId: string, database?: LearningHubDB): SceneRow[] {
  const conn = database ?? getDb()
  const scope = requireWorkspace(workspaceId, 'listScenes')
  const live = and(isNull(scenes.deletedAt), eq(scenes.workspaceId, scope))
  return (
    conn
      .select()
      .from(scenes)
      .where(live)
      // Catalog order (AMB-1206): the explicit position first, then creation
      // time. Every row starts at 0, so an install that was never reordered
      // keeps exactly the old oldest-first list.
      .orderBy(asc(scenes.sortOrder), asc(scenes.createdAt))
      .all()
  )
}

/** One scene by id, or undefined when missing or deleted. */
export function getScene(
  id: string,
  workspaceId: string,
  database?: LearningHubDB,
): SceneRow | undefined {
  const conn = database ?? getDb()
  // The key is `(workspace_id, id)` since 771 (#7052): the same id is a different row in each
  // workspace a built-in was seeded into, so the workspace is part of the question. Without it the
  // read would return whichever workspace's row the planner reached first.
  const scope = requireWorkspace(workspaceId, 'getScene')
  return conn
    .select()
    .from(scenes)
    .where(and(eq(scenes.workspaceId, scope), eq(scenes.id, id), isNull(scenes.deletedAt)))
    .get()
}

/**
 * Inserts the built-in scenes that are missing (AMB-020.5). Idempotent and
 * cheap: called from the list route so a fresh database always offers the
 * two shipped scenes. A built-in the user deleted stays deleted - the row's
 * tombstone is enough, and re-inserting would undo their choice.
 */
export function ensureBuiltinScenes(workspaceId: string, database?: LearningHubDB): void {
  const conn = database ?? getDb()
  const scope = requireWorkspace(workspaceId, 'ensureBuiltinScenes')
  const nowIso = new Date().toISOString()
  for (const scene of BUILTIN_SCENES) {
    // One row per workspace (#7052): the question is whether THIS workspace holds the built-in, not
    // whether any workspace does. Asking the second question is how one workspace's seed used to
    // hand every other workspace a row it did not own.
    const existing = conn
      .select()
      .from(scenes)
      .where(and(eq(scenes.workspaceId, scope), eq(scenes.id, scene.id)))
      .get()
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
        workspaceId: scope,
      })
      .run()
  }
}

/**
 * Validates and upserts a scene document. Returns the validation errors
 * instead of throwing when the document is invalid, so import and share
 * flows can show the list to the user (AMB-010 acceptance). A built-in scene
 * is refused: it can be neither replaced nor revived.
 */
export function saveScene(
  input: unknown,
  opts: { builtIn?: boolean; workspaceId: string },
  database?: LearningHubDB,
): { ok: true; scene: Scene } | { ok: false; errors: string[] } {
  const validation = validateScene(input)
  if (!validation.ok || !validation.scene) {
    return { ok: false, errors: validation.errors }
  }
  const scene = validation.scene
  const conn = database ?? getDb()
  // A built-in is the app's own document, not a save target. The id check runs
  // before the write because `ensureBuiltinScenes` skips an id that already has
  // a row: a save that landed first would leave a look-alike row the shipped
  // scene can never replace. The row check covers the second way in - the upsert
  // below clears `deletedAt`, so a refused delete of a built-in could be undone
  // by a save naming the same id.
  const existing = conn
    .select()
    .from(scenes)
    .where(and(eq(scenes.workspaceId, opts.workspaceId), eq(scenes.id, scene.id)))
    .get()
  if (BUILTIN_SCENE_IDS.has(scene.id) || existing?.builtIn) {
    return { ok: false, errors: [`${scene.id} is a built-in scene and cannot be saved over`] }
  }
  const nowIso = new Date().toISOString()
  // The workspace's live rows, built-ins included: they take a slot like any other (AMB-4900 rule 4),
  // and a tombstone is not one (rule 3 - removing a scene frees its slot immediately).
  const installed = conn
    .select({ sortOrder: scenes.sortOrder })
    .from(scenes)
    .where(and(eq(scenes.workspaceId, opts.workspaceId), isNull(scenes.deletedAt)))
    .all()
  // AMB-4900 rule 2 and AMB-1206 rule 4: the 61st scene is refused, with the cap and the count in the
  // refusal. Only an install is counted - a save over a scene that is already installed is an edit,
  // and a save that revives a tombstoned row is an install, because that row has no slot right now.
  if (!existing || existing.deletedAt) {
    const fit = canAddScene(installed.length)
    if (!fit.ok) {
      return {
        ok: false,
        errors: [`scene-limit: ${installed.length} of ${SCENE_LIMITS.maxScenes} installed`],
      }
    }
  }
  // AMB-6600 rule 5: a newly installed scene goes to the end of the list. The column defaults to 0,
  // which sorts ahead of every scene that has ever been reordered, so an install used to land at the
  // top of the picker. An update keeps the position it has: the conflict branch below does not set
  // this column.
  const nextSortOrder =
    installed.reduce((highest, row) => Math.max(highest, row.sortOrder), 0) + SCENE_LIMITS.sortStep
  // The conflict target is `(workspace_id, id)` since 771 (#7052), so a save can only reach a row
  // in the caller's own workspace: another workspace's scene of the same id is a different row and
  // is left alone. The guard stays as the second half of that promise (#6955), naming the composite
  // key so it sees only the row this write could actually conflict with.
  assertScopeHeld(conn, {
    table: scenes,
    tableName: 'scenes',
    key: and(eq(scenes.workspaceId, opts.workspaceId), eq(scenes.id, scene.id))!,
    column: scenes.workspaceId,
    expected: opts.workspaceId,
  })
  conn
    .insert(scenes)
    .values({
      id: scene.id,
      name: scene.name,
      document: scene,
      builtIn: opts.builtIn ?? false,
      sortOrder: nextSortOrder,
      createdAt: nowIso,
      updatedAt: nowIso,
      workspaceId: opts.workspaceId,
    })
    .onConflictDoUpdate({
      target: [scenes.workspaceId, scenes.id],
      setWhere: scopeHeld(scenes.workspaceId, opts.workspaceId),
      // An update clears a previous tombstone: re-saving a deleted scene
      // restores it, matching how the editor's save button behaves.
      set: {
        name: scene.name,
        document: scene,
        updatedAt: nowIso,
        deletedAt: null,
        // A save in a workspace takes the row into it: the scene is that workspace's now, which is
        // the one thing a NOT NULL owner column is for.
        workspaceId: opts.workspaceId,
      },
    })
    .run()
  return { ok: true, scene }
}

/**
 * Soft-deletes a scene. Built-in scenes cannot be deleted (the UI hides them
 * instead); deleting one is a no-op that reports false.
 */
export function deleteScene(id: string, workspaceId: string, database?: LearningHubDB): boolean {
  const conn = database ?? getDb()
  // The row is this workspace's (#7052): another workspace's scene of the same id is a different
  // row and is not this caller's to delete, and a missing one answers the same false.
  const existing = getScene(id, workspaceId, conn)
  if (!existing || existing.builtIn) return false
  conn
    .update(scenes)
    .set({ deletedAt: new Date().toISOString() })
    .where(and(eq(scenes.workspaceId, workspaceId), eq(scenes.id, id)))
    .run()
  return true
}

// ─── Catalog order and time of day (AMB-1203, AMB-1206) ─────────────────────

/**
 * Writes an explicit catalog order. `ids` is the full list in the order the
 * user dropped it into; positions are spaced by `SCENE_LIMITS.sortStep` so a
 * later insert can land between two scenes without renumbering everything.
 * Unknown ids are ignored, and the whole rewrite is one transaction.
 */
export function setSceneOrder(ids: string[], workspaceId: string, database?: LearningHubDB): void {
  const conn = database ?? getDb()
  const scope = requireWorkspace(workspaceId, 'setSceneOrder')
  const order = assignSortOrders(ids)
  withTransaction((tx) => {
    for (const [id, sortOrder] of Object.entries(order)) {
      // A built-in id exists once per workspace (#7052), so the write names the workspace whose
      // order it is rewriting rather than moving every row that carries the id.
      tx.update(scenes)
        .set({ sortOrder, updatedAt: new Date().toISOString() })
        .where(and(eq(scenes.workspaceId, scope), eq(scenes.id, id)))
        .run()
    }
  }, conn)
}

/**
 * Moves one scene to a new position and returns the resulting id order. The
 * move is computed by the pure `moveScene` helper so the picker, the API and
 * the tests agree on clamping and on unknown ids.
 */
export function moveSceneTo(
  id: string,
  toIndex: number,
  workspaceId: string,
  database?: LearningHubDB,
): string[] {
  const conn = database ?? getDb()
  const current = listScenes(workspaceId, conn).map((row) => row.id)
  const next = moveScene(current, id, toIndex)
  setSceneOrder(next, workspaceId, conn)
  return next
}

/** Records that the user opened a scene, for the picker's recent row. */
export function touchScene(
  id: string,
  at: string,
  workspaceId: string,
  database?: LearningHubDB,
): void {
  const conn = database ?? getDb()
  const scope = requireWorkspace(workspaceId, 'touchScene')
  conn
    .update(scenes)
    .set({ lastUsedAt: at })
    .where(and(eq(scenes.workspaceId, scope), eq(scenes.id, id)))
    .run()
}

/** The scene bound to each part of the day, `null` when the slot is empty. */
export function listSceneSlots(
  workspaceId: string,
  database?: LearningHubDB,
): Record<SceneSlot, string | null> {
  const conn = database ?? getDb()
  const out: Record<SceneSlot, string | null> = {
    morning: null,
    day: null,
    evening: null,
    night: null,
  }
  // One workspace's slots since 771 (#7052): the key is `(workspace_id, slot)`, so the workspace is
  // part of the question and a read without one would mix every workspace's bindings together.
  const scope = requireWorkspace(workspaceId, 'listSceneSlots')
  const slotRows = conn.select().from(sceneSlots).where(eq(sceneSlots.workspaceId, scope)).all()
  for (const row of slotRows) {
    if (
      row.slot === 'morning' ||
      row.slot === 'day' ||
      row.slot === 'evening' ||
      row.slot === 'night'
    ) {
      out[row.slot] = row.sceneId ?? null
    }
  }
  return out
}

/**
 * Binds one scene to a part of the day, or clears the slot with `null`. The
 * scene is not required to exist: a slot may point at a scene the user is
 * about to restore, and the resolver falls back while it does not.
 */
/**
 * Where each part of the day starts, in minutes from local midnight
 * (AMB-1203 rule 1). A slot with no stored row keeps the core default, so a
 * database written before migration 325 reads exactly as it behaved before.
 */
export function listSceneSlotBoundaries(
  workspaceId: string,
  database?: LearningHubDB,
): SlotBoundaries {
  const conn = database ?? getDb()
  const scope = requireWorkspace(workspaceId, 'listSceneSlotBoundaries')
  const out: SlotBoundaries = { ...SLOT_BOUNDARY_MINUTES }
  const boundaryRows = conn.select().from(sceneSlots).where(eq(sceneSlots.workspaceId, scope)).all()
  for (const row of boundaryRows) {
    if (
      row.slot === 'morning' ||
      row.slot === 'day' ||
      row.slot === 'evening' ||
      row.slot === 'night'
    ) {
      if (Number.isInteger(row.startMinute)) out[row.slot] = row.startMinute
    }
  }
  return out
}

/**
 * Moves one boundary. The caller validates the whole set first
 * (`slotBoundariesValid`), because one value is only meaningful against the
 * other three: the day must keep running morning, day, evening, night.
 */
export function setSceneSlotBoundary(
  slot: SceneSlot,
  startMinute: number,
  workspaceId: string,
  database?: LearningHubDB,
): void {
  const conn = database ?? getDb()
  const nowIso = new Date().toISOString()
  assertScopeHeld(conn, {
    table: sceneSlots,
    tableName: 'scene_slots',
    key: and(eq(sceneSlots.workspaceId, workspaceId), eq(sceneSlots.slot, slot))!,
    column: sceneSlots.workspaceId,
    expected: workspaceId,
  })
  conn
    .insert(sceneSlots)
    .values({ slot, sceneId: null, startMinute, updatedAt: nowIso, workspaceId })
    .onConflictDoUpdate({
      target: [sceneSlots.workspaceId, sceneSlots.slot],
      set: { startMinute, updatedAt: nowIso, workspaceId },
      setWhere: scopeHeld(sceneSlots.workspaceId, workspaceId),
    })
    .run()
}

export function setSceneSlot(
  slot: SceneSlot,
  sceneId: string | null,
  workspaceId: string,
  database?: LearningHubDB,
): void {
  const conn = database ?? getDb()
  const nowIso = new Date().toISOString()
  assertScopeHeld(conn, {
    table: sceneSlots,
    tableName: 'scene_slots',
    key: and(eq(sceneSlots.workspaceId, workspaceId), eq(sceneSlots.slot, slot))!,
    column: sceneSlots.workspaceId,
    expected: workspaceId,
  })
  conn
    .insert(sceneSlots)
    .values({ slot, sceneId, updatedAt: nowIso, workspaceId })
    .onConflictDoUpdate({
      target: [sceneSlots.workspaceId, sceneSlots.slot],
      set: { sceneId, updatedAt: nowIso, workspaceId },
      setWhere: scopeHeld(sceneSlots.workspaceId, workspaceId),
    })
    .run()
}

/**
 * Scene ids the user hid from the list (spec 08 AMB-14100). Ordered by the time
 * of the write so a caller that only needs the set does not pay for a sort the
 * list already knows how to do.
 */
export function listHiddenSceneIds(workspaceId: string, database?: LearningHubDB): string[] {
  const conn = database ?? getDb()
  // Hidden is one workspace's opinion since 771 (#7052): a built-in hidden in one workspace is
  // still on offer in another, so the read names the workspace it is listing for.
  const scope = requireWorkspace(workspaceId, 'listHiddenSceneIds')
  const hidden = and(eq(scenePrefs.hidden, true), eq(scenePrefs.workspaceId, scope))
  return conn
    .select({ id: scenePrefs.sceneId })
    .from(scenePrefs)
    .where(hidden)
    .orderBy(asc(scenePrefs.updatedAt))
    .all()
    .map((row) => row.id)
}

/**
 * Hides or shows one scene (AMB-14100, AMB-14102). One upsert per scene, so the
 * last write wins across devices without a conflict to resolve (AMB-14103 rule
 * 3) and a repeat of the same write changes nothing the user can see (rule 7).
 * The scene row itself is untouched: hiding never removes, renames or reorders.
 */
export function setSceneHidden(
  sceneId: string,
  hidden: boolean,
  workspaceId: string,
  database?: LearningHubDB,
): boolean {
  const conn = database ?? getDb()
  const existing = getScene(sceneId, workspaceId, conn)
  if (!existing) return false
  const nowIso = new Date().toISOString()
  assertScopeHeld(conn, {
    table: scenePrefs,
    tableName: 'scene_prefs',
    key: and(eq(scenePrefs.workspaceId, workspaceId), eq(scenePrefs.sceneId, sceneId))!,
    column: scenePrefs.workspaceId,
    expected: workspaceId,
  })
  conn
    .insert(scenePrefs)
    .values({ sceneId, hidden, updatedAt: nowIso, workspaceId })
    .onConflictDoUpdate({
      target: [scenePrefs.workspaceId, scenePrefs.sceneId],
      set: { hidden, updatedAt: nowIso, workspaceId },
      setWhere: scopeHeld(scenePrefs.workspaceId, workspaceId),
    })
    .run()
  return true
}
