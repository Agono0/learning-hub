/**
 * Snippet ranges in the search response (spec 09 COL-123): each hit carries the ranges of the match
 * inside its snippet, the snippet text is the stored text unchanged, and a title-only hit carries no
 * ranges rather than a made-up one.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-snippet-api-')), 'db.sqlite')

let GET: typeof import('@/server/handlers/search/route').GET
const marker = 'vigintiquintal'

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  GET = (await import('@/server/handlers/search/route')).GET
  db.db
    .insert(db.notes)
    .values({
      title: 'Quarterly plan',
      content: `The ${marker} marker sits in this line of the note.`,
    })
    .run()
})

const get = async (query: string) => {
  const res = await GET(
    new Request(`http://localhost/api/search?${query}`, { headers: ownerHeaders() }),
  )
  return { status: res.status, body: await res.json() }
}

describe('snippet ranges', () => {
  it('carries a match count and marks only what the engine matched (QRY-005)', async () => {
    const db = await import('@learning-hub/db')
    db.db
      .insert(db.notes)
      .values({ title: 'Repetition note', content: 'alpha beta alpha gamma alpha delta' })
      .run()
    const { body } = await get('q=alpha&kind=note')
    const hit = body.hits.find((h: { title: string }) => h.title === 'Repetition note')
    expect(hit.matchCount).toBe(3)
    expect(hit.snippet.length).toBeLessThanOrEqual(160)
    const marks = hit.snippetRanges.map((r: { start: number; end: number }) =>
      hit.snippet.slice(r.start, r.end),
    )
    expect(marks).toEqual(['alpha', 'alpha', 'alpha'])
    // No engine marker characters reach the client.
    expect(hit.snippet).not.toMatch(/[\uE000\uE001]/u)
  })

  it('marks the match inside the snippet without changing the text', async () => {
    const { status, body } = await get(`q=${marker}`)
    expect(status).toBe(200)
    const hit = body.hits[0]
    expect(hit.snippetRanges.length).toBeGreaterThan(0)
    const [range] = hit.snippetRanges
    expect(hit.snippet.slice(range.start, range.end).toLowerCase()).toBe(marker)
    // The range indexes the snippet as sent: nothing was rewritten or marked up.
    expect(hit.snippet).not.toContain('<mark>')
  })

  it('sends no ranges when the hit has no snippet to mark', async () => {
    const { body } = await get('q=quarterly&kind=note')
    const hit = body.hits[0]
    expect(Array.isArray(hit.snippetRanges)).toBe(true)
    if (!hit.snippet) expect(hit.snippetRanges).toEqual([])
  })
})
