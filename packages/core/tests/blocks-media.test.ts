import { describe, expect, it } from 'vitest'
import {
  allowHost,
  fileTooLarge,
  formatFileSize,
  hostAllowed,
  imagesMissingAlt,
  mediaLineCount,
  parseMedia,
  safeMediaSrc,
} from '../src/blocks/media'
import { joinSegments, splitSegments } from '../src/blocks/live-preview'
import { ar } from '../src/i18n/catalogs/ar'

const car = (type: string, props: object) => `<!--lh:block ${JSON.stringify({ type, props })}-->`

describe('safeMediaSrc', () => {
  it('accepts web addresses and relative asset paths', () => {
    expect(safeMediaSrc('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png')
    expect(safeMediaSrc('assets/a b'.replace(' ', '%20'))).toBe('assets/a%20b')
    expect(safeMediaSrc('./assets/a.png')).toBe('assets/a.png')
  })
  it('refuses scripts, data, files, blobs, escapes and protocol-relative addresses', () => {
    for (const bad of [
      'javascript:alert(1)',
      'data:image/svg+xml,<svg/>',
      'file:///etc/passwd',
      'blob:https://x.test/1',
      '//evil.test/a.png',
      '../secret.png',
      'assets/../../x',
      'a\\b',
      'https://u:p@x.test/a',
      '',
    ])
      expect(safeMediaSrc(bad)).toBeNull()
  })
})

describe('media segments', () => {
  it('reads an own-line image, a carrier plus image, and media carriers', () => {
    const md = [
      'text',
      '![صورة](assets/a.png)',
      car('image', { caption: 'c' }),
      '![alt](assets/b.png)',
      car('video', { src: 'assets/v.mp4' }),
      'end',
    ].join('\n')
    const segs = splitSegments(md)
    expect(segs.map((s) => s.kind)).toEqual(['paragraph', 'media', 'media', 'media', 'paragraph'])
    expect(segs[2]!.text.split('\n')).toHaveLength(2)
    expect(joinSegments(segs)).toBe(md)
  })

  it('does not start a media block from an image carrier with no image line', () => {
    expect(mediaLineCount([car('image', {}), 'plain'], 0)).toBe(0)
    expect(splitSegments(car('image', {})).map((s) => s.kind)).toEqual(['paragraph'])
  })

  it('does not take an image inside a sentence', () => {
    expect(splitSegments('see ![a](assets/x.png) here').map((s) => s.kind)).toEqual(['paragraph'])
  })
})

describe('parseMedia', () => {
  it('parses image props from the carrier and the image line', () => {
    const c = parseMedia(
      `${car('image', { caption: 'شرح', width: 320, align: 'end', href: 'https://example.com' })}\n![وصف](assets/p.png)`,
    )!
    expect(c).toMatchObject({
      kind: 'image',
      src: 'assets/p.png',
      external: false,
      alt: 'وصف',
      caption: 'شرح',
      width: 320,
      align: 'end',
      href: 'https://example.com/',
    })
  })

  it('marks external images with their host and drops an unsafe link target', () => {
    const c = parseMedia(
      `${car('image', { href: 'javascript:alert(1)' })}\n![x](https://CDN.Example.com/a.png)`,
    )!
    expect(c.external).toBe(true)
    expect(c.host).toBe('cdn.example.com')
    expect(c.href).toBeNull()
  })

  it('returns null for an unsafe source', () => {
    expect(parseMedia('![x](javascript:alert(1))')).toBeNull()
    expect(parseMedia(car('video', { src: 'data:video/mp4;base64,AA' }))).toBeNull()
  })

  it('reads video start, pdf page, and file name and size', () => {
    expect(parseMedia(car('video', { src: 'assets/v.mp4', startAt: 90 }))!.startAt).toBe(90)
    expect(parseMedia(car('pdf', { src: 'assets/d.pdf', page: 3.9 }))!.page).toBe(3)
    expect(parseMedia(car('pdf', { src: 'assets/d.pdf', page: 0 }))!.page).toBeNull()
    expect(parseMedia(car('file', { src: 'assets/x/report.zip', size: 2048 }))).toMatchObject({
      kind: 'file',
      name: 'report.zip',
      size: 2048,
    })
  })

  it('lists images with no alt text for the accessibility check', () => {
    expect(imagesMissingAlt(['![](assets/a.png)', '![ok](assets/b.png)', 'text'])).toEqual([0])
  })
})

describe('host consent and file helpers', () => {
  it('allows a host once and treats local sources as allowed', () => {
    expect(hostAllowed([], 'cdn.example.com')).toBe(false)
    const list = allowHost([], 'CDN.example.com')
    expect(list).toEqual(['cdn.example.com'])
    expect(hostAllowed(list, 'cdn.example.com')).toBe(true)
    expect(allowHost(list, 'cdn.example.com')).toEqual(list)
    expect(hostAllowed([], '')).toBe(true)
  })
  it('caps files at 50 MB by default and formats sizes', () => {
    expect(fileTooLarge(50 * 1024 * 1024)).toBe(false)
    expect(fileTooLarge(50 * 1024 * 1024 + 1)).toBe(true)
    expect(fileTooLarge(11, 10)).toBe(true)
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB')
  })
})

describe('media strings', () => {
  it('has Arabic text for every key', () => {
    for (const k of ['consent', 'consentAllow', 'video', 'audio', 'pdf', 'file'])
      expect(ar[`editor.render.media.${k}`]).toMatch(/[\u0600-\u06FF]/)
  })
})
