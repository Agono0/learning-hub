/**
 * Six routes establish their caller before they read or write a row.
 *
 * Each of these answered through `withRoute` with no session read at all, while the rest of the
 * surface (and every sibling in the same feature) calls `requirePrincipal`: `/api/cards` guards
 * the card browse, `/api/pages` guards the page scope, `/api/tasks` guards its list and create.
 * An unauthenticated caller could enumerate every card id in the database through
 * `/api/sessions/custom`, and read or rewrite the reader's capture patterns, reading position,
 * reader settings and book direction through the others.
 *
 * The refusal half: every method below answers 401 `auth_required` with no credentials, and a
 * refused write changes nothing. The other half, that the owner's own screens still work, is the
 * last block: the same calls with the owner's session answer as they did before.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-unverified-caller-')), 'api.db')

const ORIGIN = 'http://localhost:3000'
const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

let customSession: typeof import('@/server/handlers/sessions/custom/route')
let autoTags: typeof import('@/server/handlers/capture/auto-tags/route')
let removeTag: typeof import('@/server/handlers/capture/remove-tag/route')
let readingPrefs: typeof import('@/server/handlers/reading/prefs/route')
let readingPosition: typeof import('@/server/handlers/reading/position/route')
let readingBook: typeof import('@/server/handlers/reading/book/route')
let dbm: typeof import('@learning-hub/db')
let owner: TestOwner

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

/** A request with no cookie, no bearer key and no in-process mark. */
const anon = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: body === undefined ? HEADERS : { ...HEADERS, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  customSession = await import('@/server/handlers/sessions/custom/route')
  autoTags = await import('@/server/handlers/capture/auto-tags/route')
  removeTag = await import('@/server/handlers/capture/remove-tag/route')
  readingPrefs = await import('@/server/handlers/reading/prefs/route')
  readingPosition = await import('@/server/handlers/reading/position/route')
  readingBook = await import('@/server/handlers/reading/book/route')
  owner = await makeTestOwner({ origin: ORIGIN })
})

const refused = async (res: Response) => {
  expect(res.status).toBe(401)
  expect(await res.json()).toMatchObject({ code: 'auth_required' })
}

describe('an unverified caller is refused before any row is read', () => {
  it('/api/sessions/custom does not answer with a card id', async () => {
    const res = await customSession.POST(
      anon('/api/sessions/custom', 'POST', { state: 'all', order: 'scheduled', size: 50 }),
    )
    await refused(res)
  })

  it('/api/capture/auto-tags does not list the patterns', async () => {
    await refused(await autoTags.GET(anon('/api/capture/auto-tags')))
  })

  it('/api/capture/auto-tags does not add a pattern', async () => {
    const before = dbm.captureAutoTagsRepo.listPatterns().length
    const res = await autoTags.POST(
      anon('/api/capture/auto-tags', 'POST', { tag: 'planted', matches: ['x'] }),
    )
    await refused(res)
    expect(dbm.captureAutoTagsRepo.listPatterns().length).toBe(before)
  })

  it('/api/capture/auto-tags does not pause a pattern', async () => {
    const res = await autoTags.PATCH(
      anon('/api/capture/auto-tags', 'PATCH', { patternKey: 'any', enabled: false }),
    )
    await refused(res)
  })

  it('/api/capture/auto-tags does not remove a pattern', async () => {
    const res = await autoTags.DELETE(
      anon('/api/capture/auto-tags', 'DELETE', { patternKey: 'any' }),
    )
    await refused(res)
  })

  it('/api/capture/remove-tag does not strip a tag', async () => {
    const res = await removeTag.POST(
      anon('/api/capture/remove-tag', 'POST', { captureId: 1, tag: 'planted' }),
    )
    await refused(res)
  })

  it('/api/reading/prefs does not read the settings', async () => {
    await refused(await readingPrefs.GET(anon('/api/reading/prefs')))
  })

  it('/api/reading/prefs does not write the settings', async () => {
    const before = dbm.getReaderSettings()
    const res = await readingPrefs.PUT(anon('/api/reading/prefs', 'PUT', { sizeLevel: 5 }))
    await refused(res)
    expect(dbm.getReaderSettings()).toEqual(before)
  })

  it('/api/reading/[id]/position does not move the reader', async () => {
    const res = await readingPosition.PUT(
      anon('/api/reading/1/position', 'PUT', { ordinal: 3, charOffset: 10 }),
      ctx(1),
    )
    await refused(res)
  })

  it('/api/reading/[id]/book does not serve the book', async () => {
    await refused(await readingBook.GET(anon('/api/reading/1/book'), ctx(1)))
  })

  it('/api/reading/[id]/book does not set the direction', async () => {
    const res = await readingBook.PATCH(
      anon('/api/reading/1/book', 'PATCH', { direction: 'rtl' }),
      ctx(1),
    )
    await refused(res)
  })
})

describe("the owner's own screens still answer", () => {
  it('the custom session count is served to the owner', async () => {
    const res = await customSession.POST(
      owner.request('/api/sessions/custom', {
        method: 'POST',
        json: { state: 'all', order: 'scheduled', size: 50 },
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ count: expect.any(Number) })
  })

  it('the reader settings are served and saved for the owner', async () => {
    const read = await readingPrefs.GET(owner.request('/api/reading/prefs'))
    expect(read.status).toBe(200)
    const write = await readingPrefs.PUT(
      owner.request('/api/reading/prefs', { method: 'PUT', json: { sizeLevel: 2 } }),
    )
    expect(write.status).toBe(200)
    expect((await write.json()) as { settings: { sizeLevel: number } }).toMatchObject({
      settings: { sizeLevel: 2 },
    })
  })

  it('the auto-tag patterns are served to the owner', async () => {
    const res = await autoTags.GET(owner.request('/api/capture/auto-tags'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ patterns: expect.any(Array) })
  })
})
