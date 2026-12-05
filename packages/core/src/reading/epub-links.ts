/**
 * EPUB footnotes and links at import (spec 18/25 EPB-003).
 *
 * The import today flattens a chapter to Markdown and loses three things in the process: a footnote reference fuses
 * to the word before it as a plain digit, internal and external links keep only their text, and superscripts lose
 * their position so `mc2` and a footnote marker are the same string. This module converts the shapes the spec
 * observed into something a reader can use: a `noteref` anchor becomes a Markdown footnote reference with the note
 * text as a definition at the end of the chapter, a superscript becomes an exponent, an internal link keeps its
 * chapter and offset so a Back control can return to the exact place, and an external link keeps its address so the
 * reader can be asked before leaving. A footnote whose target is missing keeps its marker as plain text and counts a
 * loss, because a silent disappearance is how a reader loses trust in the whole book.
 */

/** The stack holds fifty places; the oldest falls off rather than the reader losing the recent ones. */
const BACK_STACK_MAX = 50

export interface ConvertedChapter {
  markdown: string
  /** Losses the import summary counts. */
  losses: string[]
  /** True when the chapter contains a link that leaves the app. */
  hasExternalLink: boolean
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Superscripts become `^x^` and subscripts `~x~`, so an exponent is never a footnote marker. */
function convertScripts(html: string): string {
  return html
    .replace(/<sup>([\s\S]*?)<\/sup>/gi, (_m, inner: string) => `^${stripTags(inner)}^`)
    .replace(/<sub>([\s\S]*?)<\/sub>/gi, (_m, inner: string) => `~${stripTags(inner)}~`)
}

export function convertChapter(html: string): ConvertedChapter {
  const losses: string[] = []
  const notes = new Map<string, string>()
  for (const match of html.matchAll(/<aside\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/aside>/gi)) {
    notes.set(match[1] as string, stripTags(match[2] as string))
  }
  let body = html.replace(/<aside\b[^>]*>[\s\S]*?<\/aside>/gi, '')
  let hasExternalLink = false

  // A noteref becomes a footnote reference; a missing target keeps the label as plain text and counts a loss.
  body = body.replace(
    /<a\b[^>]*epub:type="noteref"[^>]*href="#([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,
    (_m, id: string, inner: string) => {
      const label = stripTags(inner)
      if (!notes.has(id)) {
        losses.push('footnote target missing')
        return label
      }
      return `[^${id}]`
    },
  )

  // Internal links keep the chapter and the fragment; external links keep the address and ask before leaving.
  body = body.replace(
    /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,
    (_m, href: string, inner: string) => {
      const label = stripTags(inner)
      if (/^[a-z]+:\/\//i.test(href) || href.startsWith('//')) {
        hasExternalLink = true
        return `[${label}](${href})`
      }
      return `[${label}](chapter:${href})`
    },
  )

  body = convertScripts(body)
  const text = stripTags(body)
  const definitions = [...notes.entries()].map(([id, note]) => `[^${id}]: ${note}`)
  const markdown = definitions.length > 0 ? `${text}\n\n${definitions.join('\n')}` : text
  return { markdown, losses, hasExternalLink }
}

export interface ChapterNote {
  id: string
  /** The book's own label, as written: a book with Arabic numerals keeps them. */
  label: string
  text: string
}

/**
 * The notes a chapter defines, in the order the chapter defines them.
 *
 * `convertChapter` writes each note as a `[^id]: text` definition at the end of its chapter, so this is the read side
 * of that write: the reader shows the notes under the chapter body instead of leaving `[^n1]` sitting in the prose.
 * A definition runs until a blank line or the next definition, because a note may wrap.
 */
export function chapterNotes(markdown: string): ChapterNote[] {
  const notes: ChapterNote[] = []
  const seen = new Set<string>()
  const lines = markdown.split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^\[\^([^\]]+)\]:\s*(.*)$/.exec(lines[index])
    if (!match) continue
    const id = match[1].trim()
    if (seen.has(id)) continue
    const body = [match[2].trim()]
    for (let next = index + 1; next < lines.length; next += 1) {
      const line = lines[next].trim()
      if (line === '' || /^\[\^[^\]]+\]:/.test(line) || /^#{1,6}\s/.test(line)) break
      body.push(line)
    }
    seen.add(id)
    notes.push({ id, label: footnoteLabel(id), text: body.filter(Boolean).join(' ') })
  }
  return notes
}

