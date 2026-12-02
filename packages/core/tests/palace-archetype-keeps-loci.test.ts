import { describe, expect, it } from 'vitest'
import { generateArchetypeLoci, lociToSources } from '../src/spatial'

const own = [
  { id: 11, title: 'Front door', cardId: 101 },
  { id: 12, title: 'Kitchen table', cardId: null },
  { id: 13, title: 'Garden gate' },
]

describe('SPR-204 rule 6: switching room keeps the palace loci', () => {
  it('round-trips titles and card links through another archetype', () => {
    const villa = generateArchetypeLoci('roman_villa', own)
    const gallery = generateArchetypeLoci('modern_gallery', lociToSources(villa))
    expect(gallery.map((l) => l.title)).toEqual(['Front door', 'Kitchen table', 'Garden gate'])
    expect(gallery.map((l) => l.cardId)).toEqual([101, undefined, 13])
    expect(gallery.map((l) => l.id)).toEqual([
      'locus-gallery-11',
      'locus-gallery-12',
      'locus-gallery-13',
    ])
  })

  it('keeps a locus that has no card without one', () => {
    const villa = generateArchetypeLoci('roman_villa', [{ id: 5, title: 'Attic', cardId: null }])
    const [src] = lociToSources(villa)
    expect(src).toEqual({ id: 5, title: 'Attic', cardId: null })
  })

  it('numbers loci whose ids carry no usable number, and ones that repeat a number', () => {
    const sources = lociToSources([
      { id: 'custom', title: 'A' },
      { id: 'locus-villa-2', title: 'B' },
      { id: 'locus-zen-2', title: 'C' },
      { id: 'locus-zen-1', title: 'D' },
    ])
    expect(sources.map((s) => s.id)).toEqual([3, 2, 4, 1])
    expect(new Set(sources.map((s) => s.id)).size).toBe(4)
  })

  it('returns no sources for no loci', () => {
    expect(lociToSources([])).toEqual([])
  })
})
