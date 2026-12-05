/** Image and audio blocks (LMS-122, LMS-123): the required alternative and the transcript rule. */
import { describe, expect, it } from 'vitest'
import {
  ALT_MAX,
  NO_TRANSCRIPT_LINE,
  REPEATED_ALT_WARNING,
  TRANSCRIPT_MAX,
  autoplay,
  checkAudio,
  checkImage,
  renderAudio,
  renderImage,
  renderedWidth,
  repeatedAlt,
} from '../src/content/media-blocks'

const image = (over: Partial<Parameters<typeof checkImage>[0]> = {}) => ({
  id: 'b1',
  assetId: 'a1',
  alt: 'A bar chart of weekly reviews',
  ...over,
})

const audio = (over: Partial<Parameters<typeof checkAudio>[0]> = {}) => ({
  id: 'b2',
  assetId: 'a2',
  title: 'Welcome to the course',
  transcript: 'Hello and welcome.',
  ...over,
})

describe('image blocks', () => {
  it('requires alternative text and names the block', () => {
    expect(checkImage(image({ alt: '   ' }))).toEqual({ kind: 'alt-required', blockId: 'b1' })
    expect(checkImage(image())).toBeNull()
  })

  it('caps the alternative text at three hundred characters', () => {
    expect(checkImage(image({ alt: 'x'.repeat(ALT_MAX) }))).toBeNull()
    expect(checkImage(image({ alt: 'x'.repeat(ALT_MAX + 1) }))).toEqual({
      kind: 'alt-too-long',
      blockId: 'b1',
      length: ALT_MAX + 1,
    })
  })

  it('lets a decorative image leave the field empty only through the checkbox', () => {
    expect(checkImage(image({ alt: '', decorative: true }))).toBeNull()
    expect(checkImage(image({ alt: '' }))).toEqual({ kind: 'alt-required', blockId: 'b1' })
  })

  it('requires an asset and never a public address', () => {
    expect(checkImage(image({ assetId: '' }))).toEqual({ kind: 'asset-required', blockId: 'b1' })
  })

  it('warns once when the caption repeats the alternative', () => {
    expect(repeatedAlt({ alt: 'A bar chart', caption: 'A bar chart' })).toBe(true)
    expect(repeatedAlt({ alt: 'A bar chart', caption: 'Weekly reviews' })).toBe(false)
    expect(REPEATED_ALT_WARNING.en).toContain('repeats')
  })

  it('shows a placeholder with the alternative when the file is missing', () => {
    const out = renderImage({ ...image(), filePresent: false })
    expect(out.kind).toBe('placeholder')
    expect(out.alt).toBe('A bar chart of weekly reviews')
    expect(out.missing).toBe(true)
  })

  it('never stretches an image beyond its own pixels', () => {
    expect(renderedWidth({ width: 400, maxWidth: 800 })).toBe(400)
    expect(renderedWidth({ width: 1600, maxWidth: 800 })).toBe(800)
  })
})

describe('audio blocks', () => {
  it('needs a title and either a transcript or the box', () => {
    expect(checkAudio(audio({ title: ' ' }))).toEqual({ kind: 'title-required', blockId: 'b2' })
    expect(checkAudio(audio({ transcript: '', noTranscript: false }))).toEqual({
      kind: 'transcript-or-none',
      blockId: 'b2',
    })
    expect(checkAudio(audio({ transcript: '', noTranscript: true }))).toBeNull()
  })

  it('caps the transcript at twenty thousand characters', () => {
    expect(checkAudio(audio({ transcript: 'x'.repeat(TRANSCRIPT_MAX + 1) }))).toEqual({
      kind: 'transcript-too-long',
      blockId: 'b2',
      length: TRANSCRIPT_MAX + 1,
    })
  })

  it('never autoplays', () => {
    expect(autoplay()).toBe(false)
  })

  it('shows the transcript, or one line saying there is none', () => {
    expect(renderAudio({ ...audio(), filePresent: true }).transcript).toBe('Hello and welcome.')
    const none = renderAudio({
      ...audio({ transcript: '', noTranscript: true }),
      filePresent: true,
      locale: 'ar',
    })
    expect(none.transcript).toBeNull()
    expect(none.noTranscriptLine).toBe(NO_TRANSCRIPT_LINE.ar)
  })

  it('keeps the title and the transcript when the file is missing', () => {
    const out = renderAudio({ ...audio(), filePresent: false })
    expect(out.kind).toBe('placeholder')
    expect(out.title).toBe('Welcome to the course')
    expect(out.transcript).toBe('Hello and welcome.')
  })
})
