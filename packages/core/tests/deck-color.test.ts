/**
 * A deck's colour mark (spec 10.100 DCL-001, DCL-002): the palette is fixed at eight plus none, every
 * colour states its tested pair for both themes, an unknown value means none, and nothing but a
 * palette id is accepted.
 */
import { describe, expect, it } from 'vitest'
import { DECK_COLORS, deckColor, deckColorChip, isDeckColor } from '../src/decks/color'

describe('DECK_COLORS', () => {
  it('is eight colours, each with a name key and a light and dark pair (DCL-001.1)', () => {
    expect(DECK_COLORS).toHaveLength(8)
    for (const color of DECK_COLORS) {
      expect(color.nameKey).toBe(`l11b.deckColor.${color.id}`)
      expect(color.chip).toContain('bg-')
      expect(color.chip).toContain('text-')
      expect(color.chip).toContain('dark:bg-')
      expect(color.chip).toContain('dark:text-')
    }
  })

  it('has no duplicate ids, so a stored value names exactly one mark', () => {
    expect(new Set(DECK_COLORS.map((color) => color.id)).size).toBe(DECK_COLORS.length)
  })
})

describe('deckColor', () => {
  it('resolves a palette id and treats none or an unknown value as no mark (DCL-001.5)', () => {
    expect(deckColor('teal')?.id).toBe('teal')
    expect(deckColor(null)).toBeNull()
    expect(deckColor('')).toBeNull()
    expect(deckColor('chartreuse')).toBeNull()
  })
})

describe('isDeckColor', () => {
  it('accepts only the palette (DCL-002.1)', () => {
    expect(isDeckColor('indigo')).toBe(true)
    expect(isDeckColor('#ff00aa')).toBe(false)
    expect(isDeckColor(null)).toBe(false)
  })
})

describe('deckColorChip', () => {
  it('returns the tested pair for a colour and nothing for none', () => {
    expect(deckColorChip('rose')).toContain('bg-rose-500/20')
    expect(deckColorChip(null)).toBe('')
  })
})
