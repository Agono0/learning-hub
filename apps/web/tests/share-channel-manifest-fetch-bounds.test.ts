/**
 * The join page asks the server to fetch a host the visitor names. The host policy already refuses
 * private, loopback and link-local addresses and re-validates every redirect hop; what a caller can
 * still do is spend the install's sockets on someone else's slow server. These pin the bounds that
 * stop that: a per-caller rate limit, an install-wide cap, and a ceiling on fetches in flight.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { checkHostUrl } from '@learning-hub/core/share-channels/host-policy'
import { allowManifestFetch, resetPublicLimits } from '@/server/public-limits'
import { ownerHeaders } from './helpers/principal'
import {
  MAX_CONCURRENT_MANIFEST_FETCHES,
  POST,
  manifestFetchSlotsInUse,
  tryAcquireManifestFetchSlot,
} from '@/server/handlers/share-channels/route'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'manifest-bounds-')), 'db.sqlite')

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const body = (hostBaseUrl: string) =>
  new Request('http://localhost/api/share-channels', {
    method: 'POST',
    headers: {
      ...ownerHeaders(),
      'content-type': 'application/json',
      host: 'localhost:3000',
    },
    body: JSON.stringify({ action: 'fetch-manifest', hostBaseUrl, channelId: 'chan-1' }),
  })

describe('the rate limit on outbound manifest fetches', () => {
  it('lets a caller through its minute and then refuses it', () => {
    resetPublicLimits()
    const now = Date.now()
    for (let i = 0; i < 30; i += 1) expect(allowManifestFetch('direct', now + i)).toBe(true)
    expect(allowManifestFetch('direct', now + 31)).toBe(false)
  })

  it('answers 429 rather than fetching once the caller is over the limit', async () => {
    resetPublicLimits()
    const now = Date.now()
    for (let i = 0; i < 30; i += 1) allowManifestFetch('direct', now)
    // The install has no proxy configured, so every caller shares the `direct` bucket.
    const res = await POST(body('https://peer.example.com'))
    expect(res.status).toBe(429)
    expect(await res.json()).toMatchObject({ code: 'manifest_fetch_rate_limited' })
  })
})

describe('the cap on fetches in flight', () => {
  it('hands out exactly MAX_CONCURRENT_MANIFEST_FETCHES slots and then refuses', () => {
    const releases = []
    for (let i = 0; i < MAX_CONCURRENT_MANIFEST_FETCHES; i += 1) {
      const release = tryAcquireManifestFetchSlot()
      expect(release).not.toBeNull()
      releases.push(release!)
    }
    expect(tryAcquireManifestFetchSlot()).toBeNull()
    expect(manifestFetchSlotsInUse()).toBe(MAX_CONCURRENT_MANIFEST_FETCHES)
    for (const release of releases) release()
    expect(manifestFetchSlotsInUse()).toBe(0)
    // Releasing twice must not hand a slot back twice.
    releases[0]!()
    expect(manifestFetchSlotsInUse()).toBe(0)
  })

  it('answers 503 instead of opening another connection when the cap is reached', async () => {
    resetPublicLimits()
    const releases = Array.from({ length: MAX_CONCURRENT_MANIFEST_FETCHES }, () =>
      tryAcquireManifestFetchSlot(),
    )
    try {
      const res = await POST(body('https://peer.example.com'))
      expect(res.status).toBe(503)
      expect(await res.json()).toMatchObject({ code: 'manifest_fetch_busy' })
    } finally {
      for (const release of releases) release?.()
    }
  })
})

describe('the slot is released whatever the fetch does', () => {
  it('releases its slot when the fetch throws, so four failures cannot wedge the install', async () => {
    resetPublicLimits()
    // No pinned fetch is registered in this process, so every one of these fails closed - which is
    // exactly the path that must not leak a slot: four leaks would answer 503 to everyone forever.
    for (let i = 0; i < MAX_CONCURRENT_MANIFEST_FETCHES; i += 1) {
      const res = await POST(body('https://peer.example.com'))
      expect(res.status).toBe(502)
    }
    expect(manifestFetchSlotsInUse()).toBe(0)
    // And the next request still gets a slot rather than a 503.
    const after = await POST(body('https://peer.example.com'))
    expect(after.status).toBe(502)
  })
})

describe('the host policy under the route (the documented boundary)', () => {
  it('allows a public host, which is the door the feature needs', () => {
    expect(checkHostUrl('https://peer.example.com').ok).toBe(true)
  })

  it('refuses the cloud metadata address', () => {
    expect(checkHostUrl('http://169.254.169.254/latest/meta-data/')).toMatchObject({ ok: false })
  })

  it('refuses loopback, a private range and an internal name', () => {
    expect(checkHostUrl('http://127.0.0.1:3000')).toMatchObject({ ok: false })
    expect(checkHostUrl('http://10.0.0.5')).toMatchObject({ ok: false })
    expect(checkHostUrl('https://db.internal')).toMatchObject({ ok: false })
  })
})
