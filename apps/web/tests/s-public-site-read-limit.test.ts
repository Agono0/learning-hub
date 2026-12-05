/**
 * The public site page is throttled before it looks anything up (issue #2391).
 *
 * Every other public surface in the slice counts the caller first (`/api/public/pages/[token]`
 * calls `allowRead`, `plain/search` calls `allowSearch`), but `GET /api/s/:publicId` read the site,
 * refreshed the search index and built the navigation with no limiter at all.
 *
 * The refusal is the same neutral 429 the published-pages route answers, and the count happens
 * before the lookup, so a probe cannot spend a live address's budget differently from a dead one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 's-read-limit-')), 'sites.db')

let H: typeof import('@/server/handlers/s/[publicId]/route')
let limits: typeof import('@/server/public-limits')

beforeAll(async () => {
  limits = await import('@/server/public-limits')
  H = await import('@/server/handlers/s/[publicId]/route')
})

const read = () => H.GET(new Request('http://localhost/api/s/no-such-site'))

describe('a public site read', () => {
  it('answers a site that does not exist with the neutral not-found', async () => {
    limits.resetPublicLimits()
    const res = await read()
    expect(res.status).toBe(404)
  })

  it('stops a caller who reads faster than the public limit', async () => {
    limits.resetPublicLimits()
    let last = await read()
    for (let i = 0; i < limits.PUBLIC_LIMITS.readsPerAddressPerMinute; i += 1) {
      last = await read()
    }
    expect(last.status).toBe(429)
    expect(last.headers.get('retry-after')).toBe('60')
    // The refusal says nothing about the address, like every other answer on this route.
    expect(await last.json()).toEqual({ error: 'too_many_requests' })
  })
})
