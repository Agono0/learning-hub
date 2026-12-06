/**
 * Graph reads are workspace-scoped (KNW-209). `workspace_page_links` has no workspace column, so a
 * read that skips the page join hands the computation every other workspace's rows: the graph, the
 * filter facts and the compute-cache fingerprint all read links through `workspaceLinkRows`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { workspaceLinkRows } from '../src/repos/page-links'
import { storedLinkGraph } from '../src/repos/page-graph'
import { storedGraphNodeFacts } from '../src/repos/graph-facts'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'graphscope-')), 'db.sqlite') })
})

function seedWorkspace(name: string) {
  const w = createPageWorkspace(name, db)
  const target = createStoredPage({ workspaceId: w.id, title: 'Target', markdown: 'body' }, db)
  const source = createStoredPage(
    { workspaceId: w.id, title: 'Source', markdown: 'See [[Target]] and [[Target]] again.' },
    db,
  )
  return { w, target, source }
}

it('hands the computation only the link rows this workspace wrote', () => {
  const mine = seedWorkspace('Mine')
  const theirs = seedWorkspace('Theirs')

  const rows = workspaceLinkRows(mine.w.id, db)
  expect(rows.length).toBe(2)
  expect(rows.every((r) => r.sourcePageId === mine.source.id)).toBe(true)
  expect(rows.some((r) => r.sourcePageId === theirs.source.id)).toBe(false)
  expect(rows.map((r) => r.targetPageId)).toEqual([mine.target.id, mine.target.id])

  // Their rows exist and are visible to a read of their own workspace, so the two above are a
  // boundary, not an empty table.
  expect(workspaceLinkRows(theirs.w.id, db).length).toBe(2)
})

it('draws the graph and the filter facts from this workspace alone', () => {
  const mine = seedWorkspace('Mine graph')
  const theirs = seedWorkspace('Their graph')

  const graph = storedLinkGraph(mine.w.id, db)
  expect(graph.nodes.map((n) => n.id).sort()).toEqual([mine.source.id, mine.target.id].sort())
  expect(graph.edges).toEqual([
    expect.objectContaining({ from: mine.source.id, to: mine.target.id, weight: 2 }),
  ])

  const facts = storedGraphNodeFacts(mine.w.id, db)
  expect(facts.map((f) => f.id).sort()).toEqual([mine.source.id, mine.target.id].sort())
  expect(facts.find((f) => f.id === mine.source.id)?.degree).toBe(1)
  expect(facts.some((f) => f.id === theirs.source.id || f.id === theirs.target.id)).toBe(false)
})
