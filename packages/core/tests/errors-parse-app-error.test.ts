/**
 * `parseAppError` reads a UiError back from untrusted storage, so every branch of
 * its validation is a security-relevant "reject" path. These cases pin the checks
 * the zod schema used to make, because `tests/errors.test.ts` imports the package
 * barrel and cannot load on a box without the optional fsrs build.
 */
import { describe, expect, it } from 'vitest'
import { parseAppError } from '../src/errors/schema'
import { APP_ERROR_CODES } from '../src/errors/codes'

const valid = {
  code: APP_ERROR_CODES[0],
  title: 'We could not save that',
  recovery: 'Try again in a moment.',
  canRetry: true,
}

describe('parseAppError', () => {
  it('accepts a well-formed record', () => {
    expect(parseAppError(valid)).toEqual(valid)
  })

  it('passes a detail through untouched', () => {
    const parsed = parseAppError({ ...valid, detail: { requestId: 'r-1' } })
    expect(parsed?.detail).toEqual({ requestId: 'r-1' })
  })

  it('drops keys the shape does not name, as the object schema did', () => {
    const parsed = parseAppError({ ...valid, injected: 'x' })
    expect(parsed).not.toBeNull()
    expect(Object.keys(parsed ?? {})).not.toContain('injected')
  })

  it.each([
    ['a non-object', 'nope'],
    ['an array', []],
    ['null', null],
    ['an unknown code', { ...valid, code: 'NOT_A_CODE' }],
    ['a missing code', { ...valid, code: undefined }],
    ['an empty title', { ...valid, title: '' }],
    ['a non-string title', { ...valid, title: 7 }],
    ['an empty recovery', { ...valid, recovery: '' }],
    ['a non-boolean canRetry', { ...valid, canRetry: 'yes' }],
  ])('rejects %s', (_label, raw) => {
    expect(parseAppError(raw)).toBeNull()
  })
})
