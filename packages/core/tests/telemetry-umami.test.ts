import { describe, expect, it } from 'vitest'
import { en as reviewText } from '../src/i18n/catalogs/lanes/l7-review-flow'
import {
  buildEvent,
  buildPageview,
  buildPerformance,
  eventData,
  normalizePath,
  umamiEndpoint,
  type UmamiContext,
  type UmamiEventName,
} from '../src/telemetry/umami'

const CONTEXT: UmamiContext = {
  host: 'https://stats.example.com',
  websiteId: '94db1cb1-74f4-4a40-ad6c-962362670409',
  hostname: 'app.example.com',
  language: 'ar',
  screen: '390x844',
}

describe('normalizePath', () => {
  it('drops the query and the hash, which is where a search term travels', () => {
    expect(normalizePath('/cards?q=diabetes&page=2#top')).toBe('/cards')
  })

  it('replaces id-shaped segments', () => {
    expect(normalizePath('/cards/123')).toBe('/cards/:id')
    expect(normalizePath('/cards/9f2a1b2c-1111-2222-3333-444455556666')).toBe('/cards/:id')
    expect(normalizePath('/sessions/0123456789abcdef0123')).toBe('/sessions/:id')
  })

  it('leaves ordinary segments alone and always returns something', () => {
    expect(normalizePath('/settings/privacy')).toBe('/settings/privacy')
    expect(normalizePath('')).toBe('/')
  })
})

describe('eventData', () => {
  it('rounds numbers to Umami precision and keeps booleans', () => {
    expect(eventData({ ratio: 0.123456, ok: true, kind: 'timer' })).toEqual({
      ratio: 0.1235,
      ok: true,
      kind: 'timer',
    })
  })

  it('truncates strings to the documented limit', () => {
    const long = 'x'.repeat(600)
    expect(String(eventData({ note: long }).note)).toHaveLength(500)
  })

  it('stops at fifty properties', () => {
    const data: Record<string, number> = {}
    for (let i = 0; i < 60; i++) data[`k${i}`] = i
    expect(Object.keys(eventData(data))).toHaveLength(50)
  })

  it('drops null, undefined and non-finite values instead of sending them', () => {
    expect(eventData({ a: null, b: undefined, c: Number.NaN, d: 1 })).toEqual({ d: 1 })
  })
})

describe('payloads', () => {
  it('a pageview is an event with no name', () => {
    const pageview = buildPageview(CONTEXT, '/dashboard?tab=1', reviewText['l7.review.dashboard'])
    expect(pageview.type).toBe('event')
    expect(pageview.payload.url).toBe('/dashboard')
    expect(pageview.payload.title).toBe(reviewText['l7.review.dashboard'])
    expect('name' in pageview.payload).toBe(false)
    expect(pageview.payload.website).toBe(CONTEXT.websiteId)
  })

  it('an event carries its name and typed data', () => {
    const event = buildEvent(CONTEXT, 'deck.created', '/ingest', { source: 'ingest', cards: 12 })
    expect(event?.payload.name).toBe('deck.created')
    expect(event?.payload.data).toEqual({ source: 'ingest', cards: 12 })
  })

  it('refuses a name that is not in the catalog', () => {
    const event = buildEvent(CONTEXT, 'made.up.event' as UmamiEventName, '/x')
    expect(event).toBeNull()
  })

  it('a performance payload needs at least one vital', () => {
    expect(buildPerformance(CONTEXT, '/', {})).toBeNull()
    const withLcp = buildPerformance(CONTEXT, '/', { lcp: 1234.567, cls: 0.05 })
    expect(withLcp?.type).toBe('performance')
    expect(withLcp?.payload.lcp).toBe(1234.57)
    expect('inp' in (withLcp?.payload ?? {})).toBe(false)
  })

  it('the endpoint is the host plus the documented path', () => {
    expect(umamiEndpoint('https://stats.example.com/')).toBe('https://stats.example.com/api/send')
  })
})
