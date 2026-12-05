/** Copyright: the rights checkbox, the report shape, the takedown and the one response. */
import { describe, expect, it } from 'vitest'
import {
  canRespond,
  isDownloadable,
  isListed,
  publishPausedUntil,
  publishingPaused,
  validateCopyrightReport,
  validatePublish,
} from '../src/moderation'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DAY = 86_400_000

describe('validatePublish', () => {
  it('refuses publishing without the rights checkbox', () => {
    expect(validatePublish({ rightsConfirmed: false })).toEqual({
      ok: false,
      error: { code: 'rights_required' },
    })
    expect(validatePublish({ rightsConfirmed: true, licence: 'CC BY 4.0' })).toEqual({ ok: true })
    expect(validatePublish({ rightsConfirmed: true, licence: 'x'.repeat(201) })).toEqual({
      ok: false,
      error: { code: 'licence_too_long' },
    })
  })
})

describe('validateCopyrightReport', () => {
  it('needs the original work and the reporter relationship', () => {
    expect(validateCopyrightReport({ originalWork: '', relationship: 'author' })).toEqual({
      ok: false,
      error: { code: 'original_work_required' },
    })
    expect(validateCopyrightReport({ originalWork: 'Chapter 4', relationship: ' ' })).toEqual({
      ok: false,
      error: { code: 'relationship_required' },
    })
    expect(validateCopyrightReport({ originalWork: 'Chapter 4', relationship: 'author' })).toEqual({
      ok: true,
    })
  })
})

describe('takedown', () => {
  it('hides a taken down item from the library and from new downloads', () => {
    expect(isDownloadable('taken_down')).toBe(false)
    expect(isListed('taken_down')).toBe(false)
    expect(isDownloadable('reported')).toBe(true)
    expect(isDownloadable('restored')).toBe(true)
  })

  it('lets the author respond once, and only after a takedown', () => {
    expect(canRespond('taken_down', null, true)).toEqual({ ok: true })
    expect(canRespond('taken_down', 'already said', true)).toEqual({
      ok: false,
      error: { code: 'already_responded' },
    })
    expect(canRespond('taken_down', null, false)).toEqual({
      ok: false,
      error: { code: 'not_author' },
    })
    expect(canRespond('reported', null, true)).toEqual({
      ok: false,
      error: { code: 'not_taken_down' },
    })
  })
})

describe('publishing pause', () => {
  it('pauses for 30 days after three takedowns inside 90 days', () => {
    expect(publishPausedUntil([NOW - DAY, NOW - 2 * DAY], NOW)).toBeNull()
    const until = publishPausedUntil([NOW - DAY, NOW - 2 * DAY, NOW - 3 * DAY], NOW)
    expect(until).toBe(NOW - DAY + 30 * DAY)
    expect(publishingPaused([NOW - DAY, NOW - 2 * DAY, NOW - 3 * DAY], NOW)).toBe(true)
    expect(publishingPaused([NOW - 100 * DAY, NOW - 200 * DAY, NOW - 300 * DAY], NOW)).toBe(false)
  })
})
