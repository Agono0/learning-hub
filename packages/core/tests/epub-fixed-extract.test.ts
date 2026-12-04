import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { extractEpubBytes } from '../src/ingest'
import { MAX_IMAGE_BYTES, MAX_PAGES, MAX_TOTAL_BYTES, planPages } from '../src/reading/epub-fixed'

/**
 * A real EPUB built in memory: a container, an OPF, page documents and the images themselves. The point of these tests
 * is that bytes come out of the archive, not a plan about bytes - so every assertion about a page checks the actual
 * content that was inflated.
 */
function epub(entries: Record<string, Uint8Array | string>): Uint8Array {
  const files: Record<string, Uint8Array> = {}
  for (const [path, value] of Object.entries(entries)) {
    files[path] = typeof value === 'string' ? strToU8(value) : value
  }
  return zipSync(files)
}

const container = (opfPath: string) => `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="${opfPath}" media-type="application/oebps-package+xml"/></rootfiles>
</container>`

/** A JPEG-shaped payload: the extractor never decodes it, so the bytes only have to be the bytes. */
function imageBytes(seed: number, length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  for (let i = 0; i < length; i += 1) bytes[i] = (seed + i * 31) % 256
  return bytes
}

const pageDoc = (imageHref: string, alt: string, text?: string) => `<?xml version="1.0"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${alt}</title></head>
<body><img src="${imageHref}" alt="${alt}"/>${text ? `<p>${text}</p>` : ''}</body></html>`

