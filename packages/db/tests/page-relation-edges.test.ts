/**
 * KNW-531: a pin is a relation whose edges are stored as the diff of each edit. Pinning writes one
 * edge, unpinning deletes it, a two-way pin's reverse edge is virtual (no row), the same edit
 * twice changes nothing, an edge to a trashed page stays and is dimmed, and migration 690 writes
 * the edges of pins that already existed.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  initDb,
  pageRelationEdges,
  workspacePages,
  type LearningHubDB,
  type RawSqliteHandle,
} from '../src/index'
import { ensureSchemaTables } from '../src/schema-ddl'
import { runMigrations } from '../src/migrations'
import { relationEdgesMigration } from '../src/migrations/690-relation-edges'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { pinRelation, unpinRelation } from '../src/repos/page-relations'
import {
  applyRelationEdit,
  listPageRelationEdges,
  relationTargets,
} from '../src/repos/page-relation-edges'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'rel-edges-')), 'db.sqlite') })
})

function seed(name: string) {
  const ws = createPageWorkspace(name, db)
  const mk = (title: string) =>
    createStoredPage({ workspaceId: ws.id, title, markdown: 'x' }, db).id as string
  return { ws: ws.id, a: mk('Alpha'), b: mk('Beta'), c: mk('Gamma') }
}
const rows = (ws: string) =>
  db.select().from(pageRelationEdges).where(eq(pageRelationEdges.workspaceId, ws)).all()

it('writes one stored edge for a pin and reads it from both sides', () => {
  const { ws, a, b } = seed('Edge pin')
  expect(pinRelation({ workspaceId: ws, pageId: a, otherId: b, actorId: 'u' }, db)).toEqual({
    ok: true,
  })
  expect(rows(ws)).toHaveLength(1)
  expect(rows(ws)[0]).toMatchObject({ sourceId: a, targetId: b, propertyName: 'pinned' })
  // Two-way: the reverse edge is virtual, so both pages read it as both ways.
  expect(listPageRelationEdges(ws, a, db)).toEqual([
    { otherId: b, otherTitle: 'Beta', propertyName: 'pinned', direction: 'both', dimmed: false },
  ])
  expect(listPageRelationEdges(ws, b, db)[0]).toMatchObject({ otherId: a, direction: 'both' })
})

it('keeps a one-way pin one way', () => {
  const { ws, a, b } = seed('Edge one way')
  pinRelation({ workspaceId: ws, pageId: a, otherId: b, oneWay: true, actorId: 'u' }, db)
  expect(rows(ws)[0]?.propertyName).toBe('pinned-one-way')
  expect(listPageRelationEdges(ws, a, db)[0]).toMatchObject({ direction: 'out' })
  expect(listPageRelationEdges(ws, b, db)[0]).toMatchObject({ direction: 'in' })
})

it('deletes the edge when the pin is removed, from either side', () => {
  const { ws, a, b, c } = seed('Edge unpin')
  pinRelation({ workspaceId: ws, pageId: a, otherId: b, actorId: 'u' }, db)
  pinRelation({ workspaceId: ws, pageId: a, otherId: c, actorId: 'u' }, db)
  expect(rows(ws)).toHaveLength(2)
  // The other side removes a symmetric pin it did not write.
  expect(unpinRelation({ workspaceId: ws, pageId: b, otherId: a, actorId: 'u' }, db)).toBe(true)
  expect(rows(ws).map((r) => r.targetId)).toEqual([c])
  expect(relationTargets(ws, a, 'pinned', db)).toEqual([c])
})

it('applies the same edit twice without changing anything', () => {
  const { ws, a, b, c } = seed('Edge idempotent')
  const edit = { workspaceId: ws, sourceId: a, propertyName: 'pinned', targets: [b, c] }
  expect(applyRelationEdit(edit, db)).toEqual({ added: 2, removed: 0 })
  expect(applyRelationEdit(edit, db)).toEqual({ added: 0, removed: 0 })
  expect(applyRelationEdit({ ...edit, targets: [c] }, db)).toEqual({ added: 0, removed: 1 })
  expect(applyRelationEdit({ ...edit, targets: [] }, db)).toEqual({ added: 0, removed: 1 })
  expect(rows(ws)).toHaveLength(0)
})

it('keeps the edge to a trashed page and dims it', () => {
  const { ws, a, b } = seed('Edge trashed')
  pinRelation({ workspaceId: ws, pageId: a, otherId: b, actorId: 'u' }, db)
  db.update(workspacePages).set({ deletedAt: Date.now() }).where(eq(workspacePages.id, b)).run()
  expect(rows(ws)).toHaveLength(1)
  expect(listPageRelationEdges(ws, a, db)[0]).toMatchObject({ otherId: b, dimmed: true })
})

it('migration 690 writes the edges of pins that already existed', () => {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  sqlite
    .prepare(
      `INSERT INTO page_relations (workspace_id, page_id, other_id, one_way, created_by, created_at)
       VALUES ('w', 'p1', 'p2', 0, 'u', 5), ('w', 'p3', 'p4', 1, 'u', 6)`,
    )
    .run()
  runMigrations(raw, [relationEdgesMigration])
  const out = sqlite
    .prepare(
      'SELECT source_id, target_id, property_name FROM page_relation_edges ORDER BY source_id',
    )
    .all()
  expect(out).toEqual([
    { source_id: 'p1', target_id: 'p2', property_name: 'pinned' },
    { source_id: 'p3', target_id: 'p4', property_name: 'pinned-one-way' },
  ])
})
