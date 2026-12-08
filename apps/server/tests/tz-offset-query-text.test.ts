/**
 * The headless server refuses offset text that is not a decimal integer (#6934).
 *
 * `?tzOffset=0x10` used to arrive as 16 and `?tzOffset=%2012%20` as 12, because the query schema
 * coerced with `Number` before applying the window. This file pins the answer where a caller sees
 * it: a plain decimal is read, and anything else is the invalid-query answer.
 *
 * The empty value, `?tzOffset=`, is deliberately not pinned here. What it should answer is open
 * between the schema refusing it and the reader treating it as absent, and a test that pinned
 * either would settle that question in passing.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { tzOffsetQueryValueSchema } from '@learning-hub/core/platform-api-envelope'
import { readQuery } from '../src/http'

const query = z.object({ tzOffset: tzOffsetQueryValueSchema.optional() })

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
    expect(readQuery(new URL('http://localhost/habits?tzOffset=-120'), query).tzOffset).toBe(-120)
    expect(readQuery(new URL('http://localhost/habits?tzOffset=720'), query).tzOffset).toBe(720)
  })

  it('answers odd text with the invalid-query status rather than a number nobody asked for', () => {
    expect(statusOf(() => readQuery(new URL('http://localhost/habits?tzOffset=0x10'), query))).toBe(
      400,
    )
    expect(
      statusOf(() => readQuery(new URL('http://localhost/habits?tzOffset=%2012%20'), query)),
    ).toBe(400)
    expect(statusOf(() => readQuery(new URL('http://localhost/habits?tzOffset=840'), query))).toBe(
      400,
    )
  })
})