function fixedEpub(pages: number, pageSize = 1024): Uint8Array {
  const entries: Record<string, Uint8Array | string> = {
    mimetype: 'application/epub+zip',
    'META-INF/container.xml': container('OEBPS/content.opf'),
  }
  const items: string[] = []
  const refs: string[] = []
  for (let i = 1; i <= pages; i += 1) {
    entries[`OEBPS/p${i}.xhtml`] = pageDoc(
      `images/p${i}.jpg`,
      `صفحة ${i}`,
      i === 1 ? 'مثال ١: الكسور العشرية' : undefined,
    )
    entries[`OEBPS/images/p${i}.jpg`] = imageBytes(i, pageSize)
    items.push(`<item id="p${i}" href="p${i}.xhtml" media-type="application/xhtml+xml"/>`)
    items.push(`<item id="i${i}" href="images/p${i}.jpg" media-type="image/jpeg"/>`)
    refs.push(`<itemref idref="p${i}"/>`)
  }
  entries['OEBPS/content.opf'] = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>رياضيات الصف السادس</dc:title>
    <dc:creator>وزارة التربية</dc:creator>
    <meta property="rendition:layout">pre-paginated</meta>
  </metadata>
  <manifest>${items.join('')}</manifest>
  <spine>${refs.join('')}</spine>
</package>`
  return epub(entries)
}

function reflowEpub(): Uint8Array {
  return epub({
    mimetype: 'application/epub+zip',
    'META-INF/container.xml': container('OEBPS/content.opf'),
    'OEBPS/ch1.xhtml': `<?xml version="1.0"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>الفصل الأول</title></head>
<body><h1>الفصل الأول</h1><p>القراءة ليست مرور العين على الحروف، بل بناء معنى في الذاكرة.</p></body></html>`,
    'OEBPS/content.opf': `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>كتاب نصي</dc:title></metadata>
  <manifest><item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/></manifest>
  <spine><itemref idref="ch1"/></spine>
</package>`,
  })
}

describe('extractEpubBytes: layout', () => {
  it('reads pre-paginated from the OPF and returns the page images themselves', () => {
    const book = extractEpubBytes(fixedEpub(2))
    expect(book.layout).toBe('fixed')
    expect(book.title).toBe('رياضيات الصف السادس')
    expect(book.pages.ok).toBe(true)
    if (!book.pages.ok) throw new Error('expected pages')
    expect(book.pages.images).toHaveLength(2)
    const [first, second] = book.pages.images
    expect(first?.href).toBe('OEBPS/images/p1.jpg')
    expect(first?.mediaType).toBe('image/jpeg')
    expect(first?.byteLength).toBe(1024)
    expect(first?.alt).toBe('صفحة 1')
    // The bytes are the archive's bytes, not a size taken on trust.
    expect(Array.from(first?.bytes.slice(0, 4) ?? [])).toEqual(
      Array.from(imageBytes(1, 1024).slice(0, 4)),
    )
    expect(second?.href).toBe('OEBPS/images/p2.jpg')
    // A page document's text is kept as the text layer, so search still has something to find.
    expect(first?.textLayer).toContain('الكسور العشرية')
    expect(second?.textLayer).toBeNull()
  })

  it('keeps a reflowable book reflowable, with no pages', () => {
    const book = extractEpubBytes(reflowEpub())
    expect(book.layout).toBe('reflow')
    expect(book.pages.ok).toBe(true)
    if (!book.pages.ok) throw new Error('expected pages')
    expect(book.pages.images).toEqual([])
    expect(book.chapters).toHaveLength(1)
    expect(book.content).toContain('بناء معنى')
  })

  it('reads a spine of bare images as pages, with no chapters', () => {
    const book = extractEpubBytes(
      epub({
        mimetype: 'application/epub+zip',
        'META-INF/container.xml': container('OEBPS/content.opf'),
        'OEBPS/scan1.png': imageBytes(7, 512),
        'OEBPS/scan2.png': imageBytes(9, 512),
        'OEBPS/content.opf': `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>مسح ضوئي</dc:title></metadata>
  <manifest>
    <item id="s1" href="scan1.png" media-type="image/png"/>
    <item id="s2" href="scan2.png" media-type="image/png"/>
  </manifest>
  <spine><itemref idref="s1"/><itemref idref="s2"/></spine>
</package>`,
      }),
    )
    expect(book.layout).toBe('fixed')
    if (!book.pages.ok) throw new Error('expected pages')
    expect(book.pages.images.map((page) => page.href)).toEqual([
      'OEBPS/scan1.png',
      'OEBPS/scan2.png',
    ])
    expect(book.pages.images[0]?.mediaType).toBe('image/png')
    expect(book.chapters).toEqual([])
  })

  it('treats a page document that declares a viewport as a page even with no rendition:layout', () => {
    const book = extractEpubBytes(
      epub({
        mimetype: 'application/epub+zip',
        'META-INF/container.xml': container('OEBPS/content.opf'),
        'OEBPS/p1.xhtml': `<?xml version="1.0"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><meta name="viewport" content="width=1200, height=1600"/></head>
<body><img src="images/p1.jpg" alt="صفحة"/></body></html>`,
        'OEBPS/images/p1.jpg': imageBytes(3, 256),
        'OEBPS/content.opf': `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>بلا تصريح</dc:title></metadata>
  <manifest>
    <item id="p1" href="p1.xhtml" media-type="application/xhtml+xml"/>
    <item id="i1" href="images/p1.jpg" media-type="image/jpeg"/>
  </manifest>
  <spine><itemref idref="p1"/></spine>
</package>`,
      }),
    )
    expect(book.layout).toBe('fixed')
    if (!book.pages.ok) throw new Error('expected pages')
    expect(book.pages.images).toHaveLength(1)
  })
})

describe('extractEpubBytes: the bound', () => {
  it('refuses before reading a single page when the book is over the page cap', () => {
    const book = extractEpubBytes(fixedEpub(MAX_PAGES + 1, 16))
    expect(book.layout).toBe('fixed')
    expect(book.pages).toEqual({ ok: false, reasonKey: 'l6.epub.pagesOverLimit', href: null })
  })

  it('refuses a page past the per-image bound and names it', () => {
    const book = extractEpubBytes(fixedEpub(2, 2048), { maxImageBytes: 1024 })
    expect(book.pages).toEqual({
      ok: false,
      reasonKey: 'l6.epub.imageTooBig',
      href: 'OEBPS/images/p1.jpg',
    })
  })

  it('refuses a book past the total bound and names the page that crossed it', () => {
    const book = extractEpubBytes(fixedEpub(3, 1024), { maxTotalBytes: 1500 })
    expect(book.pages).toEqual({
      ok: false,
      reasonKey: 'l6.epub.totalTooBig',
      href: 'OEBPS/images/p2.jpg',
    })
  })

  it('agrees with planPages on the same limits', () => {
    const book = extractEpubBytes(fixedEpub(2, 1024))
    if (!book.pages.ok) throw new Error('expected pages')
    const metadata = book.pages.images.map((page) => ({ href: page.href, bytes: page.byteLength }))
    expect(planPages(metadata).ok).toBe(true)
    expect(planPages(metadata, { maxPages: 1 })).toEqual({
      ok: false,
      reasonKey: 'l6.epub.pagesOverLimit',
      href: null,
    })
    expect(planPages(metadata, { maxImageBytes: 512 })).toEqual({
      ok: false,
      reasonKey: 'l6.epub.imageTooBig',
      href: 'OEBPS/images/p1.jpg',
    })
    // The extractor's own bound is the same bound: MAX_TOTAL_BYTES is what it enforces when nothing is passed.
    expect(planPages(metadata, { maxTotalBytes: MAX_TOTAL_BYTES }).ok).toBe(true)
    expect(MAX_IMAGE_BYTES).toBeGreaterThan(1024)
  })
})
