import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { extractEpubBytes } from '../src/ingest'
import { buildBook } from '../src/reading/reader-book'

/**
 * The book's own navigation tree reaches the stored structure (18/25 EPB-001/002, slice S5-RV5B).
 *
 * The defect these tests hold shut: the importer read the spine and each chapter's first heading, and never opened
 * the navigation document. A book whose nav.xhtml (or NCX) nests parts over chapters but whose pages carry no
 * headings imported flat - chapters titled "Section N", parts and sections gone.
 */

function epub(entries: Record<string, string>): Uint8Array {
  const files: Record<string, Uint8Array> = {}
  for (const [path, value] of Object.entries(entries)) files[path] = strToU8(value)
  return zipSync(files)
}

const container = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`

const opfHead = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>A Navigated Book</dc:title>
  </metadata>`

const xhtml = (inner: string, title = 'chapter') => `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title></head><body>${inner}</body></html>`

const prose = (words: string) =>
  `<p>${words} enough words to clear the minimum chapter length for the import.</p>`

/** Two parts over five chapters, sections under three of them, declared only in nav.xhtml. */
function navXhtmlEpub(): Uint8Array {
  const chapters = ['c1', 'c2', 'c3', 'c4', 'c5'].map(
    (id) => `<item id="${id}" href="text/${id}.xhtml" media-type="application/xhtml+xml"/>`,
  )
  return epub({
    mimetype: 'application/epub+zip',
    'META-INF/container.xml': container,
    'OEBPS/content.opf': `${opfHead}
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    ${chapters.join('\n    ')}
  </manifest>
  <spine>
    <itemref idref="c1"/><itemref idref="c2"/><itemref idref="c3"/><itemref idref="c4"/><itemref idref="c5"/>
  </spine>
</package>`,
    'OEBPS/nav.xhtml': `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body>
<nav epub:type="toc"><ol>
  <li><span>Part One</span><ol>
    <li><a href="text/c1.xhtml">Chapter 1: Survey</a><ol>
      <li><a href="text/c1.xhtml#alpha">1.1 Scanning</a></li>
      <li><a href="text/c1.xhtml#beta">1.2 Questioning</a></li>
    </ol></li>
    <li><a href="text/c2.xhtml">Chapter 2: Read</a><ol>
      <li><a href="text/c2.xhtml#gamma">2.1 Reciting</a></li>
    </ol></li>
    <li><a href="text/c3.xhtml">Chapter 3: Review</a></li>
  </ol></li>
  <li><span>Part Two</span><ol>
    <li><a href="text/c4.xhtml">Chapter 4: Practice</a><ol>
      <li><a href="text/c4.xhtml#delta">4.1 Drilling</a></li>
    </ol></li>
    <li><a href="text/c5.xhtml">Chapter 5: Rest</a></li>
  </ol></li>
</ol></nav>
</body></html>`,
    // The pages carry almost no headings: without the nav this book imports as five flat "Section N" rows.
    'OEBPS/text/c1.xhtml': xhtml(`
      ${prose('Survey opens the book with')}
      <h2>1.1 Scanning</h2>
      ${prose('Scanning is the first move,')}
      <h2>1.2 Questioning</h2>
      ${prose('Questioning turns a heading into')}
    `),
    'OEBPS/text/c2.xhtml': xhtml(prose('Reading is one section at a time,')),
    'OEBPS/text/c3.xhtml': xhtml(prose('Review closes the loop with')),
    'OEBPS/text/c4.xhtml': xhtml(`
      ${prose('Practice makes the method')}
      <h2>4.1 Drilling</h2>
      ${prose('Drilling fixes the skill with')}
    `),
    'OEBPS/text/c5.xhtml': xhtml(prose('Rest is part of the work,')),
  })
}

