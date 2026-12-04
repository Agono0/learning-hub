/**
 * Telling a scan from a document with text (spec 18/15 TLR-001).
 *
 * The sample, the threshold, the mixed case and the one wording rule the reader depends on: on a scan an
 * empty result is "no text yet", not "no match".
 */
import { describe, expect, it } from 'vitest'
import {
  SCAN_TEXT_SHARE,
  documentTextState,
  samplePages,
  searchWording,
  type PageTextRecord,
} from '../src/pdf/text-state'

const page = (n: number, text: string, state?: PageTextRecord['state']): PageTextRecord => ({
  page: n,
  text,
  ...(state ? { state } : {}),
})

describe('which pages are sampled', () => {
  it('reads a short document whole and samples the first three plus a middle page otherwise', () => {
    expect(samplePages(0)).toEqual([])
    expect(samplePages(4)).toEqual([1, 2, 3, 4])
    expect(samplePages(400)).toEqual([1, 2, 3, 200])
    expect(samplePages(10)).toEqual([1, 2, 3, 5])
  })
})

describe('the state of a document', () => {
  it('is text when every page has words', () => {
    const report = documentTextState([page(1, 'one'), page(2, 'two'), page(3, 'three')])
    expect(report.state).toBe('text')
    expect(searchWording(report)).toBe('no-match')
  })

  it('is a scan when none of the sampled pages has text', () => {
    const report = documentTextState([
      page(1, '', 'image-only'),
      page(2, '', 'image-only'),
      page(3, '', 'image-only'),
      page(4, '', 'image-only'),
    ])
    expect(report.state).toBe('scan')
    expect(report.pagesWithoutText).toEqual([1, 2, 3, 4])
    // On a scan, nothing found is not the same as nothing there.
    expect(searchWording(report)).toBe('no-text-yet')
  })

  it('is a scan below the tenth of sampled pages, and mixed above it', () => {
    expect(SCAN_TEXT_SHARE).toBe(0.1)
    // One page of twelve carries text and none of the sampled pages does: under a tenth, so a scan.
    const mostlyScan = Array.from({ length: 12 }, (_, i) =>
      page(i + 1, i === 11 ? 'a page of words' : '', i === 11 ? 'text' : 'image-only'),
    )
    expect(documentTextState(mostlyScan).state).toBe('scan')
    // One page in four: above the threshold, so a document with some scans.
    const mixed = [page(1, 'words'), page(2, '', 'image-only'), page(3, '', 'image-only')]
    const report = documentTextState(mixed)
    expect(report.state).toBe('mixed')
    expect(report.pagesWithText).toEqual([1])
    expect(report.pagesWithoutText).toEqual([2, 3])
    expect(searchWording(report)).toBe('no-match')
  })

  it('reads the sample, not every page, so a huge scan costs nothing extra', () => {
    const pages = Array.from({ length: 400 }, (_, i) => page(i + 1, '', 'image-only'))
    const report = documentTextState(pages)
    expect(report.sampled).toEqual([1, 2, 3, 200])
    expect(report.state).toBe('scan')
  })

  it('treats a page the reader could not read as having no text', () => {
    expect(documentTextState([page(1, 'words'), page(2, 'guess', 'unreliable')]).state).toBe('text')
    expect(documentTextState([page(1, '   '), page(2, '\n')]).state).toBe('scan')
  })

  it('does not call a document with no pages loaded a scan', () => {
    const report = documentTextState([])
    expect(report.state).toBe('text')
    expect(report.sampled).toEqual([])
  })
})
