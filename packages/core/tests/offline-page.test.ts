import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  AA_CONTRAST,
  MIN_TARGET_PX,
  OFFLINE_COLORS,
  OFFLINE_PAGE_CONTENT,
  OFFLINE_URL,
  checkOfflinePage,
  contrastRatio,
  renderOfflinePage,
} from '../src/platform/offline-page'

const page = renderOfflinePage()

describe('offline page', () => {
  it('keeps the shipped colours above the AA floor', () => {
    const heading = contrastRatio(OFFLINE_COLORS.heading, OFFLINE_COLORS.background)
    const body = contrastRatio(OFFLINE_COLORS.body, OFFLINE_COLORS.background)
    expect(heading).toBeCloseTo(13.75, 2)
    expect(body).toBeCloseTo(5.95, 2)
    expect(heading).toBeGreaterThanOrEqual(AA_CONTRAST)
    expect(body).toBeGreaterThanOrEqual(AA_CONTRAST)
  })

  it('carries both languages, each with its own lang and dir', () => {
    expect(page).toContain('lang="en" dir="ltr"')
    expect(page).toContain('lang="ar" dir="rtl"')
    expect(page).toContain(OFFLINE_PAGE_CONTENT.ar.heading)
  })

  it('has exactly one h1 and one main landmark', () => {
    expect(page.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(page.match(/<main[\s>]/g)).toHaveLength(1)
  })

  it('offers a real retry button at the minimum target size', () => {
    expect(page).toContain('onclick="location.reload()"')
    expect(page).toContain(`min-width: ${MIN_TARGET_PX}px`)
    expect(page).toContain(`min-height: ${MIN_TARGET_PX}px`)
  })

  it('needs no other file: no external asset and no script block', () => {
    expect(page).not.toMatch(/<script[\s>]/)
    expect(page).not.toMatch(/@font-face|fonts\.googleapis|src="http/)
  })

  it('states what still works offline', () => {
    expect(page).toContain(OFFLINE_PAGE_CONTENT.en.works[0])
    expect(page).toContain(OFFLINE_PAGE_CONTENT.ar.works[0])
  })

  it('passes its own checks', () => {
    expect(checkOfflinePage(page)).toEqual([])
  })

  it('flags a page that lost the Arabic direction and the retry handler', () => {
    const broken = page.replaceAll('dir="rtl"', '').replaceAll('onclick="location.reload()"', '')
    const codes = checkOfflinePage(broken).map((f) => f.code)
    expect(codes).toContain('offline_ar_dir')
    expect(codes).toContain('offline_retry')
  })

  it('flags a page with two h1s and an external font', () => {
    const broken = page
      .replace('<h1>', '<h1>a</h1><h1>')
      .replace('</style>', '@font-face{}</style>')
    const codes = checkOfflinePage(broken).map((f) => f.code)
    expect(codes).toContain('offline_h1_count')
    expect(codes).toContain('offline_external_asset')
  })

  it('is the file the worker precaches', () => {
    expect(OFFLINE_URL).toBe('/offline')
  })

  it('is the file that actually ships, not a stale copy of an older page', () => {
    // The renderer owns the page and `apps/web/public/offline.html` is what the
    // worker precaches. They drifted once: the shipped file kept a bare
    // English-only page with no retry button while the renderer grew both
    // languages, the works list and the 44px target. Offline is the one moment
    // a learner cannot reload their way out of that, so the two are pinned.
    const shipped = readFileSync(
      new URL('../../../apps/web/public/offline.html', import.meta.url),
      'utf8',
    )
    // Prettier reflows the shipped file (it moves the space that follows a tag),
    // so whitespace next to a tag is not part of the comparison. A changed word,
    // attribute or element still fails.
    const shape = (html: string) =>
      html.replace(/>\s+/g, '>').replace(/\s+</g, '<').replace(/\s+/g, ' ').trim()
    expect(shape(shipped)).toBe(shape(renderOfflinePage()))
  })

  it('does not print the same heading twice over the English block', () => {
    // The h1 is the document title. When it carried the English heading as well,
    // the English side showed "You're offline" twice before the paragraph.
    const codes = checkOfflinePage(page).map((f) => f.code)
    expect(codes).not.toContain('offline_heading_repeat')
    const repeated = page.replace(
      `<h1>${OFFLINE_PAGE_CONTENT.en.title}</h1>`,
      `<h1>${OFFLINE_PAGE_CONTENT.en.heading}</h1>`,
    )
    expect(repeated).not.toBe(page)
    expect(checkOfflinePage(repeated).map((f) => f.code)).toContain('offline_heading_repeat')
  })

  it('flags a page without the notch-safe viewport and padding', () => {
    const broken = page
      .replaceAll('viewport-fit=cover', '')
      .replaceAll('env(safe-area-inset-left)', '')
    const codes = checkOfflinePage(broken).map((f) => f.code)
    expect(codes).toContain('offline_viewport_cover')
    expect(codes).toContain('offline_safe_area')
  })

  it('is the file that actually ships, not a stale copy of an older page', () => {
    // The renderer owns the page and `apps/web/public/offline.html` is what the
    // worker precaches. They drifted once: the shipped file kept a bare
    // English-only page with no retry button while the renderer grew both
    // languages, the works list and the 44px target. Offline is the one moment
    // a learner cannot reload their way out of that, so the two are pinned.
    const shipped = readFileSync(
      new URL('../../../apps/web/public/offline.html', import.meta.url),
      'utf8',
    )
    // Prettier reflows the shipped file (it moves the space that follows a tag),
    // so whitespace next to a tag is not part of the comparison. A changed word,
    // attribute or element still fails.
    const shape = (html: string) =>
      html.replace(/>\s+/g, '>').replace(/\s+</g, '<').replace(/\s+/g, ' ').trim()
    expect(shape(shipped)).toBe(shape(renderOfflinePage()))
  })

  it('does not print the same heading twice over the English block', () => {
    // The h1 is the document title. When it carried the English heading as well,
    // the English side showed "You're offline" twice before the paragraph.
    const codes = checkOfflinePage(page).map((f) => f.code)
    expect(codes).not.toContain('offline_heading_repeat')
    const repeated = page.replace(
      `<h1>${OFFLINE_PAGE_CONTENT.en.title}</h1>`,
      `<h1>${OFFLINE_PAGE_CONTENT.en.heading}</h1>`,
    )
    expect(repeated).not.toBe(page)
    expect(checkOfflinePage(repeated).map((f) => f.code)).toContain('offline_heading_repeat')
  })

  it('flags a page without the notch-safe viewport and padding', () => {
    const broken = page
      .replaceAll('viewport-fit=cover', '')
      .replaceAll('env(safe-area-inset-left)', '')
    const codes = checkOfflinePage(broken).map((f) => f.code)
    expect(codes).toContain('offline_viewport_cover')
    expect(codes).toContain('offline_safe_area')
  })
})
