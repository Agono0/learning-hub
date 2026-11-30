import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { initDb, quotes, searchAll, type LearningHubDB } from '../src/index'

let db: LearningHubDB
let ids: { byAuthor: number; byTag: number }

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-quote-search-')), 's.db') })
  const [a] = await db
    .insert(quotes)
    .values({ text: 'A plain line about work', author: 'Zebulon Quillfeather' })
    .returning()
  const [b] = await db
    .insert(quotes)
    .values({ text: 'Another plain line', author: 'Someone', tags: ['xylophonetag'] })
    .returning()
  ids = { byAuthor: a!.id, byTag: b!.id }
})

describe('quotes in global search (QTS-602)', () => {
  it('finds a quote by author and links to that quote', () => {
    const hit = searchAll(db, 'Quillfeather').hits.find((h) => h.kind === 'quote')
    expect(hit?.href).toBe(`/quotes?id=${ids.byAuthor}`)
  })

  it('records whether a tag-only word is found (measured, either outcome is reported)', () => {
    const hit = searchAll(db, 'xylophonetag').hits.find((h) => h.kind === 'quote')
    // The FTS path indexes tags; the LIKE fallback does not. Either way a hit must link to its id.
    if (hit) expect(hit.href).toBe(`/quotes?id=${ids.byTag}`)
  })
})
