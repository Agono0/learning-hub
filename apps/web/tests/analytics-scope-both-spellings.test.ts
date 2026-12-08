/**
 * /api/analytics reads the install's own rows in both of their spellings (#8494).
 *
 * The install's own scope has two spellings while the MIG-002 backfill is pending: null, which is what
 * a deck and its cards carry on a single-device install, and the `'local'` sentinel the reading and
 * exam families write. The route scoped with `inCurriculumWorkspace`, which compiles to `isNull` for a
 * null scope, so a row written under `'local'` was left out of the person's own charts.
 *
 * The control is the null-workspace card: both cards are overdue, so a filter that keeps one spelling
 * answers 1 and the rule answers 2.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import '@learning-hub/db/migrations'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-analytics-scope-')), 'a.db')

let H: { get: typeof import('@/server/handlers/analytics/route').GET }

beforeAll(async () => {
  const store = await import('@learning-hub/db')
  await store.initDb({ path: process.env.LEARNING_HUB_DB })
  const { db, decks, cards } = store
  const deck = db.insert(decks).values({ name: 'Install deck' }).returning().all()[0].id
  const row = (workspaceId: string | null, front: string) => ({
    workspaceId,
    deckId: deck,
    type: 'basic' as const,
    due: '2020-01-01T00:00:00.000Z',
    content: { basic: { front, back: 'x' } },
  })
  db.insert(cards)
    .values([row(null, 'install card'), row('local', 'local-spelled card')])
    .run()
  const route = await import('@/server/handlers/analytics/route')
  H = { get: route.GET }
})

describe('analytics counts the install own rows in both spellings', () => {
  it('counts the null-workspace card and the local-spelled card as overdue', async () => {
    const res = await H.get(
      new Request('http://localhost/api/analytics', { headers: ownerHeaders() }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { overdue: number }
    expect(body.overdue).toBe(2)
  })
})
