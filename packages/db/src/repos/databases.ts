import { and, eq, inArray, isNull } from 'drizzle-orm'
import { newBlockId } from '@learning-hub/core/blocks/index'
import {
  createDatabase,
  validateDatabase,
  databaseId,
  databaseName,
  dbAssert,
  DatabaseError,
  addProperty,
  renameProperty,
  reorderProperties,
  configureProperty,
  assertUniqueConfig,
  trashProperty,
  restoreProperty,
  type DatabaseState,
  type PropertyType,
  type PropertyConfig,
} from '@learning-hub/core/databases/index'
import { patchPage } from '@learning-hub/core/pages/index'
import {
  checkRowEdit,
  checkStructureChange,
  lockMessage,
  type DatabaseLock,
  type DatabaseLockLevel,
  type RowEdit,
} from '@learning-hub/core/databases/structure-lock'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import {
  databases,
  databaseProperties,
  databaseRows,
  databaseValues,
  databaseViews,
  workspacePages,
} from '../schema'
import { withTransaction } from '../transaction'
import { assertStoredWorkspace } from './workspaces'
import { createStoredPage, getStoredPage, listStoredPages, updateStoredPage } from './pages'

export function listStoredDatabases(workspaceId: string, db: LearningHubDB = getDb()) {
  assertStoredWorkspace(workspaceId, db)
  return db
    .select({ id: databases.id, pageId: databases.pageId, title: workspacePages.title })
    .from(databases)
    .innerJoin(workspacePages, eq(databases.pageId, workspacePages.id))
    .where(
      and(
        eq(databases.workspaceId, workspaceId),
        eq(workspacePages.workspaceId, workspaceId),
        isNull(workspacePages.deletedAt),
      ),
    )
    .all()
}

/** Page metadata is authoritative: row titles, timestamps and trash are never duplicated. */
export function getStoredDatabase(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): DatabaseState {
  databaseId(id)
  assertStoredWorkspace(workspaceId, db)
  const stored = db
    .select()
    .from(databases)
    .where(and(eq(databases.id, id), eq(databases.workspaceId, workspaceId)))
    .get()
  dbAssert(stored, 'database_not_found', 'Database is unavailable')
  const root = getStoredPage(stored.pageId, workspaceId, db).page
  dbAssert(root.deletedAt === null, 'database_not_found', 'Database is unavailable')
  const properties = db
    .select()
    .from(databaseProperties)
    .where(eq(databaseProperties.databaseId, id))
    .all()
  const rows = db.select().from(databaseRows).where(eq(databaseRows.databaseId, id)).all()
  const pages = new Map(listStoredPages(workspaceId, true, db).map((p) => [p.id, p]))
  const values = rows.length
    ? db
        .select()
        .from(databaseValues)
        .where(
          inArray(
            databaseValues.rowId,
            rows.map((r) => r.id),
          ),
        )
        .all()
    : []
  const byRow = new Map<
    string,
    Record<string, import('@learning-hub/core/databases/index').CellValue>
  >()
  for (const v of values) {
    const cells = byRow.get(v.rowId) ?? Object.create(null)
    cells[v.propertyId] = v.value
    byRow.set(v.rowId, cells)
  }
  const state: DatabaseState = {
    ...stored,
    title: root.title,
    properties,
    rows: rows.map((r) => {
      const p = pages.get(r.pageId)
      dbAssert(p, 'row_page_missing', 'Row page is unavailable')
      return {
        id: r.id,
        pageId: r.pageId,
        position: r.position,
        title: p.title,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        deletedAt: p.deletedAt,
        viaForm: (p.properties as Record<string, unknown> | null)?.viaForm as string | undefined,
        values: byRow.get(r.id) ?? {},
      }
    }),
    views: db.select().from(databaseViews).where(eq(databaseViews.databaseId, id)).all(),
  }
  validateDatabase(state)
  return state
}

