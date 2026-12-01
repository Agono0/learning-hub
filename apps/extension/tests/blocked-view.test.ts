import { describe, expect, it } from 'vitest'
import { buildBlockedView, formatEnd, pickLocale, pickReason } from '../src/blocked-view'

const NOW = Date.parse('2026-11-26T10:00:00.000Z')
const lock = (endsAt: string | null, active = true) => ({
  active,
  endsAt,
  domains: [],
  source: 'fallback-verified' as const,
})
const base = { appOrigin: 'https://app.example.org', now: NOW }

describe('blocked page view', () => {
  it('reads the reason and the language from the page address and browser', () => {
    expect(pickReason('?reason=settings')).toBe('settings')
    expect(pickReason('')).toBe('site')
    expect(pickReason('?reason=other')).toBe('site')
    expect(pickLocale('ar-EG')).toBe('ar')
    expect(pickLocale('en-US')).toBe('en')
    expect(pickLocale(undefined)).toBe('en')
  })

  it('shows the real end time and a return link on the configured origin', () => {
    const end = new Date(NOW + 90 * 60_000).toISOString()
    const v = buildBlockedView({ ...base, locale: 'en', reason: 'site', lock: lock(end) })
    expect(v.endsAtText).toBe(formatEnd(end, NOW, 'en'))
    expect(v.body).toContain(v.endsAtText as string)
    expect(v.href).toBe('https://app.example.org/focus')
    expect(v.href).not.toContain('localhost')
    expect(v.dir).toBe('ltr')
  })

  it('uses the settings wording for reason=settings', () => {
    const end = new Date(NOW + 60 * 60_000).toISOString()
    const v = buildBlockedView({ ...base, locale: 'en', reason: 'settings', lock: lock(end) })
    expect(v.title).toBe('Browser settings are closed for now')
    expect(v.body).toContain('Extensions and browser settings')
  })

  it('does not invent a time when no active lock is stored', () => {
    for (const l of [
      null,
      lock(null),
      lock(new Date(NOW - 1000).toISOString()),
      lock('x', false),
    ]) {
      const v = buildBlockedView({ ...base, locale: 'en', reason: 'site', lock: l })
      expect(v.endsAtText).toBeNull()
      expect(v.body).not.toContain('{time}')
      expect(v.body).not.toMatch(/until\s*\./)
    }
  })

  it('flips to Arabic and right-to-left with localized copy', () => {
    const end = new Date(NOW + 60 * 60_000).toISOString()
    const v = buildBlockedView({ ...base, locale: 'ar', reason: 'site', lock: lock(end) })
    expect(v.lang).toBe('ar')
    expect(v.dir).toBe('rtl')
    expect(v.title).toMatch(/[\u0600-\u06FF]/)
    expect(v.body).toContain(v.endsAtText as string)
  })

  it('keeps the focus-lock word list: no "commitment", no "future self"', () => {
    const end = new Date(NOW + 60 * 60_000).toISOString()
    for (const locale of ['en', 'ar'] as const) {
      for (const reason of ['site', 'settings'] as const) {
        const v = buildBlockedView({ ...base, locale, reason, lock: lock(end) })
        const all = [v.badge, v.title, v.body, v.button, v.footnote].join(' ')
        expect(all.toLowerCase()).not.toContain('commitment')
        expect(all.toLowerCase()).not.toContain('future self')
      }
    }
  })
})
