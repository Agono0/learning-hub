import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createStoredPage, getStoredPage, updateStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  storedLinkGraph,
  storedLocalGraph,
  storedOutgoingLinks,
  storedUnlinkedMentions,
} from '../src/repos/page-graph'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pgraph-')), 'db.sqlite') })
})

function seed() {
  const w = createPageWorkspace('Graph', db)
  const target = createStoredPage(
    { workspaceId: w.id, title: 'Memory', markdown: '# Spacing\n\nbody' },
    db,
  )
  const source = createStoredPage(
    {
      workspaceId: w.id,
      title: 'Notes',
      markdown: 'See [[Memory#Spacing]] and ![[Memory]] and [[Missing]].',
    },
    db,
  )
  const mention = createStoredPage(
    { workspaceId: w.id, title: 'Journal', markdown: 'Studied memory today. Also [[Memory]].' },
    db,
  )
  const plain = createStoredPage(
    { workspaceId: w.id, title: 'Plain', markdown: 'Memory techniques' },
    db,
  )
  return { w, target, source, mention, plain }
}

it('indexes heading targets and embeds, and lists outgoing links', () => {
  const { w, target, source } = seed()
  const out = storedOutgoingLinks(source.id, w.id, db)
  expect(out.map((l) => [l.rawTarget, l.targetHeading, l.embed, l.resolved])).toEqual([
    ['Memory', 'Spacing', false, true],
    ['Memory', null, true, true],
    ['Missing', null, false, false],
  ])
  expect(out[0].targetPageId).toBe(target.id)
  expect(out[0].targetBlockId).not.toBeNull()
})

it('builds the workspace graph and a local graph', () => {
  const { w, target, source, plain } = seed()
  const g = storedLinkGraph(w.id, db)
  expect(g.edges.some((e) => e.from === source.id && e.to === target.id && e.weight === 2)).toBe(
    true,
  )
  expect(g.nodes.find((n) => n.id === plain.id)?.degree).toBe(0)
  const local = storedLocalGraph(target.id, w.id, 1, db)
  expect(local.nodes.map((n) => n.id)).not.toContain(plain.id)
})

it('finds unlinked mentions only where the page is not linked in that block', () => {
  const { w, target, plain, mention } = seed()
  const found = storedUnlinkedMentions(target.id, w.id, db)
  expect(found.map((m) => m.pageId).sort()).toEqual([mention.id, plain.id].sort())
  expect(found.every((m) => m.snippet.length > 0)).toBe(true)
})

it('renames title links in other pages in the same save', () => {
  const { w, target, source } = seed()
  updateStoredPage(target.id, w.id, { title: 'Recall' }, db)
  const md = getStoredPage(source.id, w.id, db).markdown
  expect(md).toContain('[[Recall#Spacing]]')
  expect(md).toContain('![[Recall]]')
  expect(md).toContain('[[Missing]]')
  expect(storedOutgoingLinks(source.id, w.id, db)[0].resolved).toBe(true)
})
