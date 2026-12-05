import { describe, expect, it } from 'vitest'
import {
  COLLAB_ERRORS,
  COLLAB_ERROR_CODES,
  actionFor,
  collabError,
  errorFromServer,
  isCollabErrorCode,
  isTerminal,
} from '../src/collaborative/errors'

describe('collab error map', () => {
  it('has an entry for every code with both sentences and an action', () => {
    for (const code of COLLAB_ERROR_CODES) {
      const spec = COLLAB_ERRORS[code]
      expect(spec.code).toBe(code)
      expect(spec.en.length).toBeGreaterThan(0)
      expect(spec.ar.length).toBeGreaterThan(0)
      expect(spec.action.length).toBeGreaterThan(0)
      expect(spec.keepsQueue).toBe(true)
    }
  })

  it('keeps codes in English and sentences in both languages', () => {
    for (const code of COLLAB_ERROR_CODES) {
      expect(code).toMatch(/^[a-z_]+$/)
      expect(COLLAB_ERRORS[code].ar).not.toBe(COLLAB_ERRORS[code].en)
    }
  })

  it('falls back to server_unavailable for an unknown code', () => {
    expect(collabError('not_a_code').code).toBe('server_unavailable')
  })

  it('recognises known codes', () => {
    expect(isCollabErrorCode('page_forbidden')).toBe(true)
    expect(isCollabErrorCode('nope')).toBe(false)
  })

  it('maps page_archived to open-read-only-copy', () => {
    expect(actionFor('page_archived')).toBe('open-read-only-copy')
  })

  it('marks terminal codes', () => {
    expect(isTerminal('page_forbidden')).toBe(true)
    expect(isTerminal('page_archived')).toBe(true)
    expect(isTerminal('offline_queue_full')).toBe(true)
    expect(isTerminal('slow_down')).toBe(false)
    expect(isTerminal('server_unavailable')).toBe(false)
  })

  it('reads a server payload with retryAfterMs', () => {
    const spec = errorFromServer({ code: 'slow_down', retryAfterMs: 500 })
    expect(spec.code).toBe('slow_down')
    expect(spec.retryAfterMs).toBe(500)
  })

  it('clamps a negative retryAfterMs to zero', () => {
    expect(errorFromServer({ code: 'slow_down', retryAfterMs: -5 }).retryAfterMs).toBe(0)
  })

  it('falls back for an unknown or missing payload', () => {
    expect(errorFromServer({ code: 'weird' }).code).toBe('server_unavailable')
    expect(errorFromServer(null).code).toBe('server_unavailable')
    expect(errorFromServer(undefined).code).toBe('server_unavailable')
  })

  it('keeps session_full_readonly as a read-only action', () => {
    expect(actionFor('session_full_readonly')).toBe('join-read-only')
    expect(isTerminal('session_full_readonly')).toBe(false)
  })
})
