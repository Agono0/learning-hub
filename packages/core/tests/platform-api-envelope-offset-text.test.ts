/**
 * The offset query schemas read plain decimal text and refuse everything else (#6934).
 *
 * The schemas this replaces were `z.coerce.number().int().min(...).max(...)`, which is `Number(text)`
 * with a window on the result. `Number` reads three things no caller wrote: `'0x10'` is 16, `''` is
 * 0 and `' 12 '` is 12. Two of those landed on an offset nobody asked for and are now refused; the
 * third is kept, by rule rather than by accident, because an empty offset and a missing one are the
 * same absence. This file pins both sides and keeps the old schema here so the difference is stated
 * rather than remembered.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  TZ_OFFSET_DEFAULT,
  TZ_OFFSET_MAX,
  TZ_OFFSET_MIN,
  UTC_OFFSET_MAX,
  UTC_OFFSET_MIN,
  tzOffset,
  tzOffsetQueryValueSchema,
  tzOffsetValueSchema,
  utcOffsetQueryValueSchema,
  utcOffsetValueSchema,
} from '../src/platform-api-envelope'

/** The schema this change replaces, verbatim, so the two can be compared on the same text. */
const coercingTzOffsetQuery = z.coerce.number().int().min(TZ_OFFSET_MIN).max(TZ_OFFSET_MAX)
const coercingUtcOffsetQuery = z.coerce.number().int().min(UTC_OFFSET_MIN).max(UTC_OFFSET_MAX)

describe('the offset query schemas read decimal digits (#6934)', () => {
  it('reads the text a client actually sends', () => {
    for (const value of [-840, -780, -720, -120, 0, 300, 720]) {
      expect({ value, parsed: tzOffsetQueryValueSchema.parse(String(value)) }).toEqual({
        value,
        parsed: value,
      })
    }
    for (const value of [-720, -120, 0, 120, 840]) {
      expect({ value, parsed: utcOffsetQueryValueSchema.parse(String(value)) }).toEqual({
        value,
        parsed: value,
      })
    }
  })

  it('refuses text that is not a plain decimal integer', () => {
    for (const text of [' ', ' 12 ', '0x10', '1e3', '12.5', '+120', '-', 'abc', '12abc']) {
      expect({ text, ok: tzOffsetQueryValueSchema.safeParse(text).success }).toEqual({
        text,
        ok: false,
      })
      expect({ text, ok: utcOffsetQueryValueSchema.safeParse(text).success }).toEqual({
        text,
        ok: false,
      })
    }
  })

  it('the two invented values are refused, and the empty one keeps its answer', () => {
    // Stated as a pair, because the point is the difference and not the refusal on its own.
    for (const [text, invented] of [
      ['0x10', 16],
      [' 12 ', 12],
    ] as const) {
      expect({ text, before: coercingTzOffsetQuery.parse(text) }).toEqual({
        text,
        before: invented,
      })
      expect({ text, after: tzOffsetQueryValueSchema.safeParse(text).success }).toEqual({
        text,
        after: false,
      })
    }
    // The empty value answers the same number it always did, now because the field says so.
    expect({
      text: '',
      before: coercingTzOffsetQuery.parse(''),
      after: tzOffsetQueryValueSchema.parse(''),
    }).toEqual({ text: '', before: TZ_OFFSET_DEFAULT, after: TZ_OFFSET_DEFAULT })
    expect(utcOffsetQueryValueSchema.parse('')).toBe(TZ_OFFSET_DEFAULT)
  })

  it('still applies the module window after the text is read', () => {
    expect(tzOffsetQueryValueSchema.safeParse('840').success).toBe(false)
    expect(tzOffsetQueryValueSchema.safeParse('-900').success).toBe(false)
    expect(tzOffsetQueryValueSchema.safeParse(String(TZ_OFFSET_MAX)).success).toBe(true)
    expect(tzOffsetQueryValueSchema.safeParse(String(TZ_OFFSET_MIN)).success).toBe(true)
    expect(utcOffsetQueryValueSchema.safeParse('-780').success).toBe(false)
    expect(utcOffsetQueryValueSchema.safeParse('900').success).toBe(false)
    expect(coercingUtcOffsetQuery.safeParse('900').success).toBe(false)
  })

  it('the number schemas are unchanged: text is not a number, and never was', () => {
    expect(tzOffsetValueSchema.safeParse(120).success).toBe(true)
    expect(tzOffsetValueSchema.safeParse('120').success).toBe(false)
    expect(utcOffsetValueSchema.safeParse(120).success).toBe(true)
    expect(utcOffsetValueSchema.safeParse('120').success).toBe(false)
  })

  it('the raw-text helper follows the same rule as the schemas', () => {
    expect(tzOffset('-120')).toBe(-120)
    expect(tzOffset('720')).toBe(720)
    expect(tzOffset('')).toBe(TZ_OFFSET_DEFAULT)
    expect(tzOffset(null)).toBe(TZ_OFFSET_DEFAULT)
    expect(tzOffset(undefined)).toBe(TZ_OFFSET_DEFAULT)
    expect(tzOffset('0x10')).toBe(TZ_OFFSET_DEFAULT)
    expect(tzOffset(' 12 ')).toBe(TZ_OFFSET_DEFAULT)
    expect(tzOffset('840')).toBe(TZ_OFFSET_DEFAULT)
  })
})
