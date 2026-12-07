/**
 * /api/reader/documents/:id/export (spec 18/07 RAX-007), against an isolated temp database: the owner comes
 * from the verified session, the export is markdown with the annotations in it, the source hash is recorded,
 * annotations can be left out, a missing document is a 404, and a format this build cannot produce is refused
 * by name rather than served as something else.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rax007-')), 'api.db')

let route: typeof import('@/server/handlers/reader/documents/[id]/export/route')
let pair: typeof import('@/server/handlers/auth/pair/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/reader/documents/[id]/export/route')
  pair = await import('@/server/handlers/auth/pair/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const get = (id: string, query = '', headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3000/api/reader/documents/${id}/export${query}`, {
    headers: { ...HEADERS, ...headers },
  })

describe('identity', () => {
  it('refuses an export with no session', async () => {
    expect((await route.GET(get('1'), ctx('1'))).status).toBe(401)
  })
})

describe('with an owner session', () => {
  let cookie = ''
  let sourceId = 0

  beforeAll(async () => {
    const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const res = await pair.POST(
      new Request('http://localhost:3000/api/auth/pair', {
        method: 'POST',
        headers: { ...HEADERS, 'content-type': 'application/json' },
        body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(res.status).toBe(201)
    cookie = (res.headers.get('set-cookie') ?? '').split(';')[0]!

    const source = dbm.createSource({
      title: 'Two columns',
      content: 'The first column. The second column.',
      kind: 'article',
      url: 'https://example.com/two-columns',
    })
    sourceId = source.id
    dbm.createManualHighlight(
      { sourceId, text: 'The first column.', note: 'Kept in the text' },
      { workspaceId: 'local' },
    )
    dbm.createManualHighlight(
      { sourceId, text: 'A quote that moved', note: null },
      { workspaceId: 'local' },
    )
  })

  it('exports markdown with a citation, the annotations and a source hash', async () => {
    const res = await route.GET(get(String(sourceId), '', { cookie }), ctx(String(sourceId)))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/markdown')
    expect(res.headers.get('content-disposition')).toContain(
      'attachment; filename="two-columns.md"',
    )
    expect(res.headers.get('x-source-hash')).toMatch(/^[0-9a-f]{64}$/)
    expect(res.headers.get('x-annotation-count')).toBe('2')
    const text = await res.text()
    expect(text).toContain('# Two columns')
    expect(text).toContain('https://example.com/two-columns')
    expect(text).toContain('“The first column.”')
    expect(text).toContain('Note: Kept in the text')
  })

  it('marks an annotation whose quote is no longer in the text', async () => {
    const text = await (
      await route.GET(get(String(sourceId), '', { cookie }), ctx(String(sourceId)))
    ).text()
    expect(text).toContain('“A quote that moved” — detached')
  })

  it('leaves the annotations out when asked, and says so in the file', async () => {
    const res = await route.GET(
      get(String(sourceId), '?annotations=0', { cookie }),
      ctx(String(sourceId)),
    )
    expect(res.headers.get('x-annotation-count')).toBe('0')
    const text = await res.text()
    expect(text).toContain('No annotations.')
    expect(text).not.toContain('“The first column.”')
  })

  it('exports the Arabic labels when the document is Arabic', async () => {
    const text = await (
      await route.GET(get(String(sourceId), '?lang=ar', { cookie }), ctx(String(sourceId)))
    ).text()
    expect(text).toContain('## التعليقات')
  })

  it('is a 404 for a document that is not there', async () => {
    const res = await route.GET(get('9999', '', { cookie }), ctx('9999'))
    expect(res.status).toBe(404)
    // The guard's 404, which is the same answer a source in a workspace the caller has no seat in
    // gets: an id the caller cannot see and an id that does not exist must not be told apart.
    expect((await res.json()).code).toBe('not_found')
  })

  it('refuses a format this build cannot produce, by name', async () => {
    const res = await route.GET(
      get(String(sourceId), '?format=pdf', { cookie }),
      ctx(String(sourceId)),
    )
    expect(res.status).toBe(400)
    expect((await res.json()).code).toBe('unsupported_format')
  })
})
