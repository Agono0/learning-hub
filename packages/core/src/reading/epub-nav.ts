/**
 * The book's own navigation tree (section 5 slice S5-RV5B, 18/25 EPB-001/002).
 *
 * An EPUB declares its contents twice: the spine says which documents play and in what order, and the navigation
 * document says how they nest - parts over chapters, chapters over sections, each with the label the book gives it.
 * The importer only ever read the spine, so a book whose XHTML carries no headings (the headings live in the nav, not
 * in the page) imported flat: every chapter a top-level row titled "Section N", every part and section gone.
 *
 * This module reads the navigation document. EPUB 3 keeps it in a `nav.xhtml` (`<nav epub:type="toc">`, nested
 * `ol`/`li`/`a`); EPUB 2 keeps it in the NCX (`toc.ncx`, nested `navPoint`s). The reader is runtime-neutral, so this
 * is a small tolerant tree walk over the markup rather than a DOM parse, in the spirit of `../html-scan`: linear in
 * the input, happy with imperfect markup, and never fetching or executing anything.
 */
import { sectionSlug, sectionsOf, type BookSection } from './book-structure'

/** One entry of the navigation tree, flattened in document order. */
export interface EpubNavEntry {
  /** The label the book gives the entry, entities decoded, whitespace collapsed. '' when the entry names no words. */
  label: string
  /** Where the entry points, as written (fragment included). Null for a container entry, such as a part with no page. */
  href: string | null
  /** Nesting inside the navigation tree: 0 for a top-level entry, one more per list it sits inside. */
  depth: number
}

interface NavElement {
  name: string
  attrs: string
  children: NavElement[]
  text: string
}

/** Elements that never have a closing tag; everything else is pushed and waits for its close. */
const VOID = new Set(['br', 'hr', 'img', 'image', 'meta', 'link', 'input', 'col', 'base'])

/**
 * A forgiving element tree over XHTML/XML. Not an HTML parser: an attribute value containing `>` ends its tag early,
 * and an element left open at the end of the input is kept as if closed. Both are fine for a navigation document,
 * and both fail safe - a broken document parses to less tree, never to a loop.
 */
function parseElements(markup: string): NavElement {
  const root: NavElement = { name: '', attrs: '', children: [], text: '' }
  const stack: NavElement[] = [root]
  const top = () => stack[stack.length - 1]!
  let i = 0
  const n = markup.length
  while (i < n) {
    const lt = markup.indexOf('<', i)
    if (lt === -1) {
      top().text += markup.slice(i)
      break
    }
    top().text += markup.slice(i, lt)
    if (markup.startsWith('<!--', lt)) {
      const end = markup.indexOf('-->', lt + 4)
      i = end === -1 ? n : end + 3
      continue
    }
    if (markup.startsWith('<?', lt)) {
      const end = markup.indexOf('?>', lt + 2)
      i = end === -1 ? n : end + 2
      continue
    }
    if (markup.startsWith('<!', lt)) {
      const end = markup.indexOf('>', lt + 2)
      i = end === -1 ? n : end + 1
      continue
    }
    const gt = markup.indexOf('>', lt + 1)
    if (gt === -1) break
    const raw = markup.slice(lt + 1, gt)
    i = gt + 1
    if (raw.startsWith('/')) {
      const name = raw.slice(1).trim().toLowerCase()
      // Close the nearest matching open element; a close with no open is dropped.
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k]!.name === name) {
          stack.length = k
          break
        }
      }
      continue
    }
    const selfClosing = raw.endsWith('/')
    const body = selfClosing ? raw.slice(0, -1) : raw
    const space = body.search(/\s/)
    const name = (space === -1 ? body : body.slice(0, space)).toLowerCase()
    if (name === '') continue
    const el: NavElement = {
      name,
      attrs: space === -1 ? '' : body.slice(space + 1),
      children: [],
      text: '',
    }
    top().children.push(el)
    if (!selfClosing && !VOID.has(name)) stack.push(el)
  }
  return root
}

