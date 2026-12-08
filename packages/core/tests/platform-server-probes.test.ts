/**
 * The platform server's rules, asked as questions (unit C6).
 *
 * Each test here is one question from the probe section of `/diagnostics/platform-server`, answered
 * by the rule that owns it: which route answers a path, whether a request is the unauthenticated
 * probe, why an origin is not same-origin, what happens to a failure, what a refused request gets
 * back, which push subscriptions are pruned, and what a managed-policy payload resolves to.
 *
 * The point of testing the composed answer rather than each module again is that the composition is
 * what a person reads: a row that says the wrong thing is a wrong screen even when every rule below
 * it is right.
 */
import { describe, expect, it } from 'vitest'

import {
  probeLiveness,
  probeOrigin,
  probePolicy,
  probePush,
  probeRetry,
  probeRoute,
  refusalRows,
} from '../src/platform-server/probes'
import type { RouteLike } from '../src/platform-server/routing'

const table: RouteLike[] = [
  { method: 'GET', path: '/api/cards' },
  { method: 'GET', match: (url) => /^\/api\/cards\/[^/]+$/.test(url.pathname) },
  { method: 'POST', path: '/api/cards' },
]

describe('which route answers this path', () => {
  it('names the literal route and its position for an exact path', () => {
    const answer = probeRoute(table, 'GET', '/api/cards')
    expect(answer).toEqual({
      kind: 'match',
      index: 0,
      method: 'GET',
      path: '/api/cards',
      pattern: false,
    })
  })

  it('falls to the pattern route for a path with an id, and says it matched by pattern', () => {
    const answer = probeRoute(table, 'GET', '/api/cards/card-42')
    expect(answer.kind).toBe('match')
    if (answer.kind !== 'match') throw new Error('expected a match')
    expect(answer.index).toBe(1)
    expect(answer.pattern).toBe(true)
  })

  it('answers a miss with the exact 404 line the server writes, and never the query', () => {
    const answer = probeRoute(table, 'GET', '/api/nope?token=secret')
    expect(answer).toEqual({ kind: 'miss', line: 'Not found: GET /api/nope' })
  })

  it('does not answer a path the table serves under another method', () => {
    const answer = probeRoute(table, 'DELETE', '/api/cards')
    expect(answer.kind).toBe('miss')
  })
})

describe('the request that answers without a token', () => {
  it('treats the liveness path as the probe with or without a query, and only on GET', () => {
    const { rows } = probeLiveness([
      { method: 'GET', url: '/healthz' },
      { method: 'GET', url: '/healthz?probe=1' },
      { method: 'POST', url: '/healthz' },
      { method: 'GET', url: '/health' },
    ])
    expect(rows.map((row) => row.isProbe)).toEqual([true, true, false, false])
    expect(rows[0]?.answers).toContain('{"ok":true}')
    expect(rows[3]?.answers).toContain('behind the token')
  })

  it('accepts only a body of exactly one key as the probe answer', () => {
    const { bodyChecks } = probeLiveness([])
    expect(bodyChecks.map((check) => check.exact)).toEqual([true, false])
  })
})

describe('why an origin is or is not same-origin', () => {
  it('accepts an http origin that names the host and port', () => {
    const answer = probeOrigin('http://localhost:3000', 'localhost:3000')
    expect(answer.sameOrigin).toBe(true)
    expect(answer.why).toEqual({ code: 'same' })
  })

  it('refuses an https origin, because the guard compares http origins only', () => {
    const answer = probeOrigin('https://hub.test', 'hub.test:443')
    expect(answer.sameOrigin).toBe(false)
    expect(answer.why).toEqual({ code: 'scheme', protocol: 'https:' })
  })

  it('refuses an origin carrying a path and says which part was wrong', () => {
    const answer = probeOrigin('http://hub.test/evil', 'hub.test:80')
    expect(answer.sameOrigin).toBe(false)
    expect(answer.why).toEqual({ code: 'path' })
  })

  it('refuses a different port and names both ports', () => {
    const answer = probeOrigin('http://hub.test:8080', 'hub.test:3000')
    expect(answer.sameOrigin).toBe(false)
    expect(answer.why).toEqual({ code: 'port', originPort: '8080', hostPort: '3000' })
  })

  it('refuses a string that is not a URL at all', () => {
    const answer = probeOrigin('not a url', 'hub.test:80')
    expect(answer.sameOrigin).toBe(false)
    expect(answer.why).toEqual({ code: 'notUrl' })
  })
})

