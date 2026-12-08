import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { workspacePageBodies } from '../src/schema'
import { createStoredPage, getStoredPage, updateStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { bumpEpoch, currentEpoch } from '../src/repos/workspace-vault-epochs'
import {
  storedLinkGraph,
  linkStoredMention,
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

it('links an unlinked mention like a typed wikilink, keeps the words, and follows a later rename', () => {
  const { w, target, plain } = seed()
  const [m] = storedUnlinkedMentions(target.id, w.id, db).filter((x) => x.pageId === plain.id)
  linkStoredMention(w.id, target.id, { blockId: m.blockId, index: m.index, match: m.match }, db)
  expect(getStoredPage(plain.id, w.id, db).markdown).toContain('[[Memory]] techniques')
  expect(storedUnlinkedMentions(target.id, w.id, db).some((x) => x.pageId === plain.id)).toBe(false)
  expect(storedOutgoingLinks(plain.id, w.id, db)[0].targetPageId).toBe(target.id)
  updateStoredPage(target.id, w.id, { title: 'Recall' }, db)
  expect(storedOutgoingLinks(plain.id, w.id, db)[0].resolved).toBe(true)
})

it('refuses to link a mention whose text moved or whose page is locked', () => {
  const { w, target, plain } = seed()
  const [m] = storedUnlinkedMentions(target.id, w.id, db).filter((x) => x.pageId === plain.id)
  expect(() =>
    linkStoredMention(
      w.id,
      target.id,
      { blockId: m.blockId, index: m.index + 3, match: m.match },
      db,
    ),
  ).toThrow(/changed/)
  updateStoredPage(plain.id, w.id, { locked: true }, db)
  expect(() =>
    linkStoredMention(w.id, target.id, { blockId: m.blockId, index: m.index, match: m.match }, db),
  ).toThrow(/locked/)
})

/** The epoch stamped on a page's stored body. */
const bodyEpoch = (pageId: string): number | undefined =>
  db
    .select({ epoch: workspacePageBodies.vaultEpoch })
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, pageId))
    .get()?.epoch

const bump = (workspaceId: string) =>
  bumpEpoch(
    { workspaceId, actorId: 'me', reason: 'rotation', at: new Date().toISOString() },
    { db },
  )

/**
 * The trigger, not the writer (#7990).
 *
 * Both writers below upsert `workspace_page_bodies` with `{ pageId, blocks, updatedAt }` and name no
 * epoch (`page-graph.ts:203` for the rename rewrite, `page-graph.ts:322` for the mention link). The
 * row can only move to the epoch in force because `workspace_page_bodies_vault_epoch_upd` fires on
 * the rewrite of `blocks`. Drop that trigger and the row keeps the epoch it was written under, so
 * the assertion that carries the proof is the one taken after the bump.
 */
it('moves a renamed body to the epoch in force, not the one it was written under', () => {
  const { w, target, source } = seed()
  expect(bodyEpoch(source.id)).toBe(currentEpoch(w.id, { db }))
  const bumped = bump(w.id)
  updateStoredPage(target.id, w.id, { title: 'Recall' }, db)
  // The rename really did rewrite the other page's body: its link follows the new title.
  expect(getStoredPage(source.id, w.id, db).markdown).toContain('[[Recall#Spacing]]')
  expect(bodyEpoch(source.id)).toBe(bumped.epoch)
})

it('moves only the body a mention was linked in, and leaves its neighbours where they were', () => {
  const { w, target, plain, mention } = seed()
  const neighbourBefore = bodyEpoch(mention.id)
  const bumped = bump(w.id)
  const [m] = storedUnlinkedMentions(target.id, w.id, db).filter((x) => x.pageId === plain.id)
  linkStoredMention(w.id, target.id, { blockId: m.blockId, index: m.index, match: m.match }, db)
  expect(getStoredPage(plain.id, w.id, db).markdown).toContain('[[Memory]] techniques')
  expect(bodyEpoch(plain.id)).toBe(bumped.epoch)
  // The stamp is per row: a page this writer did not touch keeps the epoch it was written under.
  expect(bodyEpoch(mention.id)).toBe(neighbourBefore)
})
