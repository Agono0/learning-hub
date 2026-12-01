import { describe, expect, it } from 'vitest'
import {
  REDACTION_HIT_DEFECT_THRESHOLD,
  REDACTION_RULES,
  exportRedactsAgain,
  looksLikeToken,
  redactLine,
  redactionMarker,
  sessionHitVerdict,
} from '../src/vault/log-redact'

describe('ENC-461 redaction at the edge', () => {
  it('rule 5: every rule is listed once, with a test per rule', () => {
    expect(REDACTION_RULES.map((rule) => rule.id)).toEqual([
      'long_token',
      'base64_run',
      'email',
      'url_with_query',
    ])
  })

  it('rules 1 and 2: a long token is replaced by a marker that keeps its length', () => {
    const token = 'A'.repeat(40)
    const result = redactLine(`sent ${token} now`)
    expect(result.line).not.toContain(token)
    expect(result.line).toContain('[redacted:long_token:40]')
    expect(result.hits).toBe(1)
    expect(redactionMarker({ rule: 'long_token', length: 40 })).toBe('[redacted:long_token:40]')
  })

  it('rule 1: an email and a URL with a query are dropped', () => {
    const email = redactLine('contact someone@example.test about it')
    expect(email.line).not.toContain('someone@example.test')
    expect(email.line).toContain('[redacted:email:0]')
    const url = redactLine('open https://example.test/cb?token=abc123 and close')
    expect(url.line).not.toContain('token=abc123')
    expect(url.line).toContain('[redacted:url_with_query:0]')
  })

  it('rule 5: a duration in milliseconds is not treated as a token', () => {
    expect(looksLikeToken('1234ms')).toBe(false)
    expect(looksLikeToken('987654321')).toBe(false)
    const line = redactLine('took 1234ms')
    expect(line.line).toBe('took 1234ms')
    expect(line.hits).toBe(0)
  })

  it('rule 3: a value assembled from parts is caught after formatting', () => {
    const parts = ['a'.repeat(20), 'b'.repeat(20)].join('')
    const result = redactLine(`built ${parts}`)
    expect(result.line).not.toContain(parts)
    expect(result.hits).toBeGreaterThan(0)
  })

  it('rule 4: more than fifty hits in a session is a defect', () => {
    expect(REDACTION_HIT_DEFECT_THRESHOLD).toBe(50)
    expect(sessionHitVerdict({ hits: 50 }).defect).toBe(false)
    const verdict = sessionHitVerdict({ hits: 51 })
    expect(verdict.defect).toBe(true)
    expect(verdict.event).toBe('log.redaction.defect')
  })

  it('rule 6: the filter never throws and never returns an unfiltered line on error', () => {
    const result = redactLine('plain line with nothing to hide')
    expect(result.droppedOnError).toBe(false)
    expect(result.line).toBe('plain line with nothing to hide')
  })

  it('rule 6: a filter that throws drops the line instead of writing it unfiltered', () => {
    const hostile = Object.assign(new String('user@example.com'), {
      replace: () => {
        throw new Error('boom')
      },
    }) as unknown as string
    const result = redactLine(hostile)
    expect(result.line).toBeNull()
    expect(result.droppedOnError).toBe(true)
  })

  it('rule 7: the export path filters again with the same rules', () => {
    const again = exportRedactsAgain()
    expect(again.exportPathFilters).toBe(true)
    expect(again.usesTheSameRules).toBe(true)
  })
})
