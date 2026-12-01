/**
 * PLAT-1035 — the shared API envelope. The offset bounds, the default and the body cap are read
 * out of apps/web/src/lib/api.ts; the sanitization rule is checked against what the source sends.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_JSON_BODY_BYTES,
  TZ_OFFSET_DEFAULT,
  TZ_OFFSET_MAX,
  TZ_OFFSET_MIN,
  aiErrorEnvelope,
  aiNotConfiguredEnvelope,
  errorEnvelope,
  invalidBodyEnvelope,
  leaksProviderText,
  tzOffset,
} from '../src/platform-api-envelope'

const api = readFileSync(new URL('../../../apps/web/src/lib/api.ts', import.meta.url), 'utf8')

describe('the bounds are the shipped ones', () => {
  it('offset range and default', () => {
    expect(api).toContain('.min(-720)')
    expect(api).toContain('.max(840)')
    expect(TZ_OFFSET_MIN).toBe(-720)
    expect(TZ_OFFSET_MAX).toBe(840)
    expect(TZ_OFFSET_DEFAULT).toBe(0)
  })

  it('body cap', () => {
    expect(api).toContain('export const DEFAULT_JSON_BODY_BYTES = 1024 * 1024')
    expect(DEFAULT_JSON_BODY_BYTES).toBe(1024 * 1024)
  })
})

describe('a missing or bad offset behaves as UTC (rule 2)', () => {
  it('falls back to 0', () => {
    for (const raw of [null, undefined, '', 'abc', 'Infinity', '12.5', '-721', '841']) {
      expect(tzOffset(raw)).toBe(TZ_OFFSET_DEFAULT)
    }
  })

  it('passes a valid offset through, including both bounds', () => {
    expect(tzOffset('120')).toBe(120)
    expect(tzOffset('-300')).toBe(-300)
    expect(tzOffset(String(TZ_OFFSET_MIN))).toBe(TZ_OFFSET_MIN)
    expect(tzOffset(String(TZ_OFFSET_MAX))).toBe(TZ_OFFSET_MAX)
  })
})

describe('one envelope shape for every error class (rule 4)', () => {
  it('schema failures are 400 with the field paths', () => {
    const { status, body } = invalidBodyEnvelope(['topic'])
    expect(status).toBe(400)
    expect(body.error).toBe('Invalid request body')
    expect(body.detail).toEqual([{ path: 'topic' }])
  })

  it('a code is additive and never replaces the message', () => {
    expect(errorEnvelope('Nope', 'LOK-502')).toEqual({ ok: false, error: 'Nope', code: 'LOK-502' })
    expect(errorEnvelope('Nope')).toEqual({ ok: false, error: 'Nope' })
  })
})

describe('provider internals never reach the client (rule 3)', () => {
  it('the failure envelope carries the name, never the message', () => {
    const { status, body } = aiErrorEnvelope('APIError')
    expect(status).toBe(502)
    expect(body.error).toBe('AI request failed')
    expect(body.detail).toBe('APIError')
    expect(leaksProviderText(JSON.stringify(body))).toBe(false)
  })

  it('the shipped helper uses err.name and not the provider message', () => {
    const aiFn = /export function aiErrorResponse[\s\S]*?\n}/.exec(api)?.[0] ?? ''
    expect(aiFn).toContain("error: 'AI request failed'")
    expect(aiFn).toContain('err instanceof Error ? err.name : ')
    expect(aiFn).not.toContain('error: message')
  })

  it('the not-configured case keeps its 400 + needsSetup contract', () => {
    const { status, body } = aiNotConfiguredEnvelope()
    expect(status).toBe(400)
    expect(body.needsSetup).toBe(true)
  })

  it('recognizes text that would leak', () => {
    expect(leaksProviderText('sk-live-abcdefgh1234')).toBe(true)
    expect(leaksProviderText('https://api.provider.example/v1')).toBe(true)
    expect(leaksProviderText('APIError')).toBe(false)
  })
})
