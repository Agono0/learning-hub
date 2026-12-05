import { describe, expect, it } from 'vitest'
import { readGuardConfig } from '../src/platform-server/guard'
import {
  checkRequest,
  isLivenessProbe,
  sameOrigin,
  type GuardRequestLike,
} from '../src/platform-server/verdict'

const config = readGuardConfig({})

const request = (over: Partial<GuardRequestLike> = {}): GuardRequestLike => ({
  method: 'GET',
  url: '/decks',
  host: '127.0.0.1:3300',
  origin: null,
  secFetchSite: null,
  authorization: null,
  contentType: null,
  hasBody: false,
  ...over,
})

const write = (over: Partial<GuardRequestLike> = {}) =>
  request({ method: 'POST', hasBody: true, contentType: 'application/json', ...over })

describe('verdict ladder order (PLAT-1773)', () => {
  it('refuses a foreign host with 421 before it looks at the token', () => {
    const cfg = readGuardConfig({ LEARNING_HUB_API_TOKEN: 'tok' })
    expect(checkRequest(request({ host: 'attacker.test', authorization: null }), cfg)).toEqual({
      ok: false,
      status: 421,
      reason: 'host-not-allowed',
    })
  })

  it('serves GET /healthz without a token, but still refuses a foreign host on it', () => {
    const cfg = readGuardConfig({ LEARNING_HUB_API_TOKEN: 'tok' })
    expect(checkRequest(request({ url: '/healthz' }), cfg)).toEqual({ ok: true })
    expect(checkRequest(request({ url: '/healthz?x=1' }), cfg)).toEqual({ ok: true })
    expect(checkRequest(request({ url: '/healthz', host: 'attacker.test' }), cfg)).toMatchObject({
      status: 421,
    })
  })

  it('refuses every request when exposed with no token and no opt-out', () => {
    const cfg = { ...config, exposed: true }
    expect(checkRequest(request({ origin: 'http://127.0.0.1:3300' }), cfg)).toEqual({
      ok: false,
      status: 401,
      reason: 'token-not-configured',
    })
  })

  it('requires the token when one is configured', () => {
    const cfg = readGuardConfig({ LEARNING_HUB_API_TOKEN: 'tok' })
    expect(checkRequest(request({ authorization: 'Bearer nope' }), cfg)).toMatchObject({
      status: 401,
      reason: 'token-required',
    })
    expect(checkRequest(request({ authorization: 'Bearer tok' }), cfg)).toEqual({ ok: true })
  })

  it('answers 415 before 403 when a write is non-JSON and cross-site', () => {
    expect(
      checkRequest(write({ contentType: 'text/plain', secFetchSite: 'cross-site' }), config),
    ).toEqual({
      ok: false,
      status: 415,
      reason: 'json-required',
    })
  })

  it('refuses a cross-site write even when Origin was stripped', () => {
    expect(checkRequest(write({ secFetchSite: 'cross-site' }), config)).toEqual({
      ok: false,
      status: 403,
      reason: 'cross-site-write',
    })
  })

  it('accepts a write that declares JSON, including a +json type', () => {
    for (const contentType of [
      'application/json',
      'application/merge-patch+json',
      'application/json; charset=utf-8',
    ]) {
      expect(checkRequest(write({ contentType }), config)).toEqual({ ok: true })
    }
  })

  it('honours the any-content-type opt-out', () => {
    const cfg = readGuardConfig({ LEARNING_HUB_ALLOW_ANY_CONTENT_TYPE: '1' })
    expect(checkRequest(write({ contentType: 'text/plain' }), cfg)).toEqual({ ok: true })
  })
})

const allowed = readGuardConfig({ LEARNING_HUB_ALLOWED_HOSTS: 'hub.test' })

