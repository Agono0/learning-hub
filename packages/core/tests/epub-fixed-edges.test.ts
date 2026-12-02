import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { extractEpubBytes } from '../src/ingest'
import { parseProgression } from '../src/reading/epub-fixed'

/** Small real EPUBs built in memory, so every assertion is about bytes that came out of an archive. */
function build(opf: string, files: Record<string, string | Uint8Array>): Uint8Array {
  const entries: Record<string, Uint8Array> = {
    mimetype: strToU8('application/epub+zip'),
    'META-INF/container.xml': strToU8(
      '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    ),
    'OEBPS/content.opf': strToU8(opf),
  }
  for (const [path, value] of Object.entries(files)) entries[`OEBPS/${path}`] = typeof value === 'string' ? strToU8(value) : value
  return zipSync(entries)
}

const opf = (manifest: string, spine: string, spineAttrs = '', meta = '') => `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>T</dc:title>${meta}</metadata>
<manifest>${manifest}</manifest><spine ${spineAttrs}>${spine}</spine></package>`

const chapter = (text: string) => `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>c</title></head><body><p>${text}</p></body></html>`
const LONG = 'A section with comfortably more than twenty characters of text.'

describe('parseProgression', () => {
  it('accepts rtl and ltr in any case and nothing else', () => {
    expect(parseProgression('rtl')).toBe('rtl')
    expect(parseProgression(' LTR ')).toBe('ltr')
    expect(parseProgression('default')).toBeNull()
    expect(parseProgression('')).toBeNull()
    expect(parseProgression(null)).toBeNull()
    expect(parseProgression(undefined)).toBeNull()
  })
})

describe('a manifest address with a bare percent sign', () => {
  it('imports 100%.xhtml as written instead of throwing a URIError', () => {
    const bytes = build(
      opf('<item id="a" href="100%.xhtml" media-type="application/xhtml+xml"/>', '<itemref idref="a"/>'),
      { '100%.xhtml': chapter(LONG) },
    )
    const result = extractEpubBytes(bytes)
    expect(result.chapters).toHaveLength(1)
    expect(result.chapters[0].content).toContain('comfortably')
  })
  it('still decodes a valid escape', () => {
    const bytes = build(
      opf('<item id="a" href="my%20chapter.xhtml" media-type="application/xhtml+xml"/>', '<itemref idref="a"/>'),
      { 'my chapter.xhtml': chapter(LONG) },
    )
    expect(extractEpubBytes(bytes).chapters).toHaveLength(1)
  })
})

describe('short sections', () => {
  const items = (n: number) =>
    Array.from({ length: n }, (_, i) => `<item id="c${i}" href="c${i}.xhtml" media-type="application/xhtml+xml"/>`).join('')
  const refs = (n: number) => Array.from({ length: n }, (_, i) => `<itemref idref="c${i}"/>`).join('')

  it('counts the sections it drops', () => {
    const bytes = build(opf(items(4), refs(4)), {
      'c0.xhtml': chapter('Dedication'),
      'c1.xhtml': chapter(LONG),
      'c2.xhtml': chapter('Short'),
      'c3.xhtml': chapter(LONG + ' Second.'),
    })
    const result = extractEpubBytes(bytes)
    expect(result.chapters).toHaveLength(2)
    expect(result.skippedSections).toBe(2)
  })
  it('keeps a section of exactly the minimum length', () => {
    const exactly = 'x'.repeat(20)
    const bytes = build(opf(items(1), refs(1)), { 'c0.xhtml': chapter(exactly) })
    const result = extractEpubBytes(bytes)
    expect(result.chapters).toHaveLength(1)
    expect(result.skippedSections).toBe(0)
  })
  it('reports zero when nothing was dropped', () => {
    const bytes = build(opf(items(1), refs(1)), { 'c0.xhtml': chapter(LONG) })
    expect(extractEpubBytes(bytes).skippedSections).toBe(0)
  })
})

describe('spine progression and the no-text notice', () => {
  const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4])
  const imageBook = (spineAttrs: string) =>
    build(
      opf(
        '<item id="i1" href="p1.png" media-type="image/png"/><item id="i2" href="p2.png" media-type="image/png"/>',
        '<itemref idref="i1"/><itemref idref="i2"/>',
        spineAttrs,
      ),
      { 'p1.png': png, 'p2.png': png },
    )

  it('reads the declared page order from the spine', () => {
    expect(extractEpubBytes(imageBook('page-progression-direction="rtl"')).progression).toBe('rtl')
    expect(extractEpubBytes(imageBook('page-progression-direction="ltr"')).progression).toBe('ltr')
  })
  it('says nothing when the spine declares nothing', () => {
    expect(extractEpubBytes(imageBook('')).progression).toBeNull()
    expect(extractEpubBytes(imageBook('page-progression-direction="default"')).progression).toBeNull()
  })
  it('opens an image-only book as pages with the no-text notice', () => {
    const result = extractEpubBytes(imageBook(''))
    expect(result.layout).toBe('fixed')
    expect(result.pages.ok && result.pages.images).toHaveLength(2)
    expect(result.pages.ok && result.pages.noticeKey).toBe('l6.epub.noText')
  })
  it('gives no notice when a page carries text', () => {
    const html = `<html xmlns="http://www.w3.org/1999/xhtml"><head><meta name="viewport" content="width=800,height=1200"/></head><body><img src="p1.png" alt="x"/><p>${LONG}</p></body></html>`
    const bytes = build(
      opf(
        '<item id="a" href="a.xhtml" media-type="application/xhtml+xml"/>',
        '<itemref idref="a"/>',
        '',
        '<meta property="rendition:layout">pre-paginated</meta>',
      ),
      { 'a.xhtml': html, 'p1.png': png },
    )
    const result = extractEpubBytes(bytes)
    expect(result.pages.ok && result.pages.noticeKey).toBeNull()
  })
})
