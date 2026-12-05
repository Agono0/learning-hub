import { describe, expect, it } from 'vitest'
import {
  EPUB_MAX_BYTES,
  acceptEpub,
  chaptersFromNav,
  imageSources,
  sanitizeChapter,
  storageOutcome,
} from '../src/reading/epub'

describe('EPUB import (EPB-001)', () => {
  it('a DRM file is refused with a reason', () => {
    expect(acceptEpub({ sizeBytes: 1000, drmProtected: true, hasNavigation: true })).toEqual({
      ok: false,
      reasonKey: 'l6.epub.drm',
    })
    expect(acceptEpub({ sizeBytes: 1000, drmProtected: false, hasNavigation: true })).toEqual({
      ok: true,
    })
  })

  it('the size limit follows the file rules', () => {
    expect(
      acceptEpub({ sizeBytes: EPUB_MAX_BYTES + 1, drmProtected: false, hasNavigation: true }),
    ).toEqual({
      ok: false,
      reasonKey: 'l6.epub.tooLarge',
    })
    expect(acceptEpub({ sizeBytes: 0, drmProtected: false, hasNavigation: false }).ok).toBe(false)
  })

  it('chapters come from the navigation file, not from file names', () => {
    const chapters = chaptersFromNav([
      { id: 'z.xhtml', title: 'Second', order: 2 },
      { id: 'a.xhtml', title: 'First', order: 1 },
    ])
    expect(chapters.map((c) => c.title)).toEqual(['First', 'Second'])
  })

  it('images load from inside the file only', () => {
    const scan = imageSources(
      ['images/cover.jpg', 'https://example.com/track.gif', '//cdn.test/a.png', 'missing.png'],
      ['images/cover.jpg'],
    )
    expect(scan.kept).toEqual(['images/cover.jpg'])
    expect(scan.dropped).toHaveLength(3)
  })

  it('scripts and inline handlers never run', () => {
    const result = sanitizeChapter('<p onclick="steal()">hi</p><script>bad()</script>')
    expect(result.removedScripts).toBe(1)
    expect(result.removedHandlers).toBe(1)
    expect(result.html).not.toContain('script')
    expect(result.html).not.toContain('onclick')
  })

  it('the original file is stored unchanged', () => {
    expect(storageOutcome()).toEqual({ stored: 'copy', original: 'unchanged' })
  })
})
