import { describe, expect, it } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-callers.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-callers'
import { READING_ERROR_CODES } from '../src/server/handlers/reading/_codes'
import {
  READING_ERROR_DEFAULT_KEY,
  READING_ERROR_KNOWN_CODES,
  readingCodeKey,
  readingErrorText,
  readReadingFailure,
} from '../src/components/reading/reading-errors'

/** The Arabic translator the panels use, reduced to the catalog lookup. */
const tAr = (key: string) => ar[key] ?? key

describe('reading error codes', () => {
  it('keeps the client and the handlers on the same code list, each with both sentences', () => {
    expect([...READING_ERROR_KNOWN_CODES].sort()).toEqual([...READING_ERROR_CODES].sort())
    for (const code of READING_ERROR_CODES) {
      expect(en[readingCodeKey(code)], code).toBeTruthy()
      expect(ar[readingCodeKey(code)], code).toBeTruthy()
    }
    for (const status of [400, 404, 409, 410, 413, 422, 502]) {
      expect(ar[`s5.reading-callers.error.status.${status}`], String(status)).toBeTruthy()
    }
    expect(ar[READING_ERROR_DEFAULT_KEY]).toBeTruthy()
  })

  it('a coded failure says its own sentence in Arabic', () => {
    const text = readingErrorText(tAr, {
      status: 422,
      code: 'chapter_too_large',
      message: 'English',
    })
    expect(text).toBe(ar['s5.reading-callers.error.code.chapter_too_large'])
    expect(text).not.toBe(ar['s5.reading-callers.error.status.422'])
  })

  it('an uncoded failure falls back to the status sentence, then the server text', () => {
    expect(readingErrorText(tAr, { status: 404, message: 'not found' })).toBe(
      ar['s5.reading-callers.error.status.404'],
    )
    expect(readingErrorText(tAr, { status: 404, code: 'something_new', message: 'x' })).toBe(
      ar['s5.reading-callers.error.status.404'],
    )
    expect(readingErrorText(tAr, { status: 503, message: 'upstream down' })).toBe('upstream down')
    expect(readingErrorText(tAr, { status: 503 })).toBe(ar[READING_ERROR_DEFAULT_KEY])
  })

  it('a 413 and a 422 read differently, with or without a code', () => {
    const a = readingErrorText(tAr, { status: 413 })
    const b = readingErrorText(tAr, { status: 422 })
    expect(a).not.toBe(b)
    expect(readingErrorText(tAr, { status: 413, code: 'file_too_large' })).not.toBe(
      readingErrorText(tAr, { status: 422, code: 'no_readable_text' }),
    )
  })

  it('reads the code and the message off a response, and survives a body that is not JSON', async () => {
    const coded = await readReadingFailure(
      Response.json({ error: 'not a book', code: 'not_a_book' }, { status: 404 }),
    )
    expect(coded).toEqual({ status: 404, code: 'not_a_book', message: 'not a book' })
    const bare = await readReadingFailure(new Response('boom', { status: 500 }))
    expect(bare).toEqual({ status: 500, code: undefined, message: null })
  })
})
