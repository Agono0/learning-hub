/** Spec 26 DISC-004, DISC-005, DISC-039, DISC-072: cache lifetimes, refresh and conflicts. */
import { describe, expect, it } from 'vitest'

import {
  CACHE_TTL_CEILING_SECONDS,
  CACHE_TTL_FLOOR_SECONDS,
  GOODBYE_GRACE_MS,
  HOST_RECORD_TTL_SECONDS,
  OTHER_RECORD_TTL_SECONDS,
  SERVICE_TYPE,
} from '../src/discovery/constants'
import { RecordCache, clampTtlSeconds, defaultTtlSeconds, recordKey } from '../src/discovery/cache'
import type { DnsResourceRecord } from '../src/discovery/wire'

const ptr = (target: string, ttl = OTHER_RECORD_TTL_SECONDS): DnsResourceRecord => ({
  name: SERVICE_TYPE,
  ttl,
  data: { type: 'PTR', target },
})

const srv = (port: number): DnsResourceRecord => ({
  name: 'Kitchen._learninghub-sync._tcp.local.',
  ttl: HOST_RECORD_TTL_SECONDS,
  flush: true,
  data: { type: 'SRV', priority: 0, weight: 0, port, target: 'kitchen.local.' },
})

describe('record cache', () => {
  it('keeps host-tied records for 120 s and other records for 75 minutes', () => {
    expect(defaultTtlSeconds(srv(1))).toBe(HOST_RECORD_TTL_SECONDS)
    expect(defaultTtlSeconds(ptr('Kitchen._learninghub-sync._tcp.local.'))).toBe(
      OTHER_RECORD_TTL_SECONDS,
    )
  })

  it('clamps an absurd peer TTL into the accepted window', () => {
    expect(clampTtlSeconds(1)).toBe(CACHE_TTL_FLOOR_SECONDS)
    expect(clampTtlSeconds(999_999)).toBe(CACHE_TTL_CEILING_SECONDS)
    expect(clampTtlSeconds(Number.NaN)).toBe(CACHE_TTL_FLOOR_SECONDS)
  })

  it('is due for refresh at 80 percent of its TTL, not before', () => {
    const cache = new RecordCache()
    cache.apply([srv(41_237)], 0)
    expect(cache.dueForRefresh(95_999)).toEqual([])
    expect(cache.dueForRefresh(96_000)).toEqual([recordKey(srv(41_237))])
  })

  it('drops an expired record on sweep and keeps lastSeen only from live answers', () => {
    const cache = new RecordCache()
    cache.apply([srv(41_237)], 0)
    expect(cache.sweep(119_000)).toEqual([])
    expect(cache.sweep(120_000)).toEqual([recordKey(srv(41_237))])
    expect(cache.size).toBe(0)
  })

  it('honours a goodbye only after the one-second rescue window', () => {
    const cache = new RecordCache()
    cache.apply([ptr('Kitchen._learninghub-sync._tcp.local.')], 0)
    const applied = cache.apply([ptr('Kitchen._learninghub-sync._tcp.local.', 0)], 1000)
    expect(applied.goodbyes).toEqual([recordKey(ptr('Kitchen._learninghub-sync._tcp.local.'))])
    expect(cache.sweep(1000 + GOODBYE_GRACE_MS - 1)).toEqual([])
    expect(cache.sweep(1000 + GOODBYE_GRACE_MS)).toHaveLength(1)
  })

  it('treats identical rdata from another host as no conflict, because proxies are allowed', () => {
    const cache = new RecordCache()
    cache.apply([srv(41_237)], 0)
    const applied = cache.apply(
      [{ ...srv(41_237), name: 'Kitchen._learninghub-sync._tcp.local.' }],
      10,
    )
    expect(applied.conflicts).toEqual([])
    expect(applied.refreshed).toHaveLength(1)
  })

  it('marks two hosts disagreeing about one name ambiguous and refuses to auto-connect it', () => {
    const cache = new RecordCache()
    cache.apply([srv(41_237)], 0)
    const applied = cache.apply([srv(41_238)], 10)
    expect(applied.conflicts).toHaveLength(1)
    expect(applied.conflicts[0]?.kind).toBe('ambiguous')
    expect(cache.isAmbiguous(recordKey(srv(41_237)))).toBe(true)
  })

  it('flags a conflict on our own name separately, so the controller can rename', () => {
    const own = 'Kitchen._learninghub-sync._tcp.local.'
    const cache = new RecordCache(() => [own])
    cache.apply([srv(41_237)], 0)
    const applied = cache.apply([srv(41_239)], 10)
    expect(applied.conflicts[0]?.kind).toBe('own-name')
  })
})
