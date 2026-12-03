import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { initialScrollPercent } from '../src/reading/reader-position'

/**
 * Scroll mode used to read 0% until the inner scroll moved, while paged mode read the position it
 * had saved. The percent only ever came from a scroll event, so the first paint had nothing. These
 * are the rules the first paint now follows, and the wiring that makes the reader use them.
 */
const position = (percent: number) => ({
  ordinal: 1,
  charOffset: 0,
  percent,
  device: null,
  updatedAt: '2026-12-03T00:00:00.000Z',
})

describe('the percent a reader paints before any scroll event', () => {
  it('shows the stored position instead of zero', () => {
    expect(initialScrollPercent(position(33.3))).toBe(33.3)
  })

  it('rounds to the tenth the readout shows and stays inside 0-100', () => {
    expect(initialScrollPercent(position(33.33333))).toBe(33.3)
    expect(initialScrollPercent(position(140))).toBe(100)
    expect(initialScrollPercent(position(-4))).toBe(0)
  })

  it('has nothing to show without a stored position', () => {
    expect(initialScrollPercent(null)).toBeNull()
    expect(initialScrollPercent(undefined)).toBeNull()
    expect(initialScrollPercent({})).toBeNull()
  })

  it('is what the reader seeds its readout with', () => {
    const web = join(
      dirname(fileURLToPath(import.meta.url)),
      '../../../apps/web/src/components/reading',
    )
    const book = readFileSync(join(web, 'ReaderBook.tsx'), 'utf8')
    expect(book).toMatch(/const savedPercent = initialScrollPercent\(/)
    expect(book).toMatch(/setScrollPercent\(savedPercent\)/)
  })
})