describe('what happens to a failed delivery', () => {
  it('retries a 503 with the first policy delay and lists the whole schedule', () => {
    const answer = probeRetry(503)
    expect(answer.retryable).toBe(true)
    expect(answer.decision).toEqual({ kind: 'retry', status: 503, delayMs: 1000 })
    expect(answer.timeline.map((step) => step.delayMs)).toEqual([1000, 2000, 4000, 8000])
    expect(answer.totalWaitMs).toBe(15_000)
  })

  it('does not retry a 400 that is not 408 or 429, and says why', () => {
    const answer = probeRetry(400)
    expect(answer.retryable).toBe(false)
    expect(answer.decision).toEqual({ kind: 'give-up', status: 400, reason: 'not-retryable' })
  })

  it('treats 408 and 429 as worth another attempt', () => {
    expect(probeRetry(408).retryable).toBe(true)
    expect(probeRetry(429).retryable).toBe(true)
  })
})

describe('what a refused request gets back', () => {
  it('answers a body over the limit with 413 and the byte limit in the envelope', () => {
    const row = refusalRows(1024).find((entry) => entry.overLimit)
    expect(row?.status).toBe(413)
    expect(row?.envelope).toEqual({ error: 'Request body too large', detail: { maxBytes: 1024 } })
  })

  it('answers malformed JSON, a failed validation and bad query parameters with 400', () => {
    const rows = refusalRows()
    expect(rows.map((row) => row.status)).toEqual([413, 400, 400, 400])
    expect(rows[1]?.envelope).toEqual({ error: 'Request body must be valid JSON' })
    expect(rows[2]?.envelope).toEqual({
      error: 'Invalid request body',
      detail: [
        { path: 'cards.0.title', message: 'Required' },
        { path: 'dueAt', message: 'Invalid date' },
      ],
    })
    expect(rows[3]?.envelope).toEqual({ error: 'Invalid query parameters' })
  })
})

describe('a failed push subscription', () => {
  it('prunes only the endpoints the push service says are gone', () => {
    const rows = probePush([404, 410, 500, 429]).rows
    expect(rows.map((row) => row.action)).toEqual(['prune', 'prune', 'keep', 'keep'])
    expect(rows[2]?.reason).toContain('may pass')
  })

  it('sends only the keys it has, and reports a mixed run by its outcomes', () => {
    const answer = probePush()
    expect(Object.keys(answer.payload)).toEqual(['title', 'body'])
    expect(answer.mixedRun).toEqual({ sent: 1, pruned: 1, kept: 1, attempted: 3 })
    expect(answer.unconfigured).toEqual({ sent: 0, pruned: 0 })
  })
})

describe('what a managed-policy payload resolves to', () => {
  it('keeps the good values, rejects a value of the wrong type and drops an unknown key', () => {
    const answer = probePolicy()
    expect(answer.accepted).toEqual({ 'local-sync.disabled': true })
    expect(answer.rejected).toEqual(['export.disabled'])
    expect(answer.knownKeys).toContain('update.channel')
  })

  it('resolves a conflict to the more restrictive value and reports it', () => {
    const answer = probePolicy()
    expect(answer.conflict.value).toBe(true)
    expect(answer.conflict.conflict).toBe(true)
  })

  it('keeps existing data readable and makes no organization-bound call', () => {
    const answer = probePolicy()
    expect(answer.existingDataReadable).toBe(true)
    expect(answer.organizationEndpointAllowed).toBe(false)
    expect(answer.eventFields).toEqual(['key', 'action', 'at'])
  })
})