/** Calendar and other layouts share page-tree locks; no layout grants write permission. */
/**
 * The lock level an owner chose for this database, read inside the workspace the caller named.
 *
 * The workspace is part of the read rather than a check beside it (#8181). Reading by id alone let a
 * route pass the seat check on the workspace in its query string and then name another workspace's
 * database id: the row was never asked which workspace it belonged to, so a lock level came back
 * across the boundary. `setDatabaseLock` below never had that shape - it proves the row with
 * `getStoredDatabase` first - and this now matches it. A database that is not in the named workspace
 * answers `database_not_found` instead of the `open` default, because `open` is a level an owner
 * chose, not a stand-in for an unknown row.
 */
export function databaseLockLevel(
  databaseId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): DatabaseLockLevel {
  const row = db
    .select({ level: databases.lockLevel })
    .from(databases)
    .where(and(eq(databases.id, databaseId), eq(databases.workspaceId, workspaceId)))
    .get()
  dbAssert(row, 'database_not_found', 'Database is unavailable')
  return row.level ?? 'open'
}

/** Sets the level, after checking the database belongs to the workspace the caller named. */
export function setDatabaseLock(
  input: { databaseId: string; workspaceId: string; level: DatabaseLockLevel },
  db: LearningHubDB = getDb(),
): DatabaseLock {
  getStoredDatabase(input.databaseId, input.workspaceId, db)
  db.update(databases)
    .set({ lockLevel: input.level })
    .where(eq(databases.id, input.databaseId))
    .run()
  return { level: input.level }
}

function refuseLock(code: 'structure_locked' | 'database_locked'): never {
  throw new DatabaseError('locked', lockMessage(code, 'en'))
}

/**
 * Refuses a shape change the lock refuses (DBS-090 rule 1). Every property and view action is a
 * structure change, so one check stands for all of them; the rule reads only the level.
 */
export function assertStructureOpen(
  databaseId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): void {
  const decision = checkStructureChange(
    { level: databaseLockLevel(databaseId, workspaceId, db) },
    'add_property',
  )
  if (!decision.allowed) refuseLock(decision.code)
}

/** Refuses a row edit the lock refuses: a full lock refuses these too (DBS-090 rule 3). */
export function assertRowEditAllowed(
  databaseId: string,
  workspaceId: string,
  edit: RowEdit,
  db: LearningHubDB = getDb(),
): void {
  const decision = checkRowEdit({ level: databaseLockLevel(databaseId, workspaceId, db) }, edit)
  if (!decision.allowed) refuseLock(decision.code)
}

export function assertDatabaseEditable(state: DatabaseState, db: LearningHubDB) {
  patchPage(
    new Map(listStoredPages(state.workspaceId, true, db).map((p) => [p.id, p])),
    state.pageId,
    state.workspaceId,
    {},
  )
}

