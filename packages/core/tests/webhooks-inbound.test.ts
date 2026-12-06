/**
 * Inbound webhook verification (WHK-007): token shape, both schemes, the shared replay window,
 * and the machine codes a bad body or label gets.
 */
import { describe, expect, it } from 'vitest'
import { SIGNED_REQUEST_WINDOW_MS } from '../src/identity-crypto'
import { INVALID_JSON_MESSAGE } from '../src/platform-server/http'
import { signDelivery } from '../src/webhooks/sign'
import {
  createInboundRateTracker,
  generatePathToken,
  hashPathToken,
  InboundWebhookError,
  parseInboundBody,
  validateLabel,
  verifyInboundCall,
} from '../src/webhooks/inbound'

const NOW = 1_800_000_000_000

function sign(secret: string, body: string, ts: number) {
  return signDelivery({
    secret,
    keyId: '',
    body,
    host: 'hub.example',
    pathAndQuery: '/api/hooks/whin_abc',
    timestamp: ts,
  })
}

const base = {
  body: '{"a":1}',
  host: 'hub.example',
  pathAndQuery: '/api/hooks/whin_abc',
  now: NOW,
}

describe('path tokens', () => {
  it('generates prefixed, distinct tokens and hashes only', () => {
    const a = generatePathToken()
    const b = generatePathToken()
    expect(a).toMatch(/^whin_[A-Za-z0-9_-]{32}$/)
    expect(a).not.toBe(b)
    expect(hashPathToken(a)).toBe(hashPathToken(a))
    expect(hashPathToken(a)).not.toBe(a)
  })
})

describe('verifyInboundCall', () => {
  it('path scheme: the resolved token is the whole check', () => {
    expect(
      verifyInboundCall({
        scheme: 'path',
        secrets: [],
        timestampHeader: null,
        signatureHeader: null,
        ...base,
      }),
    ).toEqual({ ok: true })
  })

  it('signature scheme: a correctly signed call verifies', () => {
    const ts = String(NOW - 1000)
    expect(
      verifyInboundCall({
        scheme: 'signature',
        secrets: ['whsec_test'],
        timestampHeader: ts,
        signatureHeader: sign('whsec_test', base.body, NOW - 1000),
        ...base,
      }),
    ).toEqual({ ok: true })
  })

  it('refuses a replay outside the shared window', () => {
    const ts = NOW - SIGNED_REQUEST_WINDOW_MS - 1
    const res = verifyInboundCall({
      scheme: 'signature',
      secrets: ['whsec_test'],
      timestampHeader: String(ts),
      signatureHeader: sign('whsec_test', base.body, ts),
      ...base,
    })
    expect(res).toEqual({ ok: false, code: 'stale' })
  })

  it('refuses a signature over different bytes', () => {
    const ts = String(NOW)
    const res = verifyInboundCall({
      scheme: 'signature',
      secrets: ['whsec_test'],
      timestampHeader: ts,
      signatureHeader: sign('whsec_test', '{"a":2}', NOW),
      ...base,
    })
    expect(res).toEqual({ ok: false, code: 'bad_signature' })
  })

  it('refuses missing signature headers without reading the body', () => {
    expect(
      verifyInboundCall({
        scheme: 'signature',
        secrets: ['whsec_test'],
        timestampHeader: null,
        signatureHeader: null,
        ...base,
      }),
    ).toEqual({ ok: false, code: 'bad_signature' })
  })
})

describe('parseInboundBody', () => {
  it('parses any JSON value', () => {
    expect(parseInboundBody('{"a":1}')).toEqual({ a: 1 })
    expect(parseInboundBody('[1,2]')).toEqual([1, 2])
  })

  it('a malformed body is a machine code, never a parse stack', () => {
    try {
      parseInboundBody('{nope')
      expect.unreachable()
    } catch (err) {
      expect(err).toBeInstanceOf(InboundWebhookError)
      expect((err as InboundWebhookError).code).toBe('bad_json')
      // The message a sender sees comes from the constant the HTTP envelope publishes, so this
      // asserts the string that is actually sent rather than the constant's own literal.
      expect((err as InboundWebhookError).message).toBe(INVALID_JSON_MESSAGE)
      expect(String(err)).not.toContain('SyntaxError')
    }
  })
})

describe('validateLabel', () => {
  it('trims and refuses an empty label', () => {
    expect(validateLabel('  Builds  ')).toBe('Builds')
    expect(() => validateLabel('   ')).toThrowError(
      expect.objectContaining({ code: 'label_empty' }) as Error,
    )
  })
})

describe('inbound rate limits', () => {
  it('refuses past the per-token limit and keeps other tokens separate', () => {
    const tracker = createInboundRateTracker({ perTokenPerMinute: 2, overallPerMinute: 10 })
    const now = 1_800_000_000_000
    expect(tracker.check('token-a', now)).toBe('allow')
    expect(tracker.check('token-a', now)).toBe('allow')
    expect(tracker.check('token-a', now)).toBe('refuse')
    expect(tracker.check('token-b', now)).toBe('allow')
  })

  it('refuses past the overall limit even when every call uses a different token', () => {
    const tracker = createInboundRateTracker({ perTokenPerMinute: 5, overallPerMinute: 2 })
    const now = 1_800_000_000_000
    expect(tracker.check('token-a', now)).toBe('allow')
    expect(tracker.check('token-b', now)).toBe('allow')
    expect(tracker.check('token-c', now)).toBe('refuse')
  })

  it('forgets calls older than the minute', () => {
    const tracker = createInboundRateTracker({ perTokenPerMinute: 1, overallPerMinute: 10 })
    expect(tracker.check('token-a', 0)).toBe('allow')
    expect(tracker.check('token-a', 30_000)).toBe('refuse')
    expect(tracker.check('token-a', 61_000)).toBe('allow')
  })

  it('does not hold a key for every distinct token a caller sends', () => {
    const tracker = createInboundRateTracker({ perTokenPerMinute: 5, overallPerMinute: 1_000_000 })
    // 3,000 random tokens inside one minute: all inside their window, so all are held.
    for (let i = 0; i < 3_000; i += 1) tracker.check(`random-${i}`, i)
    expect(tracker.size()).toBeGreaterThan(1_024)
    // A minute later the next call sweeps every key whose window has emptied.
    expect(tracker.check('real-token', 3_000 + 61_000)).toBe('allow')
    expect(tracker.size()).toBe(1)
  })

  it('keeps a live key exact while it sweeps the dead ones', () => {
    const tracker = createInboundRateTracker({ perTokenPerMinute: 2, overallPerMinute: 1_000_000 })
    expect(tracker.check('real-token', 0)).toBe('allow')
    expect(tracker.check('real-token', 1)).toBe('allow')
    for (let i = 0; i < 2_000; i += 1) tracker.check(`random-${i}`, 10)
    expect(tracker.check('real-token', 20)).toBe('refuse')
  })

  it('a refused call does not extend the window', () => {
    const tracker = createInboundRateTracker({ perTokenPerMinute: 1, overallPerMinute: 10 })
    expect(tracker.check('token-a', 0)).toBe('allow')
    for (let t = 1; t < 60; t += 1) expect(tracker.check('token-a', t * 1000)).toBe('refuse')
    expect(tracker.check('token-a', 60_001)).toBe('allow')
  })
})