describe('origin rules (PLAT-1773)', () => {
  it('treats an absent origin as fine and a null origin as refused', () => {
    expect(checkRequest(request({ origin: null }), config)).toEqual({ ok: true })
    expect(checkRequest(request({ origin: 'null' }), config)).toEqual({
      ok: false,
      status: 403,
      reason: 'origin-null',
    })
  })

  it('accepts a same-origin write and fills in the port default', () => {
    expect(checkRequest(write({ origin: 'http://127.0.0.1:3300' }), config)).toEqual({ ok: true })
    expect(checkRequest(write({ host: 'hub.test', origin: 'http://hub.test' }), allowed)).toEqual({
      ok: true,
    })
  })

  it('does not treat an https origin as same-origin, which is the middleware rule', () => {
    // apps/server/src/guard.ts accepts only http: origins in sameOrigin, and only
    // ones with no userinfo, path, query or hash. An https origin to the same name
    // is therefore a cross-origin write unless it is allow-listed.
    expect(
      checkRequest(write({ host: 'hub.test:443', origin: 'https://hub.test' }), allowed),
    ).toEqual({ ok: false, status: 403, reason: 'cross-origin-write' })
    expect(
      checkRequest(
        write({ host: 'hub.test:443', origin: 'https://hub.test' }),
        readGuardConfig({
          LEARNING_HUB_ALLOWED_HOSTS: 'hub.test',
          LEARNING_HUB_ALLOWED_ORIGINS: 'https://hub.test',
        }),
      ),
    ).toEqual({ ok: true })
  })

  it('accepts the native shell origins and allow-listed origins', () => {
    expect(checkRequest(write({ origin: 'tauri://localhost' }), config)).toEqual({ ok: true })
    const cfg = readGuardConfig({ LEARNING_HUB_ALLOWED_ORIGINS: 'https://app.test' })
    expect(checkRequest(write({ origin: 'https://app.test' }), cfg)).toEqual({ ok: true })
  })

  it('accepts any extension id when none is configured, and only listed ids otherwise', () => {
    const ext = (id: string) => write({ origin: `chrome-extension://${id}` })
    expect(checkRequest(ext('abcdef'), config)).toEqual({ ok: true })
    const pinned = readGuardConfig({ LEARNING_HUB_EXTENSION_IDS: 'abcdef' })
    expect(checkRequest(ext('abcdef'), pinned)).toEqual({ ok: true })
    expect(checkRequest(ext('zzzzzz'), pinned)).toMatchObject({
      status: 403,
      reason: 'cross-origin-write',
    })
  })

  it('refuses an unlisted cross-origin write but allows an unlisted cross-origin read', () => {
    expect(checkRequest(write({ origin: 'https://elsewhere.test' }), config)).toEqual({
      ok: false,
      status: 403,
      reason: 'cross-origin-write',
    })
    expect(
      checkRequest(request({ method: 'GET', origin: 'https://elsewhere.test' }), config),
    ).toEqual({
      ok: true,
    })
  })
})

describe('origin and probe helpers (PLAT-1773)', () => {
  it('matches scheme, host and port, and rejects a different port or scheme', () => {
    const host = { hostname: '127.0.0.1', port: '3300' }
    expect(sameOrigin('http://127.0.0.1:3300', host)).toBe(true)
    expect(sameOrigin('http://127.0.0.1:3301', host)).toBe(false)
    expect(sameOrigin('chrome-extension://127.0.0.1:3300', host)).toBe(false)
    expect(sameOrigin('not a url', host)).toBe(false)
  })

  it('recognises both probes by exact method and path, ignoring query and fragment', () => {
    expect(isLivenessProbe({ method: 'GET', url: '/healthz' })).toBe(true)
    expect(isLivenessProbe({ method: 'GET', url: '/healthz#f' })).toBe(true)
    expect(isLivenessProbe({ method: 'GET', url: '/readyz' })).toBe(true)
    expect(isLivenessProbe({ method: 'GET', url: '/readyz?x=1' })).toBe(true)
    expect(isLivenessProbe({ method: 'POST', url: '/healthz' })).toBe(false)
    expect(isLivenessProbe({ method: 'POST', url: '/readyz' })).toBe(false)
    expect(isLivenessProbe({ method: 'GET', url: '/healthz/deeper' })).toBe(false)
    expect(isLivenessProbe({ method: 'GET', url: '/readyz/deeper' })).toBe(false)
  })

  it('serves /readyz without a token while /ready still needs one', () => {
    const cfg = readGuardConfig({ LEARNING_HUB_API_TOKEN: 'tok' })
    expect(checkRequest(request({ url: '/readyz' }), cfg)).toEqual({ ok: true })
    expect(checkRequest(request({ url: '/ready' }), cfg)).toMatchObject({
      status: 401,
      reason: 'token-required',
    })
  })
})