/** The same idea declared in an NCX only, with the part naming its own page. */
function ncxOnlyEpub(): Uint8Array {
  return epub({
    mimetype: 'application/epub+zip',
    'META-INF/container.xml': container,
    'OEBPS/content.opf': `${opfHead}
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="p1" href="text/p1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="text/c2.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="p1"/><itemref idref="c1"/><itemref idref="c2"/>
  </spine>
</package>`,
    'OEBPS/toc.ncx': `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/">
<navMap>
  <navPoint id="n1"><navLabel><text>Part I: Roots</text></navLabel><content src="text/p1.xhtml"/>
    <navPoint id="n1-1"><navLabel><text>Chapter 1: Soil</text></navLabel><content src="text/c1.xhtml"/>
      <navPoint id="n1-1-1"><navLabel><text>1.1 Tilling</text></navLabel><content src="text/c1.xhtml#till"/></navPoint>
    </navPoint>
  </navPoint>
  <navPoint id="n2"><navLabel><text>Chapter 2: Water</text></navLabel><content src="text/c2.xhtml"/></navPoint>
</navMap>
</ncx>`,
    'OEBPS/text/p1.xhtml': xhtml(prose('The part opens with its own page and')),
    'OEBPS/text/c1.xhtml': xhtml(`
      <h1>Chapter 1: Soil</h1>
      ${prose('Soil is where the method starts,')}
      <h2>1.1 Tilling</h2>
      ${prose('Tilling turns the ground with')}
    `),
    'OEBPS/text/c2.xhtml': xhtml(`
      <h1>Chapter 2: Water</h1>
      ${prose('Water carries the method through,')}
      <h2>2.1 Pouring</h2>
      ${prose('Pouring measures the drink with')}
    `),
  })
}

describe('a book whose structure lives only in nav.xhtml', () => {
  const extracted = extractEpubBytes(navXhtmlEpub())
  const book = buildBook({
    title: extracted.title,
    author: extracted.author,
    chapters: extracted.chapters,
  })

  it('titles the chapters from the navigation labels, not from headings the pages do not have', () => {
    expect(extracted.chapters.map((chapter) => chapter.title)).toEqual([
      'Chapter 1: Survey',
      'Chapter 2: Read',
      'Chapter 3: Review',
      'Chapter 4: Practice',
      'Chapter 5: Rest',
    ])
  })

  it('nests every chapter one level under its part', () => {
    expect(extracted.chapters.map((chapter) => chapter.depth)).toEqual([1, 1, 1, 1, 1])
    expect(book.chapters.map((chapter) => chapter.depth)).toEqual([1, 1, 1, 1, 1])
  })

  it('reads the sections the nav nests inside each chapter, one step further in', () => {
    expect(extracted.chapters[0]!.sections?.map((section) => section.title)).toEqual([
      '1.1 Scanning',
      '1.2 Questioning',
    ])
    expect(extracted.chapters[1]!.sections?.map((section) => section.title)).toEqual([
      '2.1 Reciting',
    ])
    expect(extracted.chapters[3]!.sections?.map((section) => section.title)).toEqual([
      '4.1 Drilling',
    ])
    // A chapter the nav nests nothing inside keeps no nav sections, so its headings still speak for it.
    expect(extracted.chapters[2]!.sections).toBeUndefined()
    expect(extracted.chapters[4]!.sections).toBeUndefined()
  })

  it('points a section at its heading when the page has one, and at the chapter start when it does not', () => {
    const [c1, c2, , c4] = extracted.chapters
    for (const section of c1!.sections!) {
      expect(c1!.content.slice(section.offset).startsWith('## ')).toBe(true)
      expect(c1!.content.slice(section.offset).split('\n')[0]).toContain(section.title)
    }
    for (const section of c4!.sections!) {
      expect(c4!.content.slice(section.offset).startsWith('## ')).toBe(true)
    }
    // "2.1 Reciting" names a place no heading states: offset 0 is the closest honest pointer.
    expect(c2!.sections).toEqual([
      { id: '2-1-reciting', title: '2.1 Reciting', level: 3, offset: 0 },
    ])
  })

  it('draws the contents as the tree the nav declares', () => {
    expect(book.toc.map((row) => row.title)).toEqual([
      'Chapter 1: Survey',
      '1.1 Scanning',
      '1.2 Questioning',
      'Chapter 2: Read',
      '2.1 Reciting',
      'Chapter 3: Review',
      'Chapter 4: Practice',
      '4.1 Drilling',
      'Chapter 5: Rest',
    ])
    expect(book.toc.map((row) => row.depth)).toEqual([1, 2, 2, 1, 2, 1, 1, 2, 1])
    expect(book.toc.map((row) => row.ordinal)).toEqual([0, 0, 0, 1, 1, 2, 3, 3, 4])
  })
})

