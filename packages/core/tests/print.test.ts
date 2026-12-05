/**
 * Printing cards (spec 10.104 PRK-001): both faces come out of every stored format, the header line
 * names the deck, the filter, the count and the date, media keeps its best still, and the duplex
 * stack keeps the same order so a cut stack matches.
 */
import { describe, expect, it } from 'vitest'
import {
  duplexStacks,
  isPrintLayout,
  printCard,
  printHeader,
  type PrintCard,
} from '../src/cards/print'

describe('printCard', () => {
  it('reads front and back out of a basic card', () => {
    const card = printCard({
      id: 1,
      type: 'basic',
      content: { basic: { front: 'كتب', back: 'he wrote' } },
    })
    expect(card.front.text).toBe('كتب')
    expect(card.back.text).toBe('he wrote')
  })

  it('reads a cloze prompt and an mcq prompt', () => {
    const cloze = printCard({
      id: 2,
      type: 'cloze',
      content: { cloze: { text: 'The {{c1::past}} tense' } },
    })
    expect(cloze.front.text).toBe('The {{c1::past}} tense')
    const mcq = printCard({
      id: 3,
      type: 'mcq',
      content: { mcq: { prompt: 'Which case?', answer: 'accusative' } },
    })
    expect(mcq.front.text).toBe('Which case?')
    expect(mcq.back.text).toBe('accusative')
  })

  it('keeps an image as the image and an audio clip as a mark with its caption (PRK-001.4)', () => {
    const card = printCard({
      id: 4,
      type: 'basic',
      content: {
        basic: { front: 'map', back: 'the delta', image: 'blob:abc', audio: 'blob:voice.mp3' },
      },
    })
    expect(card.front.image).toBe('blob:abc')
    expect(card.front.audio).toBe('blob:voice.mp3')
  })
})

describe('printHeader', () => {
  it('names the deck, the filter, the count and the date (PRK-001.5)', () => {
    const parts = printHeader({
      deckName: 'Arabic verbs',
      filter: 'tagged verb',
      count: 42,
      date: '2026-12-01',
    })
    expect(parts.map((part) => part.key)).toEqual([
      'l11b.print.deck',
      'l11b.print.filter',
      'l11b.print.count',
      'l11b.print.date',
    ])
    expect(parts[2]!.values.count).toBe(42)
  })

  it('leaves out what it does not have rather than printing an empty slot', () => {
    const parts = printHeader({ deckName: null, filter: null, count: 0, date: '2026-12-01' })
    expect(parts.map((part) => part.key)).toEqual(['l11b.print.count', 'l11b.print.date'])
  })
})

describe('layouts', () => {
  const cards: PrintCard[] = [
    {
      id: 1,
      front: { text: 'a', image: null, audio: null },
      back: { text: 'b', image: null, audio: null },
    },
    {
      id: 2,
      front: { text: 'c', image: null, audio: null },
      back: { text: 'd', image: null, audio: null },
    },
  ]

  it('keeps the list order in both layouts (PRK-001.2)', () => {
    const duplex = duplexStacks(cards)
    expect(duplex.fronts.map((card) => card.id)).toEqual([1, 2])
    expect(duplex.backs.map((card) => card.id)).toEqual([1, 2])
  })

  it('accepts only the two layouts', () => {
    expect(isPrintLayout('pairs')).toBe(true)
    expect(isPrintLayout('duplex')).toBe(true)
    expect(isPrintLayout('grid')).toBe(false)
  })
})
