import { describe, expect, it, vi } from 'vitest'
import { scrubRoutePath, serverReporter } from '../src/telemetry/server'

const DSN = 'https://public@glitch.example.com/7'

function recorder() {
  const calls: Array<{ url: string; body: string; headers: Record<string, string> }> = []
  const fetchImpl = vi.fn(async (url: string, init?: { body?: unknown; headers?: unknown }) => {
    calls.push({
      url: String(url),
      body: String(init?.body ?? ''),
      headers: (init?.headers ?? {}) as Record<string, string>,
    })
    return new Response('{"id":"x"}', { status: 200 })
  })
  return { calls, fetchImpl }
}

describe('scrubRoutePath', () => {
  it('drops the query and the fragment and replaces id-shaped segments', () => {
    expect(scrubRoutePath('/api/decks/42/cards?token=abc#top')).toBe('/api/decks/:id/cards')
    expect(scrubRoutePath('/api/items/01HQ8Z3K4M5N6P7Q8R9S0T1V2W')).toBe('/api/items/:id')
    expect(scrubRoutePath('/api/me')).toBe('/api/me')
  })
})

describe('serverReporter', () => {
  it('sends nothing when no DSN is configured', () => {
    const { calls, fetchImpl } = recorder()
    const reporter = serverReporter({ env: {}, fetchImpl })
    expect(reporter.enabled).toBe(false)
    reporter.reportError({ error: new Error('boom'), route: '/api/x', method: 'GET' })
    expect(calls).toHaveLength(0)
  })

  it('sends nothing when TELEMETRY_OFF is set, even with a DSN', () => {
    const { calls, fetchImpl } = recorder()
    const reporter = serverReporter({ env: { GLITCHTIP_DSN: DSN, TELEMETRY_OFF: '1' }, fetchImpl })
    expect(reporter.enabled).toBe(false)
    reporter.reportError({ error: new Error('boom') })
    expect(calls).toHaveLength(0)
  })

  it('posts one node event to the store endpoint and carries no request content', () => {
    const { calls, fetchImpl } = recorder()
    const reporter = serverReporter({ env: { GLITCHTIP_DSN: DSN }, fetchImpl })
    const error = new Error('deck 42 failed for ghp_abcdefghijklmnopqrstuvwx')
    reporter.reportError({ error, route: '/api/decks/:id', method: 'POST', component: 'withRoute' })

    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toBe('https://glitch.example.com/api/7/store/')
    const body = JSON.parse(calls[0]?.body ?? '{}')
    expect(body.platform).toBe('node')
    expect(body.level).toBe('error')
    expect(body.tags.route).toBe('/api/decks/:id')
    expect(body.tags.method).toBe('POST')
    expect(body.tags.component).toBe('withRoute')
    expect(calls[0]?.body).not.toContain('ghp_abcdefghijklmnopqrstuvwx')
    expect(body).not.toHaveProperty('request')
    expect(body).not.toHaveProperty('user')
    expect(body).not.toHaveProperty('extra')
  })

  it('sends one report for a crash loop inside the dedupe window', () => {
    const { calls, fetchImpl } = recorder()
    let at = 1_000_000
    const reporter = serverReporter({
      env: { GLITCHTIP_DSN: DSN },
      fetchImpl,
      now: () => at,
    })
    const boom = () => new Error('same crash')
    reporter.reportError({ error: boom() })
    at += 1_000
    reporter.reportError({ error: boom() })
    expect(calls).toHaveLength(1)
    at += 61_000
    reporter.reportError({ error: boom() })
    expect(calls).toHaveLength(2)
  })

  it('sends no transaction at rate zero and one envelope at rate one', () => {
    const off = recorder()
    const offReporter = serverReporter({ env: { GLITCHTIP_DSN: DSN }, fetchImpl: off.fetchImpl })
    offReporter.recordTransaction({ route: '/api/x', method: 'GET', ms: 12, status: 200 })
    expect(off.calls).toHaveLength(0)

    const on = recorder()
    const onReporter = serverReporter({
      env: { GLITCHTIP_DSN: DSN, GLITCHTIP_TRACES_SAMPLE_RATE: '1' },
      fetchImpl: on.fetchImpl,
    })
    onReporter.recordTransaction({ route: '/api/x', method: 'GET', ms: 12, status: 200 })
    expect(on.calls).toHaveLength(1)
    expect(on.calls[0]?.url).toBe('https://glitch.example.com/api/7/envelope/')
    const lines = (on.calls[0]?.body ?? '').split('\n')
    expect(lines).toHaveLength(3)
    expect(JSON.parse(lines[2] ?? '{}').type).toBe('transaction')
  })

  it('never throws when the collector fails', () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('dns is down')
    })
    const reporter = serverReporter({ env: { GLITCHTIP_DSN: DSN }, fetchImpl })
    expect(() => reporter.reportError({ error: new Error('boom') })).not.toThrow()
  })
})
