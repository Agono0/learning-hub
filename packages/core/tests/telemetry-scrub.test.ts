/**
 * Telemetry and crash paths (ENC-164): a span is a name and a duration, a crash report's long base64
 * and known ids and titles are redacted, a vault analytics event is the action name alone, and the
 * quarterly sample flags exactly those three cases.
 */
import { describe, expect, it } from 'vitest'
import {
  CRASH_REDACTION_RULES,
  QUARTERLY_SAMPLE,
  redactCrashText,
  reviewSample,
  traceSpan,
  vaultAnalyticsEvent,
} from '../src/logging/scrub'

describe('the four paths', () => {
  it('covers item ids, titles and long base64 in the redaction list', () => {
    expect(CRASH_REDACTION_RULES.map((r) => r.field)).toEqual([
      'itemId',
      'title',
      'longBase64',
      'email',
      'queryUrl',
    ])
  })

  it('keeps a span to a name and a duration', () => {
    expect(Object.keys(traceSpan('vault.reveal', 12.6))).toEqual(['name', 'durationMs'])
    expect(traceSpan('vault.reveal', 12.6).durationMs).toBe(13)
  })

  it('sends an analytics event with the action and no item id', () => {
    expect(vaultAnalyticsEvent('vault.reveal')).toEqual({ action: 'vault.reveal' })
  })
})

describe('redaction', () => {
  it('replaces a long base64 run, a known id and a known title', () => {
    const long = 'A'.repeat(60)
    const text = `TypeError at item-abc123 while saving "Holiday plans" ${long}`
    const out = redactCrashText(text, { itemIds: ['item-abc123'], titles: ['Holiday plans'] })
    expect(out).not.toContain('item-abc123')
    expect(out).not.toContain('Holiday plans')
    expect(out).not.toContain(long)
    expect(out).toContain('[redacted:base64]')
    expect(out).toContain('TypeError at')
  })

  it('replaces an email address and a URL or path that carries a query', () => {
    const text =
      'at login someone@example.test then fetch https://api.example/v1/items?token=secret and /api/cards?tags=needle'
    const out = redactCrashText(text)
    expect(out).not.toContain('someone@example.test')
    expect(out).not.toContain('token=secret')
    expect(out).not.toContain('tags=needle')
    expect(out).toContain('[redacted:email]')
    expect(out).toContain('[redacted:url]')
    expect(out).toContain('at login')
  })

  it('leaves a frame with no content in it alone', () => {
    const frame = 'at open (vault.ts:41)'
    expect(redactCrashText(frame)).toBe(frame)
  })
})

describe('the quarterly review', () => {
  it('samples one trace, one crash report and fifty events', () => {
    expect(QUARTERLY_SAMPLE).toEqual({ traces: 1, crashReports: 1, analyticsEvents: 50 })
  })

  it('flags a payload in a span, a base64 run in a crash and a field in an event', () => {
    const clean = reviewSample({
      traces: [traceSpan('vault.open', 3)],
      crashReports: [redactCrashText('at foo (bar.ts:1)')],
      analyticsEvents: [vaultAnalyticsEvent('vault.open')],
    })
    expect(clean).toEqual([])
    const dirty = reviewSample({
      traces: [{ name: 'vault.open', durationMs: 3, payload: 'x' } as never],
      crashReports: ['body ' + 'B'.repeat(50)],
      analyticsEvents: [{ action: 'vault.open', itemId: 'item-1' } as never],
    })
    expect(dirty.map((f) => f.path)).toEqual(['trace', 'crash', 'analytics'])
  })
})
