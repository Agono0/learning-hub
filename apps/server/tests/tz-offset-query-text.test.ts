/**
 * The headless server refuses offset text that is not a decimal integer (#6934).
 *
 * `?tzOffset=0x10` used to arrive as 16 and `?tzOffset=%2012%20` as 12, because the query schema
 * coerced with `Number` before applying the window. This file pins the answer where a caller sees
 * it: a plain decimal is read, anything else is the invalid-query answer, and an empty value is the
 * absent offset rather than a refusal - the same absence as leaving the parameter out.
 *
 * The offset is no longer a field in the route's `z.object` (#6934): `readTzOffsetQuery` narrows the
 * raw parameter with the core validator, so these assertions go through that reader.
 */
import { describe, expect, it } from 'vitest'
import { TZ_OFFSET_DEFAULT } from '@learning-hub/core/platform-api-envelope'
import { readTzOffsetQuery } from '../src/http'

function statusOf(run: () => unknown): number {
  try {
    run()
    return 200
  } catch (error) {
    return (error as { status?: number }).status ?? 500
  }
}

describe('offset text on the headless server', () => {
  it('reads a plain decimal offset', () => {
    expect(readTzOffsetQuery(new URL('http://localhost/habits?tzOffset=-120'))).toBe(-120)
    expect(readTzOffsetQuery(new URL('http://localhost/habits?tzOffset=720'))).toBe(720)
  })

  it('answers an empty value the way it answers a missing one', () => {
    expect(readTzOffsetQuery(new URL('http://localhost/habits?tzOffset='))).toBe(TZ_OFFSET_DEFAULT)
    expect(readTzOffsetQuery(new URL('http://localhost/habits'))).toBe(TZ_OFFSET_DEFAULT)
  })

  it('answers odd text with the invalid-query status rather than a number nobody asked for', () => {
    expect(statusOf(() => readTzOffsetQuery(new URL('http://localhost/habits?tzOffset=0x10')))).toBe(
      400,
    )
    expect(
      statusOf(() => readTzOffsetQuery(new URL('http://localhost/habits?tzOffset=%2012%20'))),
    ).toBe(400)
    expect(statusOf(() => readTzOffsetQuery(new URL('http://localhost/habits?tzOffset=840')))).toBe(
      400,
    )
  })
})
