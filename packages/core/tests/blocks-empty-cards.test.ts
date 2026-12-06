import { describe, expect, it } from 'vitest'
import { emptyMediaKind, mediaCarrierWithSrc, parseMedia } from '../src/blocks/media'
import { splitSegments } from '../src/blocks/live-preview'
import { newColumnsMarkdown } from '../src/blocks/columns'

const EMPTY_VIDEO = '<!--lh:block {"type":"video","props":{}}-->'

describe('a slash-inserted video, audio, PDF or file block with no address', () => {
  it('is its own media segment, recognised as empty, not raw text', () => {
    const segs = splitSegments(`intro\n\n${EMPTY_VIDEO}\n\nafter`)
    expect(segs.some((s) => s.kind === 'media' && s.text === EMPTY_VIDEO)).toBe(true)
    expect(parseMedia(EMPTY_VIDEO)).toBeNull()
    expect(emptyMediaKind(EMPTY_VIDEO)).toBe('video')
  })

  it('takes a safe address and keeps its other props', () => {
    const next = mediaCarrierWithSrc(
      '<!--lh:block {"type":"pdf","props":{"page":2}}-->',
      'https://example.com/a.pdf',
    )!
    expect(parseMedia(next)).toMatchObject({
      kind: 'pdf',
      src: 'https://example.com/a.pdf',
      page: 2,
    })
    expect(emptyMediaKind(next)).toBeNull()
  })

  it('refuses an unsafe address and a non-media block', () => {
    expect(mediaCarrierWithSrc(EMPTY_VIDEO, 'javascript:alert(1)')).toBeNull()
    expect(mediaCarrierWithSrc(newColumnsMarkdown(2), 'https://example.com/a.mp4')).toBeNull()
    expect(emptyMediaKind('plain text')).toBeNull()
  })
})
