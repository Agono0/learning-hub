/**
 * The two capture reads that still answered without a caller.
 *
 * `/api/capture/review` returns the twenty oldest unfiled captures, and `/api/capture/usage`
 * returns the counters the limit banner is built from. Both read the person's own inbox, and both
 * answered through `withRoute` with no session read at all, while every sibling in the feature
 * (`auto-tags`, `remove-tag`) and the card and page surfaces call `requirePrincipal`.
 *
 * The refusal half is first, then the same calls with the owner's session, so the test says the
 * gate is the identity and not the route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-reads-')), 'api.db')

const ORIGIN = 'http://localhost:3000'
const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

let review: typeof import('@/server/handlers/capture/review/route')
let usage: typeof import('@/server/handlers/capture/usage/route')
let owner: TestOwner

const dayStart = encodeURIComponent(new Date().toISOString())

beforeAll(async () => {
  await import('@learning-hub/db').then((m) => m.initDb({ path: process.env.LEARNING_HUB_DB }))
  review = await import('@/server/handlers/capture/review/route')
  usage = await import('@/server/handlers/capture/usage/route')
  owner = await makeTestOwner({ origin: ORIGIN })
})

/** A request with no cookie, no bearer key and no in-process mark. */
const anon = (path: string) => new Request(new URL(path, ORIGIN), { headers: HEADERS })

describe('an unverified caller', () => {
  it('does not get the unfiled review list', async () => {
    const res = await review.GET(anon('/api/capture/review'))
    expect(res.status).toBe(401)
    expect(await res.json()).toMatchObject({ code: 'auth_required' })
  })

  it('does not get the usage counters', async () => {
    const res = await usage.GET(anon(`/api/capture/usage?dayStart=${dayStart}`))
    expect(res.status).toBe(401)
    expect(await res.json()).toMatchObject({ code: 'auth_required' })
  })
})

describe("the owner's own screens", () => {
  it('still get the review list', async () => {
    const res = await review.GET(owner.request('/api/capture/review'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ listMax: expect.any(Number) })
  })

  it('still get the usage counters', async () => {
    const res = await usage.GET(owner.request(`/api/capture/usage?dayStart=${dayStart}`))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ limits: expect.any(Object) })
  })
})
