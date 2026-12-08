import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dayKey } from '../src/streaks'
import {
  DEFAULT_JSON_BODY_BYTES,
  KNOWN_ERROR_STATUSES,
  TZ_OFFSET_DEFAULT,
  TZ_OFFSET_MAX,
  TZ_OFFSET_MIN,
  UNWRAPPED_ROUTES,
  UNWRAPPED_ROUTE_REASON,
  aiErrorEnvelope,
  aiNotConfiguredEnvelope,
  envelope,
  errorEnvelope,
  invalidBodyEnvelope,
  isServerOnly,
  isUnwrappedRoute,
  leaksProviderText,
  offsetMinutesForZone,
  statusForError,
  tzOffset,
  tzOffsetQueryValueSchema,
  tzOffsetValueSchema,
  unknownErrorDetail,
  utcOffsetValueSchema,
  validationStatus,
} from '../src/platform-api-envelope'

const api = readFileSync(new URL('../../../apps/web/src/lib/api.ts', import.meta.url), 'utf8')

describe('route envelope (PLAT-984)', () => {
  it('answers with one envelope shape (rule 1, acceptance 1)', () => {
    expect(envelope('Not found')).toEqual({ error: 'Not found' })
    expect(envelope('Bad body', { field: 'title' })).toEqual({
      error: 'Bad body',
      detail: { field: 'title' },
    })
  })

  it('keeps the image route as the only unwrapped one (rule 3, acceptance 2)', () => {
    expect(UNWRAPPED_ROUTES).toEqual(['/api/images/[id]'])
    expect(isUnwrappedRoute('/api/images/[id]')).toBe(true)
    expect(isUnwrappedRoute('/api/decks')).toBe(false)
    expect(UNWRAPPED_ROUTE_REASON).toContain('TD-08')
  })

  it('maps known errors to their status and everything else to 500 (rules 4, 6)', () => {
    expect(statusForError('CardNotFoundError')).toBe(404)
    expect(statusForError('ValidationError')).toBe(400)
    expect(statusForError('AIUnavailableError')).toBe(400)
    expect(statusForError('TypeError')).toBe(500)
    expect(validationStatus()).toBe(400)
    expect(unknownErrorDetail()).toBeUndefined()
    expect(Object.keys(KNOWN_ERROR_STATUSES)).toHaveLength(3)
    expect(isServerOnly()).toBe(true)
  })

  it('turns a UTC+2 client offset into -120 and buckets like core dayKey (rule 5, acceptance 3)', () => {
    const offset = offsetMinutesForZone(2)
    expect(offset).toBe(-120)
    const instant = new Date('2026-12-01T22:30:00.000Z')
    expect(dayKey(instant, offset)).toBe('2026-12-02')
    expect(dayKey(instant, 0)).toBe('2026-12-01')
    expect(offsetMinutesForZone(0)).toBe(0)
    expect(offsetMinutesForZone(-5)).toBe(300)
  })
})

describe('the bounds are the shipped ones', () => {
  it('offset range and default', () => {
    // The web app composes the shared schemas instead of writing a window of its own.
    expect(api).toContain('tzOffsetValueSchema')
    expect(api).toContain('tzOffsetQueryValueSchema')
    // A substring anywhere in the file is satisfied by a stale line two functions down, which is
    // exactly how the inverted window survived: assert the inverted literals are gone from it.
    expect(api).not.toContain('.min(-720)')
    expect(api).not.toContain('.max(840)')
    expect(TZ_OFFSET_MIN).toBe(-840)
    expect(TZ_OFFSET_MAX).toBe(720)
    expect(TZ_OFFSET_DEFAULT).toBe(0)
  })

  it('body cap', () => {
    expect(api).toContain('export const DEFAULT_JSON_BODY_BYTES = 1024 * 1024')
    expect(DEFAULT_JSON_BODY_BYTES).toBe(1024 * 1024)
  })
})

describe('a missing or bad offset behaves as UTC (rule 2)', () => {
  it('falls back to 0', () => {
    for (const raw of [null, undefined, '', 'abc', 'Infinity', '12.5', '-841', '721']) {
      expect(tzOffset(raw)).toBe(TZ_OFFSET_DEFAULT)
    }
  })

  it('passes a valid offset through, including both bounds', () => {
    expect(tzOffset('120')).toBe(120)
    expect(tzOffset('-300')).toBe(-300)
    expect(tzOffset(String(TZ_OFFSET_MIN))).toBe(TZ_OFFSET_MIN)
    expect(tzOffset(String(TZ_OFFSET_MAX))).toBe(TZ_OFFSET_MAX)
  })

  it('accepts the zones the old window rejected (#3142)', () => {
    // UTC+13 (New Zealand in summer, Tonga, Samoa) and UTC+14 (Kiribati), then UTC-12.
    expect(tzOffset('-780')).toBe(-780)
    expect(tzOffset('-840')).toBe(-840)
    expect(tzOffset('720')).toBe(720)
    // And the value the old window wrongly admitted: UTC-14 does not exist.
    expect(tzOffset('840')).toBe(TZ_OFFSET_DEFAULT)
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

describe('one window, composed everywhere (#3142)', () => {
  it('the getTimezoneOffset window accepts every real zone and nothing past them', () => {
    for (const value of [-840, -780, -720, -120, 0, 300, 720]) {
      expect({ value, ok: tzOffsetValueSchema.safeParse(value).success }).toEqual({
        value,
        ok: true,
      })
    }
    for (const value of [-841, 721, 840, -900, 30.5]) {
      expect({ value, ok: tzOffsetValueSchema.safeParse(value).success }).toEqual({
        value,
        ok: false,
      })
    }
  })

  it('the query variant reads plain decimal text through the same window', () => {
    expect(tzOffsetQueryValueSchema.parse('-780')).toBe(-780)
    expect(tzOffsetQueryValueSchema.parse('-840')).toBe(-840)
    expect(tzOffsetQueryValueSchema.parse('720')).toBe(720)
    expect(tzOffsetQueryValueSchema.safeParse('840').success).toBe(false)
  })

  it('the east-positive window is a different window, stated separately', () => {
    expect(utcOffsetValueSchema.safeParse(840).success).toBe(true)
    expect(utcOffsetValueSchema.safeParse(-720).success).toBe(true)
    expect(utcOffsetValueSchema.safeParse(-780).success).toBe(false)
    expect(utcOffsetValueSchema.safeParse(900).success).toBe(false)
  })

  it('no surface declares a window of its own any more', () => {
    const root = new URL('../../../', import.meta.url)
    const files = [
      'apps/web/src/lib/api.ts',
      'apps/web/src/server/handlers/review/route.ts',
      'apps/web/src/server/handlers/context-variability/route.ts',
      'apps/web/src/server/handlers/admin/audit-export/route.ts',
      'apps/web/src/server/handlers/cognitive/difficulty-audit/route.ts',
      'apps/server/src/routes/habits.ts',
      'apps/server/src/routes/cognitive.ts',
      'apps/mcp/src/tools/insights.ts',
      'apps/mcp/src/tools/cognitive.ts',
      'apps/mcp/src/tools/context-variability.ts',
    ]
    for (const file of files) {
      const text = readFileSync(new URL(file, root), 'utf8')
      expect({ file, inverted: /\.min\(-720\)|\.max\(840\)|\.min\(-840\)/.test(text) }).toEqual({
        file,
        inverted: false,
      })
    }
  })
})