function getAttr(attrs: string, attrName: string): string | null {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i')
  const m = re.exec(attrs)
  return m ? (m[1] ?? m[2] ?? '') : null
}

/** The entities a navigation label realistically carries; anything else is left as written. */
const NAV_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

function decodeEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16)
      return code >= 1 && code <= 0x10ffff ? String.fromCodePoint(code) : full
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10)
      return code >= 1 && code <= 0x10ffff ? String.fromCodePoint(code) : full
    }
    return NAV_ENTITIES[entity] ?? full
  })
}

/** All the words an element holds, its own and its children's, as one collapsed string. */
function textOf(el: NavElement): string {
  let out = el.text
  for (const child of el.children) out += ` ${textOf(child)}`
  return decodeEntities(out).replace(/\s+/g, ' ').trim()
}

function findAll(el: NavElement, name: string): NavElement[] {
  const out: NavElement[] = []
  const walk = (node: NavElement) => {
    if (node.name === name) out.push(node)
    for (const child of node.children) walk(child)
  }
  walk(el)
  return out
}

function directChildren(el: NavElement, name: string): NavElement[] {
  return el.children.filter((child) => child.name === name)
}

/**
 * The entries of an EPUB 3 navigation document (`nav.xhtml`), flattened in reading order.
 *
 * The table of contents is the `<nav>` whose `epub:type` carries the `toc` token; its tree is the first ordered list
 * inside it. Each `li` is one entry: its own `<a>` (a place) or `<span>` (a label with no place), then any nested
 * list one depth down. An empty result means this document has no usable toc, and the caller falls back to the NCX.
 */
export function parseNavDocument(html: string): EpubNavEntry[] {
  const root = parseElements(html)
  const toc = findAll(root, 'nav').find((nav) =>
    (getAttr(nav.attrs, 'epub:type') ?? '').split(/\s+/).includes('toc'),
  )
  if (!toc) return []
  const list = toc.children.find((child) => child.name === 'ol')
  if (!list) return []
  const entries: EpubNavEntry[] = []
  const walk = (ol: NavElement, depth: number) => {
    for (const li of directChildren(ol, 'li')) {
      const link = li.children.find((child) => child.name === 'a')
      const holder = link ?? li.children.find((child) => child.name === 'span')
      const label = holder ? textOf(holder) : ''
      const href = link ? getAttr(link.attrs, 'href') : null
      if (label !== '' || href !== null) entries.push({ label, href, depth })
      for (const sub of directChildren(li, 'ol')) walk(sub, depth + 1)
    }
  }
  walk(list, 0)
  return entries
}

/**
 * The entries of an EPUB 2 NCX (`toc.ncx`), flattened in reading order. A `navPoint` is one entry: its label is its
 * `navLabel` text, its place is its `content` element's `src`, and its own `navPoint` children nest one depth down.
 */
export function parseNcxDocument(xml: string): EpubNavEntry[] {
  const root = parseElements(xml)
  const navMap = findAll(root, 'navmap')[0]
  if (!navMap) return []
  const entries: EpubNavEntry[] = []
  const walk = (parent: NavElement, depth: number) => {
    for (const point of directChildren(parent, 'navpoint')) {
      const labelEl = point.children.find((child) => child.name === 'navlabel')
      const textEl = labelEl?.children.find((child) => child.name === 'text')
      const label = textEl ? textOf(textEl) : ''
      const content = point.children.find((child) => child.name === 'content')
      const href = content ? getAttr(content.attrs, 'src') : null
      if (label !== '' || href !== null) entries.push({ label, href, depth })
      walk(point, depth + 1)
    }
  }
  walk(navMap, 0)
  return entries
}

/** The mark the navigation puts on one chapter: its title and the depth it nests at. */
export interface NavChapterMark {
  label: string
  /** 0 for a top-level chapter, 1 and 2 for one nested under parts; deeper nesting folds to 2, as the contents does. */
  depth: 0 | 1 | 2
}

