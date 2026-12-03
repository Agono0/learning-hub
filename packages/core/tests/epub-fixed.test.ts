import { describe, expect, it } from 'vitest'
import {
  MAX_IMAGE_BYTES,
  MAX_PAGES,
  detectLayout,
  decodeHref,
  imageOnlyNotice,
  planPages,
  shortSectionSummary,
  textOptions,
  type PageImage,
} from '../src/reading/epub-fixed'

function page(over: Partial<PageImage> = {}): PageImage {
  return { href: 'page1.jpg', bytes: 1024, ...over }
}

describe('fixed layout EPUB (EPB-004)', () => {
  it('layout is read from the OPF metadata and the page viewport', () => {
    expect(detectLayout({ renditionLayout: 'pre-paginated' })).toBe('fixed')
    expect(detectLayout({ viewport: 'width=1200, height=1600' })).toBe('fixed')
    expect(detectLayout({ renditionLayout: 'reflowable' })).toBe('reflow')
    expect(detectLayout({})).toBe('reflow')
    // A spine of bare images is a scan or a comic, even with no rendition:layout and no viewport.
    expect(detectLayout({ spineIsImages: true })).toBe('fixed')
    expect(detectLayout({ spineIsImages: false })).toBe('reflow')
  })

  it('a percent that is not a valid escape is used as it is', () => {
    expect(decodeHref('100%.xhtml')).toBe('100%.xhtml')
    expect(decodeHref('a%20b.xhtml')).toBe('a b.xhtml')
  })

  it('pages are bounded before anything is stored', () => {
    expect(planPages([page()])).toEqual({ ok: true, pages: [page()], noticeKey: null })
    const tooMany = planPages(Array.from({ length: MAX_PAGES + 1 }, () => page()))
    expect(tooMany).toEqual({ ok: false, reasonKey: 'l6.epub.pagesOverLimit', href: null })
    const big = planPages([page({ href: 'huge.jpg', bytes: MAX_IMAGE_BYTES + 1 })])
    expect(big).toEqual({ ok: false, reasonKey: 'l6.epub.imageTooBig', href: 'huge.jpg' })
  })

  it('text options are disabled for a fixed book with the reason', () => {
    expect(textOptions('fixed')).toEqual({ editable: false, noteKey: 'l6.epub.fixedNoTextOptions' })
    expect(textOptions('reflow')).toEqual({ editable: true, noteKey: null })
  })

  it('an image only book says it has no text, and dropped sections are counted', () => {
    expect(imageOnlyNotice(false)).toBe('l6.epub.noText')
    expect(imageOnlyNotice(true)).toBeNull()
    expect(shortSectionSummary(2)).toBe('l6.epub.shortSections')
    expect(shortSectionSummary(0)).toBeNull()
  })
})
