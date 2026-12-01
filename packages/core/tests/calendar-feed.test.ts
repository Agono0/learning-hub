import { describe, expect, it } from 'vitest'
import {
  DEFAULT_FEED_REFRESH_MINUTES,
  EMPTY_FEED_STATE,
  FEED_LAYER_POLICY,
  feedAnalyticsLabel,
  feedStatus,
  recordRefresh,
  refreshDue,
  refreshInterval,
  unsupportedFeatures,
} from '../src/settings/calendar-feed'

const T0 = Date.parse('2026-12-01T10:00:00Z')
const min = (n: number) => n * 60_000

describe('calendar feed refresh (CAL-006)', () => {
  it('refreshes hourly by default and ignores a too-short saved value', () => {
    expect(DEFAULT_FEED_REFRESH_MINUTES).toBe(60)
    expect(refreshInterval(undefined)).toBe(60)
    expect(refreshInterval(5)).toBe(60)
    expect(refreshInterval('30')).toBe(60)
    expect(refreshInterval(30)).toBe(30)
    expect(refreshInterval(45.9)).toBe(45)
  })

  it('a feed never tried is due', () => {
    expect(refreshDue(EMPTY_FEED_STATE, T0, 60)).toBe(true)
  })

  it('is due once the interval has passed since the last attempt', () => {
    const s = recordRefresh(EMPTY_FEED_STATE, '2026-12-01T10:00:00Z', { ok: true })
    expect(refreshDue(s, T0 + min(59), 60)).toBe(false)
    expect(refreshDue(s, T0 + min(60), 60)).toBe(true)
  })

  it('a failure keeps the last success time and shows the error', () => {
    const ok = recordRefresh(EMPTY_FEED_STATE, '2026-12-01T10:00:00Z', { ok: true })
    const failed = recordRefresh(ok, '2026-12-01T11:00:00Z', { ok: false, error: 'HTTP 503' })
    expect(failed).toEqual({
      lastSuccessAt: '2026-12-01T10:00:00Z',
      lastAttemptAt: '2026-12-01T11:00:00Z',
      lastError: 'HTTP 503',
    })
    expect(feedStatus(failed, T0 + min(61), 60)).toBe('error')
  })

  it('the next success clears the error', () => {
    const failed = recordRefresh(EMPTY_FEED_STATE, '2026-12-01T10:00:00Z', {
      ok: false,
      error: 'x',
    })
    const ok = recordRefresh(failed, '2026-12-01T11:00:00Z', { ok: true })
    expect(ok.lastError).toBeNull()
    expect(feedStatus(ok, T0 + min(61), 60)).toBe('fresh')
  })

  it('reports never, fresh and stale', () => {
    expect(feedStatus(EMPTY_FEED_STATE, T0, 60)).toBe('never')
    const ok = recordRefresh(EMPTY_FEED_STATE, '2026-12-01T10:00:00Z', { ok: true })
    expect(feedStatus(ok, T0 + min(120), 60)).toBe('fresh')
    expect(feedStatus(ok, T0 + min(121), 60)).toBe('stale')
  })

  it('a bad saved time counts as due and stale', () => {
    const bad = { lastSuccessAt: 'nope', lastAttemptAt: 'nope', lastError: null }
    expect(refreshDue(bad, T0, 60)).toBe(true)
    expect(feedStatus(bad, T0, 60)).toBe('stale')
  })
})

describe('unsupported ICS features (CAL-006)', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'SUMMARY:Class',
    'ATTENDEE;CN=Sam;PARTSTAT=ACCEPTED:mailto:sam@example.com',
    'ATTENDEE:mailto:lee@example.com',
    'ATTACH;FMTTYPE=application/pdf:https://example.com/a.pdf',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  it('lists each feature found with its count', () => {
    expect(unsupportedFeatures(ics)).toEqual([
      { feature: 'attendee-responses', count: 2 },
      { feature: 'attachments', count: 1 },
      { feature: 'alarms', count: 1 },
    ])
  })

  it('lists nothing for a plain feed', () => {
    expect(
      unsupportedFeatures('BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Hi\nEND:VEVENT\nEND:VCALENDAR'),
    ).toEqual([])
  })

  it('does not match a feature name inside a value', () => {
    expect(unsupportedFeatures('DESCRIPTION:ATTENDEE list\nSUMMARY:ATTACH it')).toEqual([])
  })
})

describe('feed address is a secret (CAL-006)', () => {
  it('only the host reaches analytics', () => {
    expect(
      feedAnalyticsLabel('https://calendar.example.com/feeds/abc123/secret.ics?token=zzz'),
    ).toBe('calendar.example.com')
    expect(feedAnalyticsLabel('webcal://cal.example.org/u/9')).toBe('cal.example.org')
    expect(feedAnalyticsLabel('not a url')).toBe('unknown')
    expect(feedAnalyticsLabel('ftp://x.example.com/a')).toBe('unknown')
  })

  it('the label never contains the path or query', () => {
    const label = feedAnalyticsLabel('https://h.example.com/p/SECRET?k=SECRET2')
    expect(label).not.toContain('SECRET')
  })

  it('the layer is read-only and never copies into shared pages', () => {
    expect(FEED_LAYER_POLICY).toEqual({ readOnly: true, copyDetailsToSharedPages: false })
  })
})
