/**
 * #2378, the fourth ask: the studio's shelf asks for a projection, not the library.
 *
 * `/api/reading?fields=lean` answers with what the shelf renders plus a word count the server
 * computes from the text it already has, so the client stops receiving every document body. These
 * tests hold the two ends: the lean answer carries no `content`, its count matches the text, and the
 * payload for a library of known size shrinks by an order of magnitude. The default stays `full`,
 * because the reader needs the text.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { countWords } from '@learning-hub/core/word-count'
import { toStudioSource } from '../src/components/reading/studio/use-studio-sources'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-lean-')), 'test.db')

let db: typeof import('@learning-hub/db')
let route: typeof import('../src/server/handlers/reading/route')

/** 17 words, repeated to a body a real article would have. */
const SENTENCE = 'The river carried the light downstream and the reader followed it to the end of the page. '
const BODY = SENTENCE.repeat(200)
const DOCS = 6

const get = (path = '') => new Request(`http://localhost/api${path}`)

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/reading/route')
  for (let i = 0; i < DOCS; i += 1) {
    db.createSource({ kind: 'article', title: `Doc ${i}`, content: BODY })
  }
})

describe('GET /api/reading?fields=lean (#2378)', () => {
  it('sends the shelf without document bodies and counts the words instead', async () => {
    const full = (await (await route.GET(get('?limit=100'))).json()) as {
      sources: Record<string, unknown>[]
    }
    const lean = (await (await route.GET(get('?limit=100&fields=lean'))).json()) as {
      sources: Record<string, unknown>[]
    }
    expect(full.sources.length).toBe(DOCS)
    expect(lean.sources.length).toBe(DOCS)
    expect(full.sources[0]).toHaveProperty('content')
    expect(lean.sources[0]).not.toHaveProperty('content')
    expect(lean.sources[0].wordCount).toBe(countWords(BODY))
    expect(lean.sources[0].wordCount).toBe(200 * 17)
    // The fields the panels draw are all still there.
    for (const key of ['id', 'kind', 'title', 'url', 'position', 'status', 'addedAt', 'lastReadAt']) {
      expect(lean.sources[0]).toHaveProperty(key)
    }
  })

  it('cuts the payload for a library of known size', async () => {
    const fullText = await (await route.GET(get('?limit=100'))).text()
    const leanText = await (await route.GET(get('?limit=100&fields=lean'))).text()
    const fullBytes = Buffer.byteLength(fullText)
    const leanBytes = Buffer.byteLength(leanText)
    console.log(
      `payload for ${DOCS} documents: full ${fullBytes} bytes, lean ${leanBytes} bytes (${(fullBytes / leanBytes).toFixed(0)}x smaller)`,
    )
    expect(leanBytes * 20).toBeLessThan(fullBytes)
  })

  it('draws the same word count from a lean row as from a full one', () => {
    const base = {
      id: 1,
      kind: 'article',
      title: 'Doc',
      url: null,
      priority: 0,
      position: 0,
      positionWord: null,
      status: 'reading',
      addedAt: '2026-12-01T00:00:00.000Z',
      lastReadAt: null,
    }
    const lean = toStudioSource({ ...base, wordCount: countWords(BODY) } as never, [])
    const full = toStudioSource({ ...base, content: BODY } as never, [])
    expect(lean.wordCount).toBe(full.wordCount)
    expect(lean).toEqual(full)
  })

  it('keeps the reader on the full answer by default', async () => {
    const plain = (await (await route.GET(get('?limit=100'))).json()) as {
      sources: Record<string, unknown>[]
    }
    expect(plain.sources[0]).toHaveProperty('content', BODY)
    // `wordCount` is a stored column now (#5806), so a whole row carries it too. What separates the
    // two answers is the body, not the count.
    expect(plain.sources[0]).toHaveProperty('wordCount', countWords(BODY))
  })
})
