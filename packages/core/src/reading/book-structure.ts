/**
 * The structure inside a chapter, and the structure of a document that arrives as Markdown (18/25 EPB-002).
 *
 * An import used to keep one level only: the spine gave chapters, each chapter became one Markdown blob, and the
 * headings inside it were never read by anything but the renderer. So a book imported from an EPUB had a contents list
 * with one row per spine file and nothing under it, and a Markdown file had no chapters at all - it was one source with
 * one long body. The chapter tree the document actually has stopped at the importer.
 *
 * This module reads that tree out of the Markdown the importer already produces, so every format that lands as
 * Markdown (an EPUB spine item, a Markdown file, a pasted document) keeps the same structure: chapters at the top, and
 * the sections a chapter holds, with the character offset each one starts at. Offsets, not line numbers: the reader
 * stores a position as a character offset inside a chapter (`reading_positions.char_offset`), so a section is a place
 * the reader can already save and return to.
 *
 * What it deliberately does not do: it does not parse the Markdown into blocks, and it does not guess a hierarchy the
 * headings do not state. A heading inside a fenced code block is code, not a heading, so the fence is tracked; a
 * heading deeper than three levels is a section at the deepest level the contents shows rather than a fourth indent
 * that no sheet can draw.
 */

/** One heading inside a chapter: a row the contents list can show and a place the reader can jump to. */
export interface BookSection {
  /** Stable inside its chapter: the heading's slug, numbered when two headings share one. */
  id: string
  title: string
  /** The heading's level, folded to 1-3: level 1 to 3 as written, anything deeper as 3. */
  level: 1 | 2 | 3
  /** Where the heading starts in the chapter's Markdown, in characters from the chapter's first character. */
  offset: number
}

const HEADING = /^(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/
const FENCE = /^[ \t]{0,3}(```|~~~)/

/** A heading's id: its words joined, lower-cased, with anything that is not a letter or digit dropped. */
export function sectionSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  return slug === '' ? 'section' : slug
}

/**
 * The headings of one chapter, in document order, with the character offset each starts at.
 *
 * A heading inside a fenced code block is code and is skipped; the fence has to be tracked, because a shell snippet in
 * a programming book is full of lines that begin with `#`.
 */
export function sectionsOf(markdown: string): BookSection[] {
  const sections: BookSection[] = []
  const used = new Map<string, number>()
  let offset = 0
  let fenced = false
  for (const line of markdown.split('\n')) {
    const start = offset
    offset += line.length + 1
    if (FENCE.test(line)) {
      fenced = !fenced
      continue
    }
    if (fenced) continue
    const match = HEADING.exec(line)
    if (!match) continue
    const title = match[2]?.trim() ?? ''
    if (title === '') continue
    const written = match[1]?.length ?? 1
    const level = (written >= 3 ? 3 : written) as 1 | 2 | 3
    const base = sectionSlug(title)
    const seen = (used.get(base) ?? 0) + 1
    used.set(base, seen)
    sections.push({ id: seen === 1 ? base : `${base}-${seen}`, title, level, offset: start })
  }
  return sections
}

/** One chapter as a Markdown document states it. */
export interface MarkdownChapter {
  id: string
  title: string
  /** The chapter's own Markdown, from its heading to the line before the next chapter's heading. */
  content: string
  sections: BookSection[]
}

export interface MarkdownBook {
  /** The document's title: its first level-1 heading, or null when it has none. */
  title: string | null
  chapters: MarkdownChapter[]
}

/**
 * Split a Markdown document into chapters at its own chapter headings, with each chapter's sections read out of it.
 *
 * "Chapter heading" is the shallowest level the document uses more than once: a file written with `#` per chapter splits
 * at `#`, a book that opens with one `#` title over `##` chapters splits at `##` and keeps the title as the first
 * chapter, and a file that starts at `##` splits there instead of becoming one chapter with a heading in the middle.
 * Text before the first chapter heading is its own opening chapter, named by its own heading when it opens with one,
 * because dropping it would lose the document's first words.
 *
 * A document with no headings at all is one chapter holding the whole text, which is what it is; it simply has no
 * contents tree to show, and the caller says so with `sections: []`.
 */
export function splitMarkdownBook(markdown: string): MarkdownBook {
  const text = markdown.replace(/\r\n/g, '\n')
  const headings = sectionsOf(text)
  const title = headings.find((heading) => heading.level === 1)?.title ?? null
  if (headings.length === 0) {
    const content = text.trim()
    return { title, chapters: content === '' ? [] : [chapterAt(0, '', content)] }
  }

  // The document's own chapter level: the shallowest level it uses more than once, because a document that opens with
  // one `#` title over `##` chapters has one title and two chapters, not one chapter. A document that uses each level
  // once is split at its shallowest level, which makes it one chapter.
  const counts = new Map<number, number>()
  for (const heading of headings) counts.set(heading.level, (counts.get(heading.level) ?? 0) + 1)
  const levels = [...counts.keys()].sort((a, b) => a - b)
  const chapterLevel = levels.find((level) => (counts.get(level) ?? 0) > 1) ?? levels[0] ?? 1
  const cuts = headings.filter((heading) => heading.level === chapterLevel)
  const chapters: MarkdownChapter[] = []

  const opening = text.slice(0, cuts[0]!.offset).trim()
  if (opening !== '') {
    // A document that opens with its own title is named by it: the title is a heading, so the opening chapter is not
    // an unnamed lump of front matter with a heading inside it.
    const own = sectionsOf(opening)[0]
    const openingTitle = own && own.offset === 0 ? own.title : ''
    chapters.push(chapterAt(chapters.length, openingTitle, opening))
  }

  cuts.forEach((cut, index) => {
    const end = cuts[index + 1]?.offset ?? text.length
    const content = text.slice(cut.offset, end).trim()
    if (content === '') return
    chapters.push(chapterAt(chapters.length, cut.title, content))
  })
  return { title, chapters }
}

/** One chapter, with the sections read from the body it ended up with. */
function chapterAt(index: number, title: string, content: string): MarkdownChapter {
  return {
    id: `md-${index + 1}`,
    title,
    content,
    sections: sectionsOf(content),
  }
}

/**
 * The section a character offset falls in: the last heading at or before it. Null when the chapter has no headings, or
 * when the offset is before the first one, because there is nothing to name there.
 */
export function sectionAtOffset(
  sections: readonly BookSection[],
  offset: number,
): BookSection | null {
  let found: BookSection | null = null
  for (const section of sections) {
    if (section.offset > offset) break
    found = section
  }
  return found
}
