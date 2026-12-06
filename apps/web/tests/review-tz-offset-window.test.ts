/**
 * The review route reads its `tzOffset` query through the one window in the tree (#3142).
 *
 * The clamp beside the capped-deck query used to be `Math.max(-720, Math.min(840, tzOffset))`, the
 * inverted window: it admits a UTC-14 that does not exist and pins a UTC+14 client (Kiribati, Samoa,
 * which `Date#getTimezoneOffset()` writes as -840) to -720, so the day boundary that query counts
 * against came out a day off. The rest of the tree already used `TZ_OFFSET_MIN`/`TZ_OFFSET_MAX`;
 * this route was the copy that was missed.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  TZ_OFFSET_DEFAULT,
  TZ_OFFSET_MAX,
  TZ_OFFSET_MIN,
  tzOffsetQueryValueSchema,
} from '@learning-hub/core/platform-api-envelope'

const source = readFileSync(
  new URL('../src/server/handlers/review/route.ts', import.meta.url),
  'utf8',
)

describe('the review route offset window', () => {
  it('declares no window of its own', () => {
    expect(source).not.toContain('Math.max(-720')
    expect(source).not.toContain('.min(-720)')
    expect(source).not.toContain('Math.min(840')
    expect(source).toContain('tzOffsetQueryValueSchema')
  })

  it('admits UTC+14, which the old clamp pinned to UTC+12', () => {
    expect(TZ_OFFSET_MIN).toBe(-840)
    expect(tzOffsetQueryValueSchema.parse('-840')).toBe(-840)
    expect(tzOffsetQueryValueSchema.parse('-780')).toBe(-780)
  })

  it('refuses an offset no zone has, and a missing one reads as UTC', () => {
    expect(tzOffsetQueryValueSchema.safeParse('-900').success).toBe(false)
    expect(tzOffsetQueryValueSchema.safeParse(String(TZ_OFFSET_MAX + 60)).success).toBe(false)
    expect(TZ_OFFSET_DEFAULT).toBe(0)
  })
})
