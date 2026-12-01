/**
 * Outline from the document itself (spec 18/48 OTL-001).
 *
 * One shape for three sources: a PDF outline, an EPUB navigation document and the headings of an HTML or
 * converted document. The result is a flat list in reading order with a depth and a parent, which is what a pane,
 * a search and a jump need; a tree is rebuilt from it rather than carried around. A document with nothing to
 * show answers `empty` with the key of the message to show, never a blank pane.
 *
 * Malformed input is common: a PDF outline with an item that has no title, an EPUB nav with a broken href, a
 * heading list that starts at level 3. Each is kept when it can be read and dropped when it cannot, and a depth
 * deeper than six is flattened at six so a bad document cannot make an unusable pane.
 */

export const OUTLINE_MAX_DEPTH = 6

export interface OutlineEntry {
  id: string
  title: string
  /** 0 for a top level heading. */
  depth: number
  page: number | null
  href: string | null
  parentId: string | null
  children: string[]
}

export interface PdfOutlineItem {
  title: string
  page: number | null
  children?: readonly PdfOutlineItem[]
}

export interface EpubNavNode {
  label: string
  href: string
  children?: readonly EpubNavNode[]
}

export interface HtmlHeading {
  level: number
  text: string
  id?: string
}

export type OutlineSource =
  | { kind: 'pdf'; items: readonly PdfOutlineItem[] }
  | { kind: 'epub'; nav: readonly EpubNavNode[] }
  | { kind: 'html'; headings: readonly HtmlHeading[] }

export interface BuiltOutline {
  kind: 'outline'
  source: 'pdf' | 'epub' | 'html'
  entries: OutlineEntry[]
  /** Entries guessed from type size rather than read from the document (OTL-004). */
  guessed: boolean
}

export type BuildResult = BuiltOutline | { kind: 'empty'; messageKey: 'l6.outline.empty' }

const EMPTY: { kind: 'empty'; messageKey: 'l6.outline.empty' } = {
  kind: 'empty',
  messageKey: 'l6.outline.empty',
}

function cleanTitle(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function pageOrNull(page: number | null): number | null {
  if (page === null || !Number.isFinite(page) || page < 1) return null
  return Math.floor(page)
}

/** A page label for the outline row, or null when the source has no pages. */
export function pageLabel(page: number | null): string | null {
  return page === null ? null : `p. ${page}`
}

interface Node {
  title: string
  page: number | null
  href: string | null
  children: Node[]
}

function childrenOf(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : []
}

/** One shape for both tree sources, so the walk below never has to know which format it came from. */
function pdfNodes(items: readonly PdfOutlineItem[]): Node[] {
  return items.map((item) => ({
    title: item.title,
    page: pageOrNull(item.page),
    href: null,
    children: pdfNodes(childrenOf(item.children) as PdfOutlineItem[]),
  }))
}

function epubNodes(nav: readonly EpubNavNode[]): Node[] {
  return nav.map((node) => ({
    title: node.label,
    page: null,
    href: node.href,
    children: epubNodes(childrenOf(node.children) as EpubNavNode[]),
  }))
}

function walk(
  nodes: readonly Node[],
  depth: number,
  parentId: string | null,
  path: string,
  out: OutlineEntry[],
): void {
  let index = 0
  for (const node of nodes) {
    index += 1
    const title = typeof node.title === 'string' ? cleanTitle(node.title) : ''
    if (title === '') continue
    const id = `${path}.${index}`
    const clamped = Math.min(depth, OUTLINE_MAX_DEPTH)
    out.push({
      id,
      title,
      depth: clamped,
      page: node.page,
      href: node.href,
      parentId,
      children: [],
    })
    if (parentId !== null) {
      const parent = out.find((e) => e.id === parentId)
      parent?.children.push(id)
    }
    if (node.children.length > 0) walk(node.children, clamped + 1, id, id, out)
  }
}

function fromPdf(items: readonly PdfOutlineItem[]): OutlineEntry[] {
  const out: OutlineEntry[] = []
  walk(pdfNodes(items), 0, null, 'o', out)
  return out
}

function fromEpub(nav: readonly EpubNavNode[]): OutlineEntry[] {
  const out: OutlineEntry[] = []
  walk(epubNodes(nav), 0, null, 'n', out)
  return out
}

/** Headings start wherever the document starts: a document whose first heading is level 3 is not three deep. */
function fromHtml(headings: readonly HtmlHeading[]): OutlineEntry[] {
  const usable = headings.filter((h) => cleanTitle(h.text) !== '')
  if (usable.length === 0) return []
  const top = Math.min(...usable.map((h) => (Number.isFinite(h.level) ? h.level : 1)))
  const out: OutlineEntry[] = []
  const lastAtDepth: (string | null)[] = []
  usable.forEach((heading, index) => {
    const depth = Math.min(OUTLINE_MAX_DEPTH, Math.max(0, heading.level - top))
    const id = `h.${index + 1}`
    const parentId = depth === 0 ? null : (lastAtDepth[depth - 1] ?? null)
    lastAtDepth[depth] = id
    for (let deeper = depth + 1; deeper <= OUTLINE_MAX_DEPTH; deeper += 1)
      lastAtDepth[deeper] = null
    out.push({
      id,
      title: cleanTitle(heading.text),
      depth,
      page: null,
      href: heading.id === undefined ? null : `#${heading.id}`,
      parentId,
      children: [],
    })
    if (parentId !== null) {
      const parent = out.find((e) => e.id === parentId)
      parent?.children.push(id)
    }
  })
  return out
}

export function buildOutline(source: OutlineSource): BuildResult {
  const entries =
    source.kind === 'pdf'
      ? fromPdf(source.items)
      : source.kind === 'epub'
        ? fromEpub(source.nav)
        : fromHtml(source.headings)
  if (entries.length === 0) return EMPTY
  return { kind: 'outline', source: source.kind, entries, guessed: false }
}

/** The rows a pane draws for a long outline: a window of them, with what the scroll bar needs. */
export function virtualWindow(
  entries: readonly OutlineEntry[],
  opts: { offset: number; limit: number },
): { rows: OutlineEntry[]; total: number; start: number; end: number } {
  const total = entries.length
  const start = Math.max(0, Math.min(total, Math.floor(opts.offset)))
  const end = Math.max(start, Math.min(total, start + Math.max(0, Math.floor(opts.limit))))
  return { rows: entries.slice(start, end), total, start, end }
}
