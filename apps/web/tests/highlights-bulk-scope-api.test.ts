/**
 * POST /api/highlights/bulk — the ids in the body are the caller's highlights or they are nobody's.
 *
 * Every action on this route takes highlight ids from the request and writes `triaged`. The read
 * behind it selected `highlights` by id alone, so a caller in one workspace could keep or discard
 * another workspace's highlights and read back their previous state. A highlight carries no
 * workspace of its own, so the comparison happens through its source.
 *
 * The caller here is the install owner, whose reading workspace is the string `local` (the reading
 * family's name for the install's own content, which is not the same as a null workspace), so the
 * source in `ws-somebody-else` is out of reach and the `local` source is the control.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb } from '@learning-hub/db'
import { highlights, sources } from '@learning-hub/db/schema/03-reading-pipeline'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-highlight-scope-')), 'h.db')

const OTHER = 'ws-somebody-else'
const LOCAL = 'local'

let owner: TestOwner
let foreignHighlight: number
let localHighlight: number

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = getDb()
  const seed = (workspaceId: string, title: string) => {
    const [source] = db
      .insert(sources)
      .values({ workspaceId, kind: 'article', title, content: 'text', wordCount: 1 })
      .returning()
      .all()
    const [highlight] = db
      .insert(highlights)
      .values({ sourceId: source!.id, text: 'a line worth keeping' })
      .returning()
      .all()
    return highlight!.id
  }
  foreignHighlight = seed(OTHER, 'Theirs')
  localHighlight = seed(LOCAL, 'Ours')
})

const discard = (ids: number[]) =>
  owner.request('/api/highlights/bulk', { method: 'POST', json: { action: 'discard', ids } })

describe('POST /api/highlights/bulk', () => {
  it('cannot reach a highlight whose source is in another workspace', async () => {
    const H = await import('@/server/handlers/highlights/bulk/route')
    const res = await H.POST(discard([foreignHighlight]))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { changed?: { id: number }[]; missing?: number[] }
    expect(body.changed ?? []).toEqual([])
    expect(body.missing ?? []).toContain(foreignHighlight)
  })

  it('discards the highlight in the caller own workspace, which is the control', async () => {
    const H = await import('@/server/handlers/highlights/bulk/route')
    const res = await H.POST(discard([localHighlight]))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { changed?: { id: number; previous: number }[] }
    expect((body.changed ?? []).map((c) => c.id)).toContain(localHighlight)
  })
})
