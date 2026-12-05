/**
 * Lane L7: the backfill reads a form's responses oldest first, and two responses that share a
 * millisecond keep the order they were stored in. Response ids are random, so an id tiebreak
 * made "the oldest match" (the enable sample, ARH-002) change from run to run.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { formSubmissions } from '../src/schema'

it('breaks a timestamp tie by insertion order, whatever the ids sort like', async () => {
  const { initDb } = await import('../src/index')
  const { backfillSources } = await import('../src/automation-engine')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7bo-')), 'db.sqlite') })
  const at = '2026-12-01T10:00:00.000Z'
  // Ids chosen so the later-stored row sorts FIRST by id: the old tiebreak returned it first.
  for (const [id, name] of [
    ['sub-z-stored-first', 'Old'],
    ['sub-a-stored-second', 'New'],
  ] as const)
    db.insert(formSubmissions)
      .values({
        id,
        formId: 'f1',
        formVersionId: null,
        databaseId: 'db1',
        title: '',
        values: { name },
        status: 'new',
        submitterAccountId: null,
        editedAt: null,
        editPrevious: null,
        createdAt: at,
      })
      .run()
  const order = backfillSources('f1', db).map((s) => s.id)
  expect(order).toEqual(['sub-z-stored-first', 'sub-a-stored-second'])
})