/** A navigation entry that names a chapter's own document again: a section inside that chapter. */
export interface NavSectionMark {
  label: string
  /**
   * The section's level, so it draws one step in from its chapter: the chapter's own depth plus how far under the
   * chapter's entry this one sits, folded into the 2-3 a section can be (1 belongs to a chapter's opening heading).
   */
  level: 2 | 3
}

export interface NavAssignment {
  /** By chapter id: the title and depth the navigation gives it. */
  chapters: ReadonlyMap<string, NavChapterMark>
  /** By chapter id: the sections the navigation nests inside it, in the order the navigation lists them. */
  sections: ReadonlyMap<string, readonly NavSectionMark[]>
}

/**
 * Match the navigation tree against the spine's documents.
 *
 * `resolveDocument` turns an entry's href (path and fragment, as written) into the id of the chapter that document
 * became, or null when the navigation names a document the book does not play - an entry like that is skipped, not
 * an error, because a nav that points outside the spine is sloppy, not hostile, and the rest of the tree still reads.
 *
 * The first entry to name a document is that chapter's mark: its label is the chapter's title and its nesting is the
 * chapter's depth. Every later entry naming the same document - a sub-entry nested under it, or the same page named
 * twice - is a section of that chapter. Container entries (a part with a label and no place) name nothing but still
 * carry the depth their children sit at.
 */
export function assignNavEntries(
  entries: readonly EpubNavEntry[],
  resolveDocument: (href: string) => string | null,
): NavAssignment {
  const chapters = new Map<string, NavChapterMark>()
  const sections = new Map<string, NavSectionMark[]>()
  const claimedDepth = new Map<string, number>()
  for (const entry of entries) {
    if (entry.href === null) continue
    const id = resolveDocument(entry.href)
    if (id === null) continue
    const claimed = claimedDepth.get(id)
    if (claimed === undefined) {
      claimedDepth.set(id, entry.depth)
      chapters.set(id, {
        label: entry.label,
        depth: entry.depth <= 0 ? 0 : entry.depth === 1 ? 1 : 2,
      })
      continue
    }
    const chapterDepth = chapters.get(id)!.depth
    const relative = entry.depth - claimed
    const level = chapterDepth + relative + 1 >= 3 ? 3 : 2
    const list = sections.get(id) ?? []
    list.push({ label: entry.label, level })
    sections.set(id, list)
  }
  return { chapters, sections }
}

const normalizeTitle = (title: string) => title.replace(/\s+/g, ' ').trim().toLowerCase()

/**
 * The sections of one chapter as the navigation states them, as `BookSection`s.
 *
 * The label is the navigation's own. The offset still comes from the chapter's headings: a nav section whose label
 * matches a heading in the chapter's Markdown points at that heading, so a jump lands exactly where it always did;
 * one that names a place no heading states gets offset 0 - the chapter's own start, the closest place the stored
 * Markdown can honestly point. Ids are slugs, numbered when two sections share one, the same rule `sectionsOf` uses,
 * so a stored row stays addressable across a re-import.
 */
export function navSectionsFor(markdown: string, marks: readonly NavSectionMark[]): BookSection[] {
  const headings = sectionsOf(markdown)
  const consumed = new Set<number>()
  const usedIds = new Map<string, number>()
  return marks.map((mark) => {
    const want = normalizeTitle(mark.label)
    const at = headings.findIndex(
      (heading, index) => !consumed.has(index) && normalizeTitle(heading.title) === want,
    )
    let offset = 0
    if (at !== -1) {
      consumed.add(at)
      offset = headings[at]!.offset
    }
    const base = sectionSlug(mark.label)
    const seen = (usedIds.get(base) ?? 0) + 1
    usedIds.set(base, seen)
    return {
      id: seen === 1 ? base : `${base}-${seen}`,
      title: mark.label,
      level: mark.level,
      offset,
    }
  })
}
