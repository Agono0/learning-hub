import { describe, expect, it } from 'vitest'
import {
  bookSubtitle,
  buildBook,
  chapterAfter,
  chapterAt,
  chapterBefore,
} from '../src/reading/reader-book'

const chapters = [
  { id: 'c1', title: 'الفصل الأول', content: 'نص عربي طويل بما يكفي ليكون صفحة.' },
  { id: 'c2', title: '', content: '## A heading that names the chapter\n\nbody text' },
  { id: 'c3', title: 'Short', content: '   ' },
]

describe('buildBook', () => {
  it('keeps the spine order it is given', () => {
    const book = buildBook({ title: 'كتاب', chapters })
    expect(book.chapters.map((c) => c.id)).toEqual(['c1', 'c2'])
    expect(book.chapters.map((c) => c.ordinal)).toEqual([0, 1])
  })

  it('names a chapter from its own first heading when the spine gave no title', () => {
    const book = buildBook({ title: 'كتاب', chapters })
    expect(book.chapters[1]!.title).toBe('A heading that names the chapter')
  })

  it('falls back to the chapter position when there is no title and no heading', () => {
    const book = buildBook({
      title: 'Book',
      chapters: [{ id: 'x', title: '', content: 'plain paragraph with no heading' }],
    })
    expect(book.chapters[0]!.title).toBe('Section 1')
  })

  it('drops an empty chapter and counts it instead of showing a blank page', () => {
    const book = buildBook({ title: 'كتاب', chapters })
    expect(book.chapters).toHaveLength(2)
    expect(book.skipped).toBe(1)
  })

  it('counts the words it kept', () => {
    const book = buildBook({
      title: 'Book',
      chapters: [{ id: 'a', title: 'A', content: 'one two three' }],
    })
    expect(book.words).toBe(3)
  })

  it('uses the first chapter title when the book has no title of its own', () => {
    const book = buildBook({ title: '  ', chapters })
    expect(book.title).toBe('الفصل الأول')
  })

  it('reads the contents depth from the chapter opening heading', () => {
    const book = buildBook({
      title: 'Book',
      chapters: [
        { id: 'a', title: 'Top', content: '# Top\n\ntext' },
        { id: 'b', title: 'Sub', content: '## Sub\n\ntext' },
        { id: 'c', title: 'Deep', content: '### Deep\n\ntext' },
        { id: 'd', title: 'Plain', content: 'plain text' },
      ],
    })
    expect(book.toc.map((t) => t.depth)).toEqual([0, 1, 2, 0])
  })

  it('keeps an author and drops a blank one', () => {
    expect(buildBook({ title: 'B', author: 'Ahmed', chapters }).author).toBe('Ahmed')
    expect(buildBook({ title: 'B', author: '   ', chapters }).author).toBeNull()
  })
})

describe('navigation', () => {
  const book = buildBook({ title: 'كتاب', chapters })

  it('returns null past the end rather than wrapping to the start', () => {
    expect(chapterAfter(book, 1)).toBeNull()
    expect(chapterBefore(book, 0)).toBeNull()
  })

  it('moves one chapter at a time', () => {
    expect(chapterAfter(book, 0)?.ordinal).toBe(1)
    expect(chapterBefore(book, 1)?.ordinal).toBe(0)
  })

  it('falls back to the first chapter when a stored ordinal no longer exists', () => {
    expect(chapterAt(book, 9)?.ordinal).toBe(0)
  })

  it('returns null for a book with no chapters', () => {
    const empty = buildBook({ title: 'Empty', chapters: [] })
    expect(chapterAt(empty, 0)).toBeNull()
  })

  it('describes the book under its title', () => {
    expect(bookSubtitle(book)).toBe('2 chapters')
    expect(bookSubtitle({ ...book, author: 'Author' })).toBe('Author · 2 chapters')
  })
})
