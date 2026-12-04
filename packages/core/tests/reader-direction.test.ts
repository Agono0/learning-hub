import { describe, expect, it } from 'vitest'
import { buildBook } from '../src/reading/reader-book'
import {
  detectBookDirection,
  dirAttribute,
  directionLabelKey,
  isDirectionPreference,
  preferenceToStored,
  resolveBookDirection,
  storedToPreference,
} from '../src/reading/reader-direction'

const arabic = 'هذا كتاب بالعربية، وفيه شرح طويل للفصل الأول ثم الثاني ثم الثالث.'
const english = 'This is an English book, with a long explanation of the first chapter.'

describe('detectDirection', () => {
  it('opens an Arabic book right to left', () => {
    const book = buildBook({ title: 'كتاب', chapters: [{ id: 'a', title: 'أ', content: arabic }] })
    expect(detectBookDirection(book)).toBe('rtl')
  })

  it('opens an English book left to right', () => {
    const book = buildBook({ title: 'Book', chapters: [{ id: 'a', title: 'A', content: english }] })
    expect(detectBookDirection(book)).toBe('ltr')
  })

  it('counts the whole book, so a short English introduction does not flip an Arabic book', () => {
    const book = buildBook({
      title: 'Book',
      chapters: [
        { id: 'intro', title: 'Introduction', content: 'A short note before the text.' },
        { id: 'body', title: 'المقدمة', content: arabic.repeat(4) },
      ],
    })
    expect(detectBookDirection(book)).toBe('rtl')
  })

  it('reads a title with no letters at all as left to right', () => {
    const book = buildBook({
      title: '1234',
      chapters: [{ id: 'a', title: '1', content: '123 456' }],
    })
    expect(detectBookDirection(book)).toBe('ltr')
  })
})

describe('resolveDirection', () => {
  it('follows the text under auto', () => {
    expect(resolveBookDirection('auto', 'rtl')).toBe('rtl')
    expect(resolveBookDirection('auto', 'ltr')).toBe('ltr')
  })

  it('lets the reader override the text both ways', () => {
    expect(resolveBookDirection('ltr', 'rtl')).toBe('ltr')
    expect(resolveBookDirection('rtl', 'ltr')).toBe('rtl')
  })
})

describe('stored preference', () => {
  it('stores auto as no decision at all', () => {
    expect(preferenceToStored('auto')).toBeNull()
    expect(preferenceToStored('rtl')).toBe('rtl')
  })

  it('reads anything unrecognised back as auto', () => {
    expect(storedToPreference(null)).toBe('auto')
    expect(storedToPreference('sideways')).toBe('auto')
    expect(storedToPreference('ltr')).toBe('ltr')
  })

  it('recognises exactly the three preferences', () => {
    expect(isDirectionPreference('auto')).toBe(true)
    expect(isDirectionPreference('rtl')).toBe(true)
    expect(isDirectionPreference('LTR')).toBe(false)
    expect(isDirectionPreference(1)).toBe(false)
  })
})

describe('presentation', () => {
  it('names each direction with its own key', () => {
    expect(directionLabelKey('rtl')).toBe('l6.reader.direction.rtl')
    expect(directionLabelKey('ltr')).toBe('l6.reader.direction.ltr')
  })

  it('gives the DOM the direction itself, not a class name', () => {
    expect(dirAttribute('rtl')).toBe('rtl')
    expect(dirAttribute('ltr')).toBe('ltr')
  })
})
