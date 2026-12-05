/**
 * Reading gloss list (MTC-701) through the page's own helper: the reader lists a
 * matched word once at its first mention, reads cards in either API shape, folds the
 * lookup the same way the core helper does, and reports the card cut.
 */
import { describe, expect, it } from 'vitest'
import { readingGlossCardText, readingGlossList } from '@/lib/reading-gloss'

const flat = (id: number, front: string, back: string | null) => ({ id, front, back })

describe('readingGlossCardText', () => {
  it('reads flat fields', () => {
    expect(readingGlossCardText(flat(1, 'ephemeral', 'short-lived'))).toEqual({
      front: 'ephemeral',
      back: 'short-lived',
    })
  })

  it('falls back to the legacy content bag', () => {
    expect(
      readingGlossCardText({ id: 2, content: { front: 'mitochondria', back: 'organelle' } }),
    ).toEqual({ front: 'mitochondria', back: 'organelle' })
  })

  it('treats a blank back as missing', () => {
    expect(readingGlossCardText(flat(3, 'word', '   ')).back).toBeNull()
  })
})

describe('readingGlossList', () => {
  it('lists a matched word once, at its first mention', () => {
    const { items } = readingGlossList('An ephemeral joy, an ephemeral mood.', [
      flat(1, 'ephemeral', 'short-lived'),
    ])
    expect(items).toHaveLength(1)
    expect(items[0]).toEqual({ word: 'ephemeral', cardId: 1, definition: 'short-lived' })
  })

  it('keeps the order the text mentions words in', () => {
    const { items } = readingGlossList('Zebra then apple.', [
      flat(1, 'apple', 'fruit'),
      flat(2, 'zebra', 'animal'),
    ])
    expect(items.map((i) => i.word)).toEqual(['Zebra', 'apple'])
  })

  it('lists nothing without text or without cards', () => {
    expect(readingGlossList('', [flat(1, 'ephemeral', 'short-lived')]).items).toHaveLength(0)
    expect(readingGlossList('An ephemeral joy.', []).items).toHaveLength(0)
  })

  it('folds a vocalised word to a plain front', () => {
    const { items } = readingGlossList('كِتاب', [flat(1, 'كتاب', 'book')])
    expect(items).toHaveLength(1)
    expect(items[0]!.definition).toBe('book')
  })

  it('reports the cut and never lists a word past it', () => {
    const cards = Array.from({ length: 3 }, (_, i) => flat(i + 1, `word${i}`, `gloss ${i}`))
    const result = readingGlossList('word0 word2', cards, 2)
    expect(result.consideredCards).toBe(2)
    expect(result.truncated).toBe(true)
    expect(result.items.map((i) => i.cardId)).toEqual([1])
  })

  it('does not report a cut when every card fits', () => {
    const result = readingGlossList('word0', [flat(1, 'word0', 'gloss')], 2)
    expect(result.truncated).toBe(false)
    expect(result.consideredCards).toBe(1)
  })
})
