import { describe, expect, it } from 'vitest'
import { dayKey } from '../src/streaks'
import {
  KNOWN_ERROR_STATUSES,
  UNWRAPPED_ROUTES,
  UNWRAPPED_ROUTE_REASON,
  envelope,
  isServerOnly,
  isUnwrappedRoute,
  offsetMinutesForZone,
  statusForError,
  unknownErrorDetail,
  validationStatus,
} from '../src/platform-api-envelope'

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
