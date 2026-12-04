import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { extractEpubBytes } from '../src/ingest'
import {
  sectionAtOffset,
  sectionsOf,
  splitMarkdownBook,
  type BookSection,
} from '../src/reading/book-structure'
import { buildBook, sectionAt, type TocEntry } from '../src/reading/reader-book'

/**
 * The structure an imported document keeps (18/25 EPB-002).
 *
 * The defect these tests hold shut: an import flattened a document to one level. An EPUB kept its spine files as
 * chapters and nothing inside them, and a Markdown document was one long body with no chapters at all, so the reader's
 * contents list had nothing to show but the file list and a section inside a chapter was not a place anyone could go.
 *
 * The fixture is a real archive built in memory, three spine documents nested the way a textbook nests them: a part,
 * the chapters in it, and the sections under each chapter.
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

const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>A Structured Book</dc:title>
    <dc:creator>Francis P. Robinson</dc:creator>
  </metadata>
  <manifest>
    <item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="text/c2.xhtml" media-type="application/xhtml+xml"/>
    <item id="c3" href="text/c3.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="c1"/>
    <itemref idref="c2"/>
    <itemref idref="c3"/>
  </spine>
</package>`

const xhtml = (inner: string) => `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>chapter</title></head><body>${inner}</body></html>`

function nestedEpub(): Uint8Array {
  return epub({
    mimetype: 'application/epub+zip',
    'META-INF/container.xml': container,
    'OEBPS/content.opf': opf,
    'OEBPS/text/c1.xhtml': xhtml(`
      <h1>Part One: Foundations</h1>
      <p>A part is the widest thing a textbook states, and everything under it belongs to it.</p>
      <h2>Chapter 1: Survey</h2>
      <p>Scanning the headings first builds a scaffold that the reading then fills in.</p>
      <h3>1.1 Scanning headings</h3>
      <p>Read the headings, the figures and the summary before a single paragraph.</p>
    `),
    'OEBPS/text/c2.xhtml': xhtml(`
      <h2>Chapter 2: Question</h2>
      <p>A question turned into a heading is a question the chapter promises to answer.</p>
      <h3>2.1 Turning headings into questions</h3>
      <p>Rewrite each heading as a question so the reading has something to answer.</p>
    `),
    'OEBPS/text/c3.xhtml': xhtml(`
      <h2>Chapter 3: Read</h2>
      <p>Read one section at a time and stop at the answer the question asked for.</p>
      <h3>3.1 Recite</h3>
      <p>Close the book and say the answer out loud before moving on to the next section.</p>
    `),
  })
}

const titles = (rows: readonly TocEntry[]) => rows.map((row) => row.title)
const depths = (rows: readonly TocEntry[]) => rows.map((row) => row.depth)

describe('an imported EPUB keeps its chapter and section tree', () => {
  const extracted = extractEpubBytes(nestedEpub())
  const book = buildBook({
    title: extracted.title,
    author: extracted.author,
    chapters: extracted.chapters,
  })

  it('reads the spine in order, three chapters', () => {
    expect(extracted.chapters.map((chapter) => chapter.title)).toEqual([
      'Part One: Foundations',
      'Chapter 2: Question',
      'Chapter 3: Read',
    ])
    expect(book.chapters).toHaveLength(3)
    expect(book.chapters.map((chapter) => chapter.ordinal)).toEqual([0, 1, 2])
  })

  it('keeps the headings inside each chapter as sections, with their level and offset', () => {
    const first = book.chapters[0]!.sections
    expect(first.map((section) => section.title)).toEqual([
      'Part One: Foundations',
      'Chapter 1: Survey',
      '1.1 Scanning headings',
    ])
    expect(first.map((section) => section.level)).toEqual([1, 2, 3])
    expect(book.chapters[1]!.sections.map((section) => section.title)).toEqual([
      'Chapter 2: Question',
      '2.1 Turning headings into questions',
    ])
  })

  it('points each section offset at the heading it names', () => {
    for (const chapter of book.chapters) {
      for (const section of chapter.sections) {
        const at = chapter.markdown.slice(section.offset)
        expect(at.startsWith('#')).toBe(true)
        expect(at.split('\n')[0]).toContain(section.title)
      }
    }
  })

  it('draws the contents as the tree the document states, not one row per spine file', () => {
    expect(titles(book.toc)).toEqual([
      'Part One: Foundations',
      'Chapter 1: Survey',
      '1.1 Scanning headings',
      'Chapter 2: Question',
      '2.1 Turning headings into questions',
      'Chapter 3: Read',
      '3.1 Recite',
    ])
    // A chapter row is depth 0-2 by its own opening heading; a section sits one and two steps in from it.
    expect(depths(book.toc)).toEqual([0, 1, 2, 1, 2, 1, 2])
    expect(book.toc.map((row) => row.ordinal)).toEqual([0, 0, 0, 1, 1, 2, 2])
  })

  it('does not list the chapter-opening heading twice', () => {
    const partRows = book.toc.filter((row) => row.title === 'Part One: Foundations')
    expect(partRows).toHaveLength(1)
    expect(partRows[0]!.offset).toBe(0)
  })

  it('names the section a stored position falls in, so a reopened book says where it is', () => {
    const chapter = book.chapters[0]!
    const target = chapter.sections[2]!
    expect(sectionAt(book, 0, target.offset + 5)?.title).toBe('1.1 Scanning headings')
    expect(sectionAt(book, 0, 0)?.title).toBe('Part One: Foundations')
    expect(sectionAt(book, 9, 0)).toBeNull()
  })
})

describe('a Markdown document gets the same tree from its own headings', () => {
  const document = [
    '# Part One: Foundations',
    '',
    'A part is the widest thing a document states.',
    '',
    '## Chapter 1: Survey',
    '',
    'Scanning the headings first builds a scaffold.',
    '',
    '### 1.1 Scanning headings',
    '',
    'Read the headings before a single paragraph.',
    '',
    '## Chapter 2: Question',
    '',
    'Rewrite each heading as a question.',
  ].join('\n')

  it('splits at the top-level headings and keeps the sections under each', () => {
    const split = splitMarkdownBook(document)
    expect(split.title).toBe('Part One: Foundations')
    expect(split.chapters.map((chapter) => chapter.title)).toEqual([
      'Part One: Foundations',
      'Chapter 1: Survey',
      'Chapter 2: Question',
    ])
    expect(split.chapters[1]!.sections.map((section) => section.title)).toEqual([
      'Chapter 1: Survey',
      '1.1 Scanning headings',
    ])
  })

  it('gives the reader the same contents shape an EPUB gives it', () => {
    const split = splitMarkdownBook(document)
    const book = buildBook({
      title: 'Markdown document',
      chapters: split.chapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        content: chapter.content,
        sections: chapter.sections,
      })),
    })
    expect(titles(book.toc)).toEqual([
      'Part One: Foundations',
      'Chapter 1: Survey',
      '1.1 Scanning headings',
      'Chapter 2: Question',
    ])
    expect(depths(book.toc)).toEqual([0, 1, 2, 1])
  })

  it('splits a document written with ## only, instead of making it one chapter', () => {
    const split = splitMarkdownBook('## One\n\ntext\n\n## Two\n\ntext')
    expect(split.chapters.map((chapter) => chapter.title)).toEqual(['One', 'Two'])
  })

  it('keeps text that comes before the first heading as its own opening chapter', () => {
    const split = splitMarkdownBook('a preface with no heading\n\n# One\n\ntext')
    expect(split.chapters.map((chapter) => chapter.title)).toEqual(['', 'One'])
    expect(split.chapters[0]!.content).toBe('a preface with no heading')
  })

  it('is one chapter when the document has no headings at all', () => {
    const split = splitMarkdownBook('just words, no structure')
    expect(split.chapters).toHaveLength(1)
    expect(split.chapters[0]!.sections).toEqual([])
  })
})

describe('reading headings out of Markdown', () => {
  it('does not read a heading inside a fenced code block as a heading', () => {
    const markdown = ['# Title', '', '```sh', '# not a heading', '```', '', '## Real'].join('\n')
    expect(sectionsOf(markdown).map((section) => section.title)).toEqual(['Title', 'Real'])
  })

  it('numbers two headings that share a slug so both are addressable', () => {
    const sections = sectionsOf('## Notes\n\ntext\n\n## Notes\n\nmore')
    expect(sections.map((section) => section.id)).toEqual(['notes', 'notes-2'])
  })

  it('folds a heading deeper than three levels into the deepest contents row', () => {
    const sections: BookSection[] = sectionsOf('#### Deep\n\ntext')
    expect(sections[0]!.level).toBe(3)
  })

  it('finds the section an offset falls in, and none before the first heading', () => {
    const sections = sectionsOf('intro\n\n## One\n\ntext\n\n## Two\n\ntext')
    expect(sectionAtOffset(sections, 0)).toBeNull()
    const second = sections[1]!
    expect(sectionAtOffset(sections, second.offset)?.title).toBe('Two')
    expect(sectionAtOffset(sections, second.offset - 1)?.title).toBe('One')
  })

  it('folds \r\n line endings without losing an offset', () => {
    const markdown = '## One\r\n\r\ntext\r\n\r\n## Two\r\n'
    const split = splitMarkdownBook(markdown)
    const second = split.chapters[1]!
    expect(second.sections[0]!.title).toBe('Two')
    expect(second.content.slice(second.sections[0]!.offset).startsWith('## Two')).toBe(true)
  })
})
