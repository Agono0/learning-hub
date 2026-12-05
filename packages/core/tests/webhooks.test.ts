import { describe, expect, it } from 'vitest'
import {
  AUTO_DISABLE,
  ROTATION_OVERLAP_MS,
  WebhookError,
  activeSecrets,
  buildBody,
  deliveryHeaders,
  deliveryKey,
  flagForCleanup,
  generateSecret,
  isDeliverySuccess,
  nextAttemptDelayMs,
  recordDelivery,
  redirectAllowed,
  reenable,
  replayPreview,
  rotateSecret,
  signDelivery,
  validateEndpointUrl,
  validateSubscription,
  verifyDelivery,
  WEBHOOK_MAX_ATTEMPTS,
} from '../src/webhooks'

const base = {
  secret: 'whsec_test',
  keyId: 'k_1',
  body: '{"a":1}',
  host: 'hooks.example.com',
  pathAndQuery: '/in',
  timestamp: 1_700_000_000_000,
}

describe('endpoint URL and subscription', () => {
  it('refuses http, userinfo, private hosts and our own host', () => {
    expect(() => validateEndpointUrl('http://hooks.example.com/x')).toThrow(WebhookError)
    expect(() => validateEndpointUrl('https://u:p@hooks.example.com/x')).toThrow(/credentials/)
    expect(() => validateEndpointUrl('https://10.0.0.5/x')).toThrow(/refused/)
    expect(() =>
      validateEndpointUrl('https://app.example.com/x', { ownHosts: ['app.example.com'] }),
    ).toThrow(/this workspace/)
    expect(validateEndpointUrl('https://hooks.example.com/x').hostname).toBe('hooks.example.com')
  })
  it('allows loopback http only when the owner opts in', () => {
    expect(() => validateEndpointUrl('http://localhost:9000/x')).toThrow()
    expect(validateEndpointUrl('http://localhost:9000/x', { allowLoopback: true }).port).toBe(
      '9000',
    )
  })
  it('refuses unknown and excluded events, dedupes', () => {
    expect(() => validateSubscription(['nope'])).toThrow(/Unknown/)
    expect(() => validateSubscription(['billing.invoice'])).toThrow(/never sent/)
    expect(() => validateSubscription([])).toThrow(/at least one/)
    expect(validateSubscription(['goal.completed', 'goal.completed'])).toEqual(['goal.completed'])
  })
})

describe('secrets', () => {
  it('generates prefixed distinct secrets', () => {
    const a = generateSecret()
    expect(a.startsWith('whsec_')).toBe(true)
    expect(a).not.toBe(generateSecret())
  })
  it('keeps both secrets valid for the overlap window only', () => {
    const slots = rotateSecret({ secret: 'old' }, 1000, 'new')
    expect(activeSecrets(slots, 2000)).toEqual(['new', 'old'])
    expect(activeSecrets(slots, 1000 + ROTATION_OVERLAP_MS)).toEqual(['new'])
  })
})

describe('signing', () => {
  it('is deterministic and verifies', () => {
    const sig = signDelivery(base)
    expect(sig).toBe(signDelivery(base))
    expect(sig).toMatch(/^[0-9a-f]{64}$/)
    const ok = verifyDelivery({
      secrets: ['whsec_test'],
      body: base.body,
      host: base.host,
      pathAndQuery: base.pathAndQuery,
      timestampHeader: String(base.timestamp),
      signatureHeader: sig,
      now: base.timestamp + 1000,
    })
    expect(ok).toEqual({ ok: true })
  })
  it('rejects tamper, stale, wrong secret and bad timestamp', () => {
    const sig = signDelivery(base)
    const args = {
      secrets: ['whsec_test'],
      body: base.body,
      host: base.host,
      pathAndQuery: base.pathAndQuery,
      timestampHeader: String(base.timestamp),
      signatureHeader: sig,
      now: base.timestamp,
    }
    expect(verifyDelivery({ ...args, body: '{"a":2}' })).toEqual({
      ok: false,
      reason: 'bad-signature',
    })
    expect(verifyDelivery({ ...args, now: base.timestamp + 6 * 60_000 })).toEqual({
      ok: false,
      reason: 'stale',
    })
    expect(verifyDelivery({ ...args, secrets: ['other'] })).toEqual({
      ok: false,
      reason: 'bad-signature',
    })
    expect(verifyDelivery({ ...args, timestampHeader: 'x' })).toEqual({
      ok: false,
      reason: 'bad-timestamp',
    })
  })
  it('accepts the previous secret during rotation', () => {
    const sig = signDelivery({ ...base, secret: 'old' })
    const r = verifyDelivery({
      secrets: ['new', 'old'],
      body: base.body,
      host: base.host,
      pathAndQuery: base.pathAndQuery,
      timestampHeader: String(base.timestamp),
      signatureHeader: sig,
      now: base.timestamp,
    })
    expect(r.ok).toBe(true)
  })
  it('headers carry key id and ids but never the secret', () => {
    const h = deliveryHeaders(base, { deliveryId: 'd1', eventId: 'e1' })
    expect(h['x-lh-key']).toBe('k_1')
    expect(JSON.stringify(h)).not.toContain('whsec_test')
  })
})

