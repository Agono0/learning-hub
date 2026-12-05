/**
 * Site assets (spec 14.4 SIT-004).
 *
 * Pins: an oversized image is refused with its name, a font needs its licence line, the public
 * path carries the content hash, an external image is dropped unless its domain was opted in,
 * and a workspace image the site does not include never leaks its private path.
 */
import { describe, expect, it } from 'vitest'
import {
  assertPublishableAsset,
  embedPlaceholder,
  parseByteRange,
  rewriteSiteImages,
  siteAssetKind,
  siteAssetPath,
  thirdPartyRequests,
} from '../src/sites/assets'
import { SiteError } from '../src/sites/errors'

const MB = 1024 * 1024

describe('SIT-004 upload checks', () => {
  it('sorts files into image, font and media', () => {
    expect(siteAssetKind('image/png', 'a.png')).toBe('image')
    expect(siteAssetKind('font/woff2', 'a.woff2')).toBe('font')
    expect(siteAssetKind('application/octet-stream', 'a.ttf')).toBe('font')
    expect(siteAssetKind('video/mp4', 'a.mp4')).toBe('media')
    expect(siteAssetKind('text/html', 'a.html')).toBeNull()
  })

  it('refuses an oversized image with the file named', () => {
    expect(() =>
      assertPublishableAsset({ filename: 'hero.png', mime: 'image/png', bytes: 9 * MB }),
    ).toThrow(/"hero\.png"/)
    expect(() =>
      assertPublishableAsset({ filename: 'hero.png', mime: 'image/png', bytes: 9 * MB }),
    ).toThrow(SiteError)
  })

  it('refuses a font without a licence line, and takes one with it', () => {
    expect(() =>
      assertPublishableAsset({ filename: 'amiri.woff2', mime: 'font/woff2', bytes: 100 }),
    ).toThrow(/licence/)
    expect(
      assertPublishableAsset({
        filename: 'amiri.woff2',
        mime: 'font/woff2',
        bytes: 100,
        licence: 'OFL 1.1',
      }),
    ).toBe('font')
  })

  it('refuses a type a site does not serve', () => {
    expect(() =>
      assertPublishableAsset({ filename: 'page.html', mime: 'text/html', bytes: 10 }),
    ).toThrow(SiteError)
  })
})

describe('SIT-004 asset path', () => {
  it('carries the content hash, so a changed file gets a new address', () => {
    const a = siteAssetPath('aaaabbbbccccdddd0000', 'Cover Photo.PNG')
    const b = siteAssetPath('11112222333344445555', 'Cover Photo.PNG')
    expect(a).toBe('aaaabbbbccccdddd-cover-photo.png')
    expect(a).not.toBe(b)
  })
})

describe('SIT-004 third party by default', () => {
  const md = [
    '![cover](/api/images/12)',
    '![chart](https://cdn.example.com/chart.png)',
    '![tracking](https://evil.example.net/pixel.gif)',
    '[a link](https://example.com/story)',
  ].join('\n')

  it('lists the domains a page would contact, and images only', () => {
    expect(thirdPartyRequests(md).map((r) => r.domain)).toEqual([
      'cdn.example.com',
      'evil.example.net',
    ])
  })

  it('drops a third-party image unless its domain was opted in', () => {
    const open = rewriteSiteImages(md, {
      assets: new Map(),
      basePath: '/s/s_abc',
      allowedDomains: ['cdn.example.com'],
    })
    expect(open.markdown).toContain('https://cdn.example.com/chart.png')
    expect(open.markdown).not.toContain('evil.example.net/pixel.gif')
    expect(open.markdown).toContain(embedPlaceholder('tracking', 'evil.example.net'))
    expect(open.blocked).toEqual(['/api/images/12', 'evil.example.net'])
  })

  it('serves an included workspace image from the site and drops the rest to alt text', () => {
    const out = rewriteSiteImages('![cover](/api/images/12) and ![other](/api/images/99)', {
      assets: new Map([['/api/images/12', 'hash123-cover.png']]),
      basePath: '/s/s_abc',
      allowedDomains: [],
    })
    expect(out.markdown).toContain('![cover](/s/s_abc/assets/hash123-cover.png)')
    expect(out.markdown).not.toContain('/api/images/99')
    expect(out.markdown).toContain('other')
  })
})

describe('SIT-004 range requests', () => {
  it('parses the common forms and refuses nonsense', () => {
    expect(parseByteRange(null, 100)).toEqual({ start: 0, end: 99 })
    expect(parseByteRange('bytes=10-19', 100)).toEqual({ start: 10, end: 19 })
    expect(parseByteRange('bytes=90-', 100)).toEqual({ start: 90, end: 99 })
    expect(parseByteRange('bytes=-10', 100)).toEqual({ start: 90, end: 99 })
    expect(parseByteRange('bytes=10-999', 100)).toEqual({ start: 10, end: 99 })
    expect(parseByteRange('bytes=100-200', 100)).toBeNull()
    expect(parseByteRange('bytes=20-10', 100)).toBeNull()
    expect(parseByteRange('nonsense', 100)).toBeNull()
  })
})