/** Writes only changed properties/views, never row values on property rename or reorder. */
export function mutateStoredDatabase(
  id: string,
  workspaceId: string,
  change: (state: DatabaseState, db: LearningHubDB) => DatabaseState,
  db: LearningHubDB = getDb(),
): DatabaseState {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const before = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(before, handle)
    const after = change(before, handle)
    validateDatabase(after)
    dbAssert(
      after.id === before.id &&
        after.pageId === before.pageId &&
        after.workspaceId === before.workspaceId,
      'immutable_identity',
      'Database identity cannot change',
    )
    for (const p of after.properties) {
      if (JSON.stringify(before.properties.find((x) => x.id === p.id)) === JSON.stringify(p))
        continue
      // The property id is the conflict target, so a property that already belongs to another
      // database would have its name, type and config rewritten here. The caller's database lookup
      // pins the database being edited, never the property id inside it.
      assertScopeHeld(handle, {
        table: databaseProperties,
        tableName: 'database_properties',
        key: eq(databaseProperties.id, p.id),
        column: databaseProperties.databaseId,
        expected: id,
      })
      handle
        .insert(databaseProperties)
        .values({ ...p, databaseId: id })
        .onConflictDoUpdate({
          target: databaseProperties.id,
          set: p,
          setWhere: scopeHeld(databaseProperties.databaseId, id),
        })
        .run()
    }
    for (const v of after.views) {
      if (JSON.stringify(before.views.find((x) => x.id === v.id)) === JSON.stringify(v)) continue
      assertScopeHeld(handle, {
        table: databaseViews,
        tableName: 'database_views',
        key: eq(databaseViews.id, v.id),
        column: databaseViews.databaseId,
        expected: id,
      })
      handle
        .insert(databaseViews)
        .values({ ...v, databaseId: id })
        .onConflictDoUpdate({
          target: databaseViews.id,
          set: v,
          setWhere: scopeHeld(databaseViews.databaseId, id),
        })
        .run()
    }
    for (const v of before.views)
      if (!after.views.some((x) => x.id === v.id))
        handle
          .delete(databaseViews)
          .where(and(eq(databaseViews.id, v.id), eq(databaseViews.databaseId, id)))
          .run()
    if (after.defaultViewId !== before.defaultViewId)
      handle
        .update(databases)
        .set({ defaultViewId: after.defaultViewId })
        .where(eq(databases.id, id))
        .run()
    if (after.title !== before.title)
      updateStoredPage(before.pageId, workspaceId, { title: after.title }, handle)
    return getStoredDatabase(id, workspaceId, handle)
  }, db)
}

export function createStoredDatabase(
  input: { workspaceId: string; title: string },
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    databaseName(input.title)
    const page = createStoredPage(
      { workspaceId: input.workspaceId, title: input.title, kind: 'database' },
      handle,
    )
    const state = createDatabase({
      id: newBlockId(),
      workspaceId: input.workspaceId,
      pageId: page.id,
      title: input.title,
      titlePropertyId: newBlockId(),
      viewId: newBlockId(),
    })
    handle
      .insert(databases)
      .values({
        id: state.id,
        workspaceId: state.workspaceId,
        pageId: state.pageId,
        defaultViewId: state.defaultViewId,
      })
      .run()
    for (const p of state.properties)
      handle
        .insert(databaseProperties)
        .values({ ...p, databaseId: state.id })
        .run()
    for (const v of state.views)
      handle
        .insert(databaseViews)
        .values({ ...v, databaseId: state.id })
        .run()
    return getStoredDatabase(state.id, state.workspaceId, handle)
  }, db)
}

export type StoredPropertyAction =
  | { action: 'add'; name: string; type: PropertyType; config?: PropertyConfig }
  | { action: 'rename'; id: string; name: string }
  | { action: 'configure'; id: string; config: PropertyConfig }
  | { action: 'reorder'; ids: string[] }
  | { action: 'trash' | 'restore'; id: string }
export function changeStoredProperty(
  id: string,
  workspaceId: string,
  input: StoredPropertyAction,
  db: LearningHubDB = getDb(),
) {
  // A locked structure refuses the change before anything is read into a new state.
  assertStructureOpen(id, workspaceId, db)
  return mutateStoredDatabase(
    id,
    workspaceId,
    (state) => {
      switch (input.action) {
        case 'add':
          return addProperty(state, { ...input, id: newBlockId() })
        case 'rename':
          return renameProperty(state, input.id, input.name)
        case 'configure': {
          const next = configureProperty(state, input.id, input.config)
          // Turning the unique flag on over values that already collide is refused, naming the
          // colliding rows (DBS-465 rule 4). Resolving them is the author's decision.
          const property = next.properties.find((p) => p.id === input.id)
          if (property) assertUniqueConfig(property, next.rows)
          return next
        }
        case 'reorder':
          return reorderProperties(state, input.ids)
        case 'trash':
          return trashProperty(state, input.id, Date.now())
        case 'restore':
          return restoreProperty(state, input.id)
      }
    },
    db,
  )
}
