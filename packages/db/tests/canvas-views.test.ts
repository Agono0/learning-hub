/**
 * Canvas views (spec 05.46 KNW-593): migration 195's partial unique index.
 * The natural key (canvas_id, name) is unique only among live rows, so a
 * soft-deleted view never blocks reusing its name (rule 4 allows delete,
 * and a later view may take the freed name). The migration is registered in
 * migrations/index.ts; here it is also asserted directly against a fresh DB,
 * whose schema DDL builds the unpredicated index that up() must replace.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, getRawDb, type LearningHubDB } from '../src/index'
import { createMigrationContext } from '../src/migrations/runner'
import { canvasViewsMigration } from '../src/migrations/195-canvas-views'
import { createCanvas } from '../src/repos/canvas'
import { createCanvasView, deleteCanvasView, listCanvasViews } from '../src/repos/canvas-views'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'canvasviews-')), 'db.sqlite') })
})

describe('migration 195', () => {
  it('has the lane id and is idempotent', () => {
    expect(canvasViewsMigration.id).toBe(195)
    expect(canvasViewsMigration.name).toBe('canvas-views')
    const ctx = createMigrationContext(getRawDb())
    canvasViewsMigration.up(ctx)
    canvasViewsMigration.up(ctx)
  })

  it('creates the name index partial on live rows', () => {
    canvasViewsMigration.up(createMigrationContext(getRawDb()))
    const row = getRawDb()
      .prepare(`SELECT sql FROM sqlite_master WHERE name = 'canvas_views_canvas_name_uq'`)
      .get() as { sql: string }
    expect(row.sql).toContain('WHERE')
    expect(row.sql).toContain('deleted_at')
  })

  it('lets a soft-deleted name be reused, live names stay unique', () => {
    canvasViewsMigration.up(createMigrationContext(getRawDb()))
    const canvas = createCanvas({ title: 'Board' }, { db })
    const first = createCanvasView(
      { canvasId: canvas.id, name: 'Overview', x: 0, y: 0, zoom: 1 },
      db,
    )
    deleteCanvasView(first.id, db)
    const second = createCanvasView(
      { canvasId: canvas.id, name: 'Overview', x: 1, y: 1, zoom: 2 },
      db,
    )
    expect(second.id).not.toBe(first.id)
    expect(listCanvasViews(canvas.id, db).map((v) => v.name)).toEqual(['Overview'])
    expect(() =>
      createCanvasView({ canvasId: canvas.id, name: 'Overview', x: 2, y: 2, zoom: 1 }, db),
    ).toThrow()
  })
})
