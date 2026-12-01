import { describe, expect, it } from 'vitest'
import {
  BUNDLE_DIAGNOSTIC_ENTRIES,
  BUNDLE_EXCLUDED_BY_DEFAULT,
  BUNDLE_SECTIONS,
  bundleFile,
  bundlePreview,
  bundleSections,
  diagnosticEntries,
} from '../src/support/bundle'

describe('bundle sections', () => {
  it('carries the six sections and excludes titles by default', () => {
    const bundle = bundleSections({ included: BUNDLE_SECTIONS, includeTitles: false })
    expect(bundle.sections).toEqual(BUNDLE_SECTIONS)
    expect(bundle.titlesIncluded).toBe(false)
    expect(bundle.excluded).toEqual(BUNDLE_EXCLUDED_BY_DEFAULT)
    expect(bundle.titlesNeedTheSecondCheckbox).toBe(true)
  })

  it('includes titles only with the second checkbox', () => {
    const withTitles = bundleSections({ included: BUNDLE_SECTIONS, includeTitles: true })
    expect(withTitles.titlesIncluded).toBe(true)
    expect(withTitles.excluded).not.toContain('itemTitles')
    expect(withTitles.excluded).toContain('itemIds')
  })
})

describe('bundle preview', () => {
  it('shows every section and what titles reveal', () => {
    const preview = bundlePreview()
    expect(preview.showsEverySection).toBe(true)
    expect(preview.everySectionCanBeUnchecked).toBe(true)
    expect(preview.showsWhatTitlesReveal).toBe(true)
  })
})

describe('bundle file', () => {
  it('is saved locally with a random id and no secret', () => {
    const file = bundleFile({ randomId: 'r-1' })
    expect(file.files).toEqual(['bundle.json', 'summary.txt'])
    expect(file.savedLocally).toBe(true)
    expect(file.uploadedAutomatically).toBe(false)
    expect(file.randomId).toBe('r-1')
    expect(file.carriesASecret).toBe(false)
  })
})

describe('diagnostic entries', () => {
  it('caps at two hundred', () => {
    expect(BUNDLE_DIAGNOSTIC_ENTRIES).toBe(200)
    expect(diagnosticEntries({ available: 50 })).toBe(50)
    expect(diagnosticEntries({ available: 500 })).toBe(BUNDLE_DIAGNOSTIC_ENTRIES)
    expect(diagnosticEntries({ available: -1 })).toBe(0)
  })
})
