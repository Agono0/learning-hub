/**
 * Database templates and row templates (DBS-075 to DBS-084): the storage half.
 *
 * The core module owns what a template may contain; this repo stores it. The rules carried here:
 * a template belongs to a workspace and is only read back inside it, a payload is validated before
 * it is stored and migrated when it is read, editing a template writes only the template row, and a
 * database has one default row template at a time.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  createStoredDatabaseTemplate,
  createStoredRowTemplate,
  deleteStoredDatabaseTemplate,
  deleteStoredRowTemplate,
  getStoredDatabaseTemplate,
  getStoredRowTemplate,
  initDb,
  listStoredDatabaseTemplates,
  listStoredRowTemplates,
  setDb,
  updateStoredDatabaseTemplate,
  updateStoredRowTemplate,
  type LearningHubDB,
} from '../src/index'
import {
  databaseTemplates,
  databases,
  pageWorkspaces,
  rowTemplates,
  workspacePages,
} from '../src/schema'
import type { DatabaseTemplatePayload } from '@learning-hub/core/databases/index'

let db: LearningHubDB
const stamp = () => Math.random().toString(36).slice(2, 10)

const payload = (over: Partial<DatabaseTemplatePayload> = {}): DatabaseTemplatePayload => ({
  version: 2,
  properties: [],
  views: [],
  automations: [],
  forms: [],
  ...over,
})

function workspace(): string {
  const id = `ws-${stamp()}`
  db.insert(pageWorkspaces).values({ id, name: 'Notes', region: 'us', createdAt: 1 }).run()
  return id
}

function page(workspaceId: string): string {
  const id = `pg-${stamp()}`
  db.insert(workspacePages)
    .values({
      id,
      workspaceId,
      kind: 'doc',
      title: 'A page',
      properties: {},
      position: 'a0',
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
  return id
}

function database(workspaceId: string): string {
  const id = `db-${stamp()}`
  db.insert(databases)
    .values({ id, workspaceId, pageId: page(workspaceId), defaultViewId: 'view-1' })
    .run()
  return id
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-dbtpl-')), 'a.db') })
  setDb(db)
})

describe('database templates', () => {
  it('stores a template with its trimmed name and reads it back whole', () => {
    const ws = workspace()
    const made = createStoredDatabaseTemplate(
      { workspaceId: ws, name: '  Sprint board  ', payload: payload(), createdBy: 'owner-1' },
      db,
    )
    expect(made.name).toBe('Sprint board')
    const read = getStoredDatabaseTemplate(made.id, ws, db)
    expect(read).toMatchObject({
      id: made.id,
      workspaceId: ws,
      name: 'Sprint board',
      createdBy: 'owner-1',
      payload: { version: 2 },
    })
  })

  it('keeps a description and an icon only when they were given', () => {
    const ws = workspace()
    const bare = createStoredDatabaseTemplate(
      { workspaceId: ws, name: 'Bare', payload: payload(), createdBy: 'owner-1' },
      db,
    )
    expect(getStoredDatabaseTemplate(bare.id, ws, db)).not.toHaveProperty('description')
    expect(getStoredDatabaseTemplate(bare.id, ws, db)).not.toHaveProperty('icon')
    const full = createStoredDatabaseTemplate(
      {
        workspaceId: ws,
        name: 'Full',
        description: 'a board',
        icon: 'table',
        payload: payload(),
        createdBy: 'owner-1',
      },
      db,
    )
    expect(getStoredDatabaseTemplate(full.id, ws, db)).toMatchObject({
      description: 'a board',
      icon: 'table',
    })
  })

  it('refuses a template with no name and stores nothing', () => {
    const ws = workspace()
    expect(() =>
      createStoredDatabaseTemplate(
        { workspaceId: ws, name: '   ', payload: payload(), createdBy: 'owner-1' },
        db,
      ),
    ).toThrow(/needs a name/)
    expect(listStoredDatabaseTemplates(ws, db)).toEqual([])
  })

  it('refuses a payload with no schema version, or one that carries instance state', () => {
    const ws = workspace()
    expect(() =>
      createStoredDatabaseTemplate(
        {
          workspaceId: ws,
          name: 'No version',
          payload: payload({ version: 0 }),
          createdBy: 'owner-1',
        },
        db,
      ),
    ).toThrow()
    expect(() =>
      createStoredDatabaseTemplate(
        {
          workspaceId: ws,
          name: 'With history',
          payload: { ...payload(), history: [] } as unknown as DatabaseTemplatePayload,
          createdBy: 'owner-1',
        },
        db,
      ),
    ).toThrow()
    expect(listStoredDatabaseTemplates(ws, db)).toEqual([])
  })

  it('lists a workspace’s templates newest first and no other workspace’s', () => {
    const ws = workspace()
    const other = workspace()
    for (const [id, at] of [
      ['tpl-old', 1000],
      ['tpl-new', 3000],
      ['tpl-mid', 2000],
    ] as const) {
      db.insert(databaseTemplates)
        .values({
          id,
          workspaceId: ws,
          name: id,
          payloadJson: payload(),
          schemaVersion: 2,
          createdBy: 'owner-1',
          createdAt: at,
          updatedAt: at,
        })
        .run()
    }
    createStoredDatabaseTemplate(
      { workspaceId: other, name: 'Elsewhere', payload: payload(), createdBy: 'owner-1' },
      db,
    )
    expect(listStoredDatabaseTemplates(ws, db).map((t) => t.id)).toEqual([
      'tpl-new',
      'tpl-mid',
      'tpl-old',
    ])
  })

  it('answers nothing for a template read from the wrong workspace', () => {
    const ws = workspace()
    const other = workspace()
    const made = createStoredDatabaseTemplate(
      { workspaceId: ws, name: 'Mine', payload: payload(), createdBy: 'owner-1' },
      db,
    )
    expect(getStoredDatabaseTemplate(made.id, other, db)).toBeNull()
    expect(getStoredDatabaseTemplate(made.id, ws, db)?.name).toBe('Mine')
  })

  it('edits the template row and leaves the payload’s databases alone', () => {
    const ws = workspace()
    const made = createStoredDatabaseTemplate(
      { workspaceId: ws, name: 'Before', payload: payload(), createdBy: 'owner-1' },
      db,
    )
    const edited = updateStoredDatabaseTemplate(
      made.id,
      ws,
      { name: '  After  ', description: null, payload: payload({ views: [] }) },
      db,
    )
    expect(edited?.name).toBe('After')
    expect(getStoredDatabaseTemplate(made.id, ws, db)?.name).toBe('After')
    // One row: an edit is not a second version of the row.
    expect(
      db.select().from(databaseTemplates).where(eq(databaseTemplates.id, made.id)).all(),
    ).toHaveLength(1)
  })

  it('answers nothing when an edit names a template that is not there', () => {
    const ws = workspace()
    expect(updateStoredDatabaseTemplate('tpl-missing', ws, { name: 'x' }, db)).toBeNull()
  })

  it('brings an older payload up to the current version when it is read', () => {
    const ws = workspace()
    db.insert(databaseTemplates)
      .values({
        id: 'tpl-v1',
        workspaceId: ws,
        name: 'Old',
        payloadJson: { version: 1, properties: [], views: [], automations: [] },
        schemaVersion: 1,
        createdBy: 'owner-1',
        createdAt: 1,
        updatedAt: 1,
      })
      .run()
    expect(getStoredDatabaseTemplate('tpl-v1', ws, db)?.payload).toMatchObject({
      version: 2,
      forms: [],
    })
  })

  it('deletes a template once and then reports it gone', () => {
    const ws = workspace()
    const made = createStoredDatabaseTemplate(
      { workspaceId: ws, name: 'Doomed', payload: payload(), createdBy: 'owner-1' },
      db,
    )
    expect(deleteStoredDatabaseTemplate(made.id, ws, db)).toBe(true)
    expect(deleteStoredDatabaseTemplate(made.id, ws, db)).toBe(false)
    expect(getStoredDatabaseTemplate(made.id, ws, db)).toBeNull()
  })
})

describe('row templates', () => {
  it('makes the first template of a database the default, and later ones not', () => {
    const ws = workspace()
    const dbId = database(ws)
    const first = createStoredRowTemplate(dbId, { name: 'First' }, db)
    expect(first.isDefault).toBe(true)
    const second = createStoredRowTemplate(dbId, { name: 'Second' }, db)
    expect(second.isDefault).toBe(false)
    expect(getStoredRowTemplate(first.id, dbId, db)?.isDefault).toBe(true)
  })

  it('moves the default when a new one is asked for, leaving exactly one', () => {
    const ws = workspace()
    const dbId = database(ws)
    const first = createStoredRowTemplate(dbId, { name: 'First' }, db)
    const second = createStoredRowTemplate(dbId, { name: 'Second', isDefault: true }, db)
    expect(second.isDefault).toBe(true)
    expect(getStoredRowTemplate(first.id, dbId, db)?.isDefault).toBe(false)
    expect(listStoredRowTemplates(dbId, db).filter((t) => t.isDefault)).toHaveLength(1)
  })

  it('lists templates in position order and keeps values and body as given', () => {
    const ws = workspace()
    const dbId = database(ws)
    const body = [{ type: 'paragraph', text: 'Hello' }]
    createStoredRowTemplate(dbId, { name: 'One', values: { status: 'todo' }, body }, db)
    createStoredRowTemplate(dbId, { name: 'Two' }, db)
    const list = listStoredRowTemplates(dbId, db)
    expect(list.map((t) => t.name)).toEqual(['One', 'Two'])
    expect(list[0].values).toEqual({ status: 'todo' })
    expect(list[0].body).toEqual(body)
    expect(list[1].values).toEqual({})
    expect(list[1].body).toEqual([])
  })

  it('refuses a row template with no name', () => {
    const ws = workspace()
    const dbId = database(ws)
    expect(() => createStoredRowTemplate(dbId, { name: '  ' }, db)).toThrow(/needs a name/)
    expect(listStoredRowTemplates(dbId, db)).toEqual([])
  })

  it('answers nothing for a template read from another database', () => {
    const ws = workspace()
    const mine = database(ws)
    const other = database(ws)
    const made = createStoredRowTemplate(mine, { name: 'Mine' }, db)
    expect(getStoredRowTemplate(made.id, other, db)).toBeNull()
    expect(getStoredRowTemplate(made.id, mine, db)?.name).toBe('Mine')
  })

  it('edits a row template, and can move the default to it', () => {
    const ws = workspace()
    const dbId = database(ws)
    const first = createStoredRowTemplate(dbId, { name: 'First' }, db)
    const second = createStoredRowTemplate(dbId, { name: 'Second' }, db)
    const edited = updateStoredRowTemplate(second.id, dbId, { name: '  Renamed  ' }, db)
    expect(edited?.name).toBe('Renamed')
    expect(edited?.isDefault).toBe(false)
    const moved = updateStoredRowTemplate(second.id, dbId, { isDefault: true }, db)
    expect(moved?.isDefault).toBe(true)
    expect(getStoredRowTemplate(first.id, dbId, db)?.isDefault).toBe(false)
    expect(updateStoredRowTemplate('rt-missing', dbId, { name: 'x' }, db)).toBeNull()
  })

  it('deletes a row template once and then reports it gone', () => {
    const ws = workspace()
    const dbId = database(ws)
    const made = createStoredRowTemplate(dbId, { name: 'Doomed' }, db)
    expect(deleteStoredRowTemplate(made.id, dbId, db)).toBe(true)
    expect(deleteStoredRowTemplate(made.id, dbId, db)).toBe(false)
    expect(db.select().from(rowTemplates).where(eq(rowTemplates.id, made.id)).all()).toHaveLength(0)
  })
})
