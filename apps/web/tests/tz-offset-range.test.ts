/** The client sends Date#getTimezoneOffset(), negative east of UTC, so UTC+13 and UTC+14 arrive as -780 and -840. */
import { describe, expect, it } from 'vitest'
import { dayKey } from '@learning-hub/core'
import { tzOffsetFromQuery, tzOffsetSchema } from '@/lib/api'

const req = (q: string) => new Request(`http://localhost/api/x${q}`)

describe('tzOffset range', () => {
  it.each([-840, -780, 0, 720, 840])('the query helper accepts %i', (n) => {
    expect(tzOffsetFromQuery(req(`?tzOffset=${n}`))).toBe(n)
    expect(tzOffsetSchema.parse(n)).toBe(n)
  })

  it.each([-841, 841])('still refuses %i and falls back to UTC', (n) => {
    expect(tzOffsetFromQuery(req(`?tzOffset=${n}`))).toBe(0)
    expect(tzOffsetSchema.safeParse(n).success).toBe(false)
  })

  it('a UTC+13 reader is bucketed on their own day, not UTC', () => {
    const instant = new Date('2026-12-05T12:00:00.000Z')
    const offset = tzOffsetFromQuery(req('?tzOffset=-780'))
    expect(offset).toBe(-780)
    expect(dayKey(instant, offset)).toBe('2026-12-06')
    expect(dayKey(instant, 0)).toBe('2026-12-05')
  })
})