describe('a book with an NCX only', () => {
  const extracted = extractEpubBytes(ncxOnlyEpub())
  const book = buildBook({
    title: extracted.title,
    author: extracted.author,
    chapters: extracted.chapters,
  })

  it('reads titles and nesting out of the navPoint tree, a part page included', () => {
    expect(extracted.chapters.map((chapter) => chapter.title)).toEqual([
      'Part I: Roots',
      'Chapter 1: Soil',
      'Chapter 2: Water',
    ])
    expect(extracted.chapters.map((chapter) => chapter.depth)).toEqual([0, 1, 0])
    expect(extracted.chapters[1]!.sections).toEqual([
      { id: '1-1-tilling', title: '1.1 Tilling', level: 3, offset: expect.any(Number) },
    ])
    const mark = extracted.chapters[1]!
    expect(mark.content.slice(mark.sections![0]!.offset).startsWith('## 1.1 Tilling')).toBe(true)
  })

  it("still treats a chapter's opening heading as its own title, listed once", () => {
    // The nav names no sections for chapter 2, so its own headings speak: the opening `Chapter 2: Water` is the
    // chapter row, and only `2.1 Pouring` is a section under it.
    const rows = book.toc.filter((row) => row.title === 'Chapter 2: Water')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ ordinal: 2, depth: 0, offset: 0 })
    expect(book.toc.map((row) => row.title)).toEqual([
      'Part I: Roots',
      'Chapter 1: Soil',
      '1.1 Tilling',
      'Chapter 2: Water',
      '2.1 Pouring',
    ])
    expect(book.toc.map((row) => row.depth)).toEqual([0, 1, 2, 0, 1])
  })
})

describe('the navigation document fallback order', () => {
  it('prefers nav.xhtml when the book declares both', () => {
    const bytes = epub({
      mimetype: 'application/epub+zip',
      'META-INF/container.xml': container,
      'OEBPS/content.opf': `${opfHead}
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="ncx"><itemref idref="c1"/></spine>
</package>`,
      'OEBPS/nav.xhtml': `<?xml version="1.0"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body>
<nav epub:type="toc"><ol><li><a href="text/c1.xhtml">From The Nav</a></li></ol></nav>
</body></html>`,
      'OEBPS/toc.ncx': `<?xml version="1.0"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/">
<navMap><navPoint id="n1"><navLabel><text>From The NCX</text></navLabel><content src="text/c1.xhtml"/></navPoint></navMap>
</ncx>`,
      'OEBPS/text/c1.xhtml': xhtml(prose('The one and only chapter has')),
    })
    const extracted = extractEpubBytes(bytes)
    expect(extracted.chapters.map((chapter) => chapter.title)).toEqual(['From The Nav'])
  })

  it('behaves exactly as today when the book has no navigation document at all', () => {
    const bytes = epub({
      mimetype: 'application/epub+zip',
      'META-INF/container.xml': container,
      'OEBPS/content.opf': `${opfHead}
  <manifest>
    <item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="text/c2.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine><itemref idref="c1"/><itemref idref="c2"/></spine>
</package>`,
      'OEBPS/text/c1.xhtml': xhtml(prose('A headingless first chapter holds'), 'Doc One'),
      'OEBPS/text/c2.xhtml': xhtml(prose('A headingless second chapter holds'), ''),
    })
    const extracted = extractEpubBytes(bytes)
    // No headings, no nav: the page's own title element names the first, and the position names the second.
    expect(extracted.chapters.map((chapter) => chapter.title)).toEqual(['Doc One', 'Section 2'])
    expect(extracted.chapters.map((chapter) => chapter.depth)).toEqual([undefined, undefined])
    expect(extracted.chapters.map((chapter) => chapter.sections)).toEqual([undefined, undefined])
  })

  it('skips a nav entry that names a document the spine does not play, and keeps the rest of the tree', () => {
    const bytes = epub({
      mimetype: 'application/epub+zip',
      'META-INF/container.xml': container,
      'OEBPS/content.opf': `${opfHead}
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="text/c2.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine><itemref idref="c1"/><itemref idref="c2"/></spine>
</package>`,
      'OEBPS/nav.xhtml': `<?xml version="1.0"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body>
<nav epub:type="toc"><ol>
  <li><a href="text/c1.xhtml">Real Chapter</a></li>
  <li><a href="text/ghost.xhtml">Ghost Chapter</a><ol>
    <li><a href="text/c2.xhtml">Nested Real</a></li>
  </ol></li>
</ol></nav>
</body></html>`,
      'OEBPS/text/c1.xhtml': xhtml(prose('The first real chapter holds')),
      'OEBPS/text/c2.xhtml': xhtml(prose('The second real chapter holds')),
    })
    const extracted = extractEpubBytes(bytes)
    expect(extracted.chapters.map((chapter) => chapter.title)).toEqual([
      'Real Chapter',
      'Nested Real',
    ])
    // The ghost entry is skipped, but the nesting it sat over still counts for the chapter beneath it.
    expect(extracted.chapters.map((chapter) => chapter.depth)).toEqual([0, 1])
  })
})