describe('delivery', () => {
  it('classifies status and backs off for 8 attempts', () => {
    expect(isDeliverySuccess(204)).toBe(true)
    expect(isDeliverySuccess(301)).toBe(false)
    expect(isDeliverySuccess(undefined)).toBe(false)
    expect(WEBHOOK_MAX_ATTEMPTS).toBe(8)
    expect(nextAttemptDelayMs(1)).toBe(0)
    expect(nextAttemptDelayMs(2, () => 0.5)).toBe(30000)
    expect(nextAttemptDelayMs(9)).toBeNull()
  })
  it('trims an oversized payload with a fetch link', () => {
    const env = {
      id: 'e',
      type: 'goal.completed',
      workspaceId: 'w',
      createdAt: 1,
      data: { big: 'x'.repeat(500) },
    }
    const small = buildBody(env, '/api/v1/events/e', 100)
    expect(small.trimmed).toBe(true)
    expect(small.body).toContain('/api/v1/events/e')
    expect(buildBody(env, '/x').trimmed).toBe(false)
  })
  it('keys deliveries per endpoint and event', () => {
    expect(deliveryKey('a', 'e')).toBe(deliveryKey('a', 'e'))
    expect(deliveryKey('a', 'e')).not.toBe(deliveryKey('b', 'e'))
  })
  it('only follows same-origin redirects within the cap', () => {
    const a = new URL('https://h.example.com/a')
    expect(redirectAllowed(a, new URL('https://h.example.com/b'), 0)).toBe(true)
    expect(redirectAllowed(a, new URL('https://evil.example.com/b'), 0)).toBe(false)
    expect(redirectAllowed(a, new URL('https://h.example.com/b'), 3)).toBe(false)
  })
})

describe('lifecycle', () => {
  it('disables at the threshold once and ignores test deliveries', () => {
    let s = { failureCount: 0 } as ReturnType<typeof reenable> & { failureCount: number }
    let disabledCount = 0
    for (let i = 0; i < AUTO_DISABLE.consecutiveFailures + 3; i++) {
      const r = recordDelivery(s, { ok: false, now: i * 1000 })
      s = r.state as typeof s
      if (r.justDisabled) disabledCount++
    }
    expect(disabledCount).toBe(1)
    expect(s.disabledAt).toBeDefined()
    const t = recordDelivery({ failureCount: 5 }, { ok: false, test: true, now: 1 })
    expect(t.state.failureCount).toBe(5)
  })
  it('a success resets the counter; a lower owner threshold disables sooner', () => {
    const r1 = recordDelivery({ failureCount: 4 }, { ok: true, now: 1 })
    expect(r1.state.failureCount).toBe(0)
    const r2 = recordDelivery({ failureCount: 2, threshold: 3 }, { ok: false, now: 1 })
    expect(r2.justDisabled).toBe(true)
  })
  it('disables after a full day of failures even under the count', () => {
    const r = recordDelivery(
      { failureCount: 2, failingSince: 0 },
      { ok: false, now: 24 * 3_600_000 },
    )
    expect(r.justDisabled).toBe(true)
  })
  it('re-enable clears state, replay previews, cleanup flags after 30 days', () => {
    expect(reenable({ failureCount: 9, disabledAt: 1, threshold: 5 })).toEqual({
      threshold: 5,
      failureCount: 0,
    })
    expect(replayPreview([5, 1, 9], 2)).toEqual({ count: 2, from: 5, to: 9 })
    expect(replayPreview([], 0)).toEqual({ count: 0, from: null, to: null })
    expect(flagForCleanup({ failureCount: 20, disabledAt: 0 }, 31 * 86_400_000)).toBe(true)
    expect(flagForCleanup({ failureCount: 0 }, 99e12)).toBe(false)
  })
})
