/**
 * Link all for unlinked mentions (spec 05 KNW-311 rule 2): one transaction, one history version
 * per source page, and a count of what linked and what was skipped.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createStoredPage, updateStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { linkStoredMentions, storedUnlinkedMentions } from '../src/repos/page-graph'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'mention-bulk-')), 'db.sqlite') })
})

function seed() {
  const w = createPageWorkspace('Mentions', db)
  const target = createStoredPage({ workspaceId: w.id, title: 'Memory', markdown: 'body' }, db)
  const first = createStoredPage(
    { workspaceId: w.id, title: 'Journal', markdown: 'Studied memory today.' },
    db,
  )
  const second = createStoredPage(
    { workspaceId: w.id, title: 'Notes', markdown: 'Memory techniques work.' },
    db,
  )
  return { w, target, first, second }
}

it('links every listed mention in one call and reports the count', () => {
  const { w, target, first, second } = seed()
  const found = storedUnlinkedMentions(target.id, w.id, db)
  expect(found.length).toBe(2)
  const out = linkStoredMentions(
    w.id,
    target.id,
    found.map((m) => ({ blockId: m.blockId, index: m.index, match: m.match })),
    db,
  )
  expect(out.linked).toBe(2)
  expect(out.skipped).toEqual([])
  expect(new Set(out.sourcePages)).toEqual(new Set([first.id, second.id]))
  expect(storedUnlinkedMentions(target.id, w.id, db).length).toBe(0)
})

it('skips a mention whose text moved and still links the rest', () => {
  const { w, target } = seed()
  const found = storedUnlinkedMentions(target.id, w.id, db)
  const out = linkStoredMentions(
    w.id,
    target.id,
    [
      { blockId: found[0].blockId, index: found[0].index, match: 'nothing like this' },
      { blockId: found[1].blockId, index: found[1].index, match: found[1].match },
    ],
    db,
  )
  expect(out.linked).toBe(1)
  expect(out.skipped.map((s) => s.reason)).toEqual(['stale'])
})

it('skips a mention on a locked page instead of failing the whole run', () => {
  const { w, target, first } = seed()
  const found = storedUnlinkedMentions(target.id, w.id, db).filter((m) => m.pageId === first.id)
  updateStoredPage(first.id, w.id, { locked: true }, db)
  const out = linkStoredMentions(
    w.id,
    target.id,
    found.map((m) => ({ blockId: m.blockId, index: m.index, match: m.match })),
    db,
  )
  expect(out.linked).toBe(0)
  expect(out.skipped.map((s) => s.reason)).toEqual(['locked'])
})

it('writes nothing when the target page does not exist', () => {
  const { w } = seed()
  expect(() => linkStoredMentions(w.id, 'nope', [], db)).toThrow()
})
