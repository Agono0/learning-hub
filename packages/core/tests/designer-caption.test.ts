import { describe, expect, it } from 'vitest'
import {
  CAPTION_MAX_CHARS,
  CAPTION_MAX_LINES,
  captionDirection,
  captionText,
  captionView,
  clampCaption,
} from '../src/blocks/caption'

describe('a caption under a picture (DSG-15500)', () => {
  it('belongs to its picture and is never a block of its own', () => {
    const view = captionView({ caption: 'A bridge at dusk', hasPicture: true, locale: 'en' })
    expect(view.text).toBe('A bridge at dusk')
    expect(view.counted).toBe(false)
    expect(view.placement).toBe('under')
  })

  it('keeps the line breaks the person typed', () => {
    const typed = 'A bridge at dusk\nand the water under it'
    const view = captionView({ caption: typed, hasPicture: true, locale: 'en' })
    expect(view.text).toBe(typed)
    expect(view.lines).toBe(2)
  })

  it('shows nothing at all when the person wrote no caption', () => {
    const view = captionView({ caption: '   ', hasPicture: true, locale: 'en' })
    expect(view.text).toBeNull()
    expect(view.shown).toBe(false)
    expect(view.notice).toBeNull()
  })

  it('never shows a caption without its picture to a reader', () => {
    expect(captionView({ caption: 'Words', hasPicture: false, locale: 'en' }).shown).toBe(false)
    expect(
      captionView({ caption: 'Words', hasPicture: false, editor: true, locale: 'en' }).shown,
    ).toBe(true)
  })

  it('goes with the picture when the person hides it', () => {
    const view = captionView({
      caption: 'Words',
      hasPicture: true,
      pictureHidden: true,
      locale: 'en',
    })
    expect(view.shown).toBe(false)
    expect(view.notice).toBeNull()
  })
})

describe('a caption with no picture yet (DSG-15501)', () => {
  it('keeps the words typed before a picture is chosen', () => {
    const view = captionView({
      caption: 'Typed early',
      hasPicture: false,
      editor: true,
      locale: 'en',
    })
    expect(view.text).toBe('Typed early')
    expect(view.shown).toBe(true)
    expect(view.notice).toBeNull()
  })
})

describe('a caption in a page of another language (DSG-15503)', () => {
  it('takes its own direction from its first strong letter', () => {
    expect(captionDirection('A bridge', 'ar')).toBe('ltr')
    expect(captionDirection('جسر عند الغروب', 'en')).toBe('rtl')
    expect(captionDirection('2021', 'ar')).toBe('rtl')
    expect(captionDirection('2021', 'en')).toBe('ltr')
  })

  it('is never translated and stays apart from the picture description', () => {
    const view = captionView({ caption: 'A bridge', hasPicture: true, locale: 'ar' })
    expect(view.translated).toBe(false)
    expect(view.readAfter).toBe('description')
  })

  it('keeps digits as the person typed them', () => {
    expect(captionText('12 bridges')).toBe('12 bridges')
  })
})

describe('what a caption never does (DSG-15504)', () => {
  it('stops at its limit without a message', () => {
    const long = 'x'.repeat(CAPTION_MAX_CHARS + 50)
    expect(clampCaption(long)).toHaveLength(CAPTION_MAX_CHARS)
    const many = ['one', 'two', 'three', 'four', 'five'].join('\n')
    expect(clampCaption(many).split('\n')).toHaveLength(CAPTION_MAX_LINES)
    expect(captionView({ caption: long, hasPicture: true, locale: 'en' }).notice).toBeNull()
  })
})