/** The number a footnote shows is the book's own label, which may be Arabic digits and is kept as written. */
function footnoteLabel(label: string): string {
  return label
}

export interface BackStack {
  entries: Array<{ chapterId: string; offset: number }>
}

export function emptyBackStack(): BackStack {
  return { entries: [] }
}

/** Following a chapter link pushes where the reader was; the stack holds fifty and drops the oldest. */
export function pushPosition(
  stack: BackStack,
  position: { chapterId: string; offset: number },
): BackStack {
  const entries = [...stack.entries, position]
  return {
    entries:
      entries.length > BACK_STACK_MAX ? entries.slice(entries.length - BACK_STACK_MAX) : entries,
  }
}

/** Back pops one entry and returns where to go; an empty stack returns null rather than a guess. */
export function popPosition(stack: BackStack): {
  stack: BackStack
  to: { chapterId: string; offset: number } | null
} {
  if (stack.entries.length === 0) return { stack, to: null }
  const entries = [...stack.entries]
  const to = entries.pop() ?? null
  return { stack: { entries }, to }
}

export type LinkResolution =
  | { kind: 'chapter'; ordinal: number; fragment: string | null }
  | { kind: 'external'; url: string }
  | { kind: 'missing' }

/** A spine item as the file named it: no folders, no extension, no fragment, no query, lower case. */
function itemStem(path: string): string {
  const name = path.split('#')[0]!.split('?')[0]!.split('/').pop() ?? ''
  let decoded = name
  try {
    decoded = decodeURIComponent(name)
  } catch {
    // A name with a stray percent sign is compared as written.
  }
  return decoded.replace(/\.[a-z0-9]+$/i, '').toLowerCase()
}

/** Only these leave the app. A script or file address in a book is never opened. */
const OPENABLE = /^(https?:|mailto:|\/\/)/i

/**
 * Where an in-prose link goes. A `chapter:` target names a spine item by file (`ch2.xhtml#s3`), a bare `#x` stays in
 * the chapter being read, and an address with a scheme leaves the book. The importer flattens chapters to text, so a
 * fragment cannot place the reader inside the chapter; it is returned so the surface can say so, and the reader lands
 * on the chapter. A target that matches no chapter is `missing`, never an exception.
 */
export function resolveLink(
  target: string,
  chapters: readonly { id: string }[],
  currentOrdinal: number,
): LinkResolution {
  const raw = target.trim()
  if (raw === '') return { kind: 'missing' }
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^chapter:/i.test(raw)) {
    return OPENABLE.test(raw) ? { kind: 'external', url: raw } : { kind: 'missing' }
  }
  if (raw.startsWith('//')) return { kind: 'external', url: `https:${raw}` }
  const path = raw.replace(/^chapter:/i, '')
  const hash = path.indexOf('#')
  const fragment = hash >= 0 && hash < path.length - 1 ? path.slice(hash + 1) : null
  const file = hash >= 0 ? path.slice(0, hash) : path
  if (file === '') {
    return currentOrdinal >= 0 && currentOrdinal < chapters.length
      ? { kind: 'chapter', ordinal: currentOrdinal, fragment }
      : { kind: 'missing' }
  }
  const stem = itemStem(file)
  const exact = chapters.findIndex((chapter) => chapter.id.toLowerCase() === file.toLowerCase())
  const index = exact >= 0 ? exact : chapters.findIndex((chapter) => itemStem(chapter.id) === stem)
  return index >= 0 ? { kind: 'chapter', ordinal: index, fragment } : { kind: 'missing' }
}

/** Leaving the app for a link is a question, never a silent navigation. */
export function externalLinkPrompt(url: string): { key: string; host: string } {
  let host = url
  try {
    host = new URL(url).host
  } catch {
    host = url.replace(/^[a-z]+:\/\//i, '').split('/')[0] ?? url
  }
  return { key: 'l6.epub.leaveApp', host }
}

/**
 * Footnote references are buttons: Enter and space open, Escape closes and focus returns.
 *
 * The keys live in this one function rather than in a list beside it: a second copy of the same three keys is how a
 * screen's keyboard drifts from the rule, which is what `ReaderNotes` reads this for.
 */
export function footnoteKeyAction(key: string): 'open' | 'close' | 'none' {
  if (key === 'Enter' || key === ' ') return 'open'
  if (key === 'Escape') return 'close'
  return 'none'
}
