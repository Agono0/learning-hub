/**
 * Logs that must not hold secrets (ENC-1000, ENC-1001): five allowed fields, an extra value dropped
 * rather than written, a reveal line with no value, an error logged as a code and not its message,
 * a debug line with timing and state and nothing else, one hour on one device, and the review value
 * stated. The signature test is the `@ts-expect-error` below: a value cannot be passed at all.
 */
import { describe, expect, it } from 'vitest'
import {
  DEBUG_FIELDS,
  DEBUG_LOG_TTL_MINUTES,
  LOG_FIELDS,
  REDACTED_FIELDS,
  debugLine,
  errorCode,
  logLine,
  logPolicy,
  revealLogLine,
  urlIsLoggable,
} from '../src/vault/logs'

const base = {
  itemId: 'item-1',
  action: 'vault.open',
  actorId: 'user-1',
  at: '2026-11-30T07:00:00Z',
  resultCode: 'ok',
}

describe('a log line', () => {
  it('carries exactly the five fields', () => {
    expect(Object.keys(logLine(base)).sort()).toEqual([...LOG_FIELDS].sort())
    expect(LOG_FIELDS).toEqual(['itemId', 'action', 'actorId', 'at', 'resultCode'])
  })

  it('drops a value a caller passes by mistake', () => {
    const line = logLine({ ...base, value: 'the secret' } as typeof base)
    expect(Object.keys(line)).toHaveLength(5)
    expect(JSON.stringify(line)).not.toContain('the secret')
  })

  it('cannot take a free text field at all', () => {
    // @ts-expect-error the signature has no free text parameter, so a caller cannot pass one
    logLine({ ...base, note: 'the secret' })
  })

  it('logs a reveal with no value in it', () => {
    const line = revealLogLine({
      itemId: 'item-1',
      actorId: 'user-1',
      at: base.at,
      resultCode: 'ok',
    })
    expect(line.action).toBe('vault.reveal')
    expect(Object.keys(line)).toHaveLength(5)
    expect(JSON.stringify(line)).not.toContain('value')
  })
})

describe('errors and the debug log', () => {
  it('logs a service error as a code, never its message', () => {
    expect(errorCode({ code: 'vault_locked', message: 'body was {"secret":"x"}' })).toBe(
      'vault_locked',
    )
    expect(errorCode(new Error('body was {"secret":"x"}'))).toBe('unknown_error')
    expect(errorCode(null)).toBe('unknown_error')
  })

  it('adds only timing and state in a debug line', () => {
    const line = debugLine({ ...base, durationMs: 12.4, state: 'unlocking' })
    expect(Object.keys(line).sort()).toEqual([...LOG_FIELDS, ...DEBUG_FIELDS].sort())
    expect(line.durationMs).toBe(12)
  })

  it('lasts an hour and names the five fields on the screen', () => {
    expect(DEBUG_LOG_TTL_MINUTES).toBe(60)
    const policy = logPolicy()
    expect(policy.allowed.map((a) => a.field)).toEqual([...LOG_FIELDS])
    expect(policy.redacted.map((r) => r.field)).toEqual(REDACTED_FIELDS.map((r) => r.field))
    expect(policy.reviewKey).toBe('logs.review.value')
  })
})

describe('a URL on a log line', () => {
  it('is loggable without a query and refused with one', () => {
    expect(urlIsLoggable('/api/cards')).toBe(true)
    expect(urlIsLoggable('https://hub.example/vault/item-1')).toBe(true)
    expect(urlIsLoggable('/api/cards?tags=needle')).toBe(false)
    expect(urlIsLoggable('/api/vault?value=the-secret')).toBe(false)
  })

  it('is refused when it cannot be read as a URL at all', () => {
    expect(urlIsLoggable('http://[not a host')).toBe(false)
  })
})
