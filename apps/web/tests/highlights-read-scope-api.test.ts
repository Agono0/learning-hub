/**
 * GET /api/highlights, /api/highlights/export and /api/highlights/search read only the caller's own
 * highlights (#6433).
 *
 * The three reads called the unscoped `listAnnotations()`, so a workspace's list carried every other
 * workspace's rows in its counts, an export could take them out as a file, and a search query could
 * match their text. A highlight carries no workspace of its own, so the comparison happens through
 * its source, and the caller's reading workspace is the string `local` for the install owner.
 *
 * The list route is the one asserted here: it is the read the other two are built on, and the
 * counts it returns are what would have leaked the existence of rows the caller cannot open.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb } from '@learning-hub/db'
import { highlights, sources } from '@learning-hub/db/schema/03-reading-pipeline'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-highlight-read-')), 'r.db')

const OTHER = 'ws-somebody-else'
const LOCAL = 'local'

let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = getDb()
  const seed = (workspaceId: string, title: string) => {
    const [source] = db
      .insert(sources)
      .values({ workspaceId, kind: 'article', title, content: 'text', wordCount: 1 })
      .returning()
      .all()
    db.insert(highlights)
      .values({ sourceId: source!.id, text: `${title} line` })
      .run()
  }
  seed(OTHER, 'Theirs')
  seed(LOCAL, 'Ours')
})

describe('GET /api/highlights', () => {
  it('lists the caller own highlights and counts only those', async () => {
    const H = await import('@/server/handlers/highlights/route')
    const res = await H.GET(owner.request('/api/highlights'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      highlights?: { sourceTitle?: string }[]
      total?: number
    }
    expect(body.total).toBe(1)
    expect((body.highlights ?? []).map((h) => h.sourceTitle)).toEqual(['Ours'])
  })
})
