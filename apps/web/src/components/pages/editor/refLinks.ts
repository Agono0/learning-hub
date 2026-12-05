/**
 * Wikilink spans in editor text and where they lead (pure, no DOM, no fetching).
 *
 * `findRefSpans` reads `[[Page]]`, `[[Page|text]]`, `[[Page#Heading]]`, `[[Page#^ID]]`, `[[#Heading]]`
 * and `![[...]]` the way the Markdown reader does, with document offsets in UTF-16 code units (safe
 * for Arabic). `resolveRefSpan` finds the page and the block a click should open. The editor
 * decides what a click does with the answer: open `page.id`, then scroll to `anchorDomId(block.id)`.
 */
import {
  resolvePageTarget,
  type Page,
  type PageAlias,
  type PageMap,
} from '@learning-hub/core/pages/index'
import {
  parseRefTarget,
  resolveRefAnchor,
  type Block,
  type ParsedRefTarget,
} from '@learning-hub/core/blocks/index'

export interface RefSpan {
  /** Offset of the first `[` (or the `!` of an embed). */
  start: number
  /** Offset just after the closing `]]`. */
  end: number
  embed: boolean
  /** The text between the brackets, untouched. */
  raw: string
  parsed: ParsedRefTarget
  /** Text to show for the link: the alias, else the heading, else the page title. */
  label: string
}

export interface RefContext {
  pages: PageMap
  workspaceId: string
  /** The page being edited, the target of same-page references. */
  currentPageId: string
  /** Live blocks of every page the editor can resolve into (at least the target pages). */
  blocks: readonly Block[]
  aliases?: readonly PageAlias[]
}

export type RefResolution =
  | { status: 'resolved'; page: Page; anchor: ReturnType<typeof resolveRefAnchor> }
  | { status: 'ambiguous' | 'unresolved'; page: null; anchor: null }

/** The element id the block view should carry so a link can scroll to it: matches `blockPermalink`'s `#b-<id>`. */
export function anchorDomId(blockId: string): string {
  return `b-${blockId}`
}

function labelOf(parsed: ParsedRefTarget): string {
  return parsed.alias ?? parsed.heading ?? parsed.page
}

/** All wikilinks on the text, in order. Code spans and the text of a newline-split link are skipped. */
export function findRefSpans(text: string): RefSpan[] {
  const spans: RefSpan[] = []
  let i = 0
  while (i < text.length) {
    const c = text[i]
    if (c === '`') {
      // Skip a code span: a run of backticks up to the same run.
      let n = 1
      while (text[i + n] === '`') n++
      const fence = '`'.repeat(n)
      const close = text.indexOf(fence, i + n)
      i = close >= 0 ? close + n : i + n
      continue
    }
    if (c === '\\') {
      i += 2
      continue
    }
    const embed = c === '!' && text.startsWith('[[', i + 1)
    if (embed || (c === '[' && text[i + 1] === '[')) {
      const open = embed ? i + 3 : i + 2
      const end = text.indexOf(']]', open)
      if (end > open && !text.slice(open, end).includes('\n')) {
        const raw = text.slice(open, end)
        const parsed = parseRefTarget(raw)
        spans.push({ start: i, end: end + 2, embed, raw, parsed, label: labelOf(parsed) })
        i = end + 2
        continue
      }
    }
    i++
  }
  return spans
}

/** The span that holds `offset` (start inclusive, end exclusive), or null. */
export function refAt(text: string, offset: number): RefSpan | null {
  return findRefSpans(text).find((s) => offset >= s.start && offset < s.end) ?? null
}

/**
 * Resolve a span to a page and, for `#Heading` or `#^ID`, to a block. A fragment that finds no block
 * keeps the page (`anchor.status` is `missing`): open the page and show no scroll target.
 */
export function resolveRefSpan(span: RefSpan, ctx: RefContext): RefResolution {
  const { parsed } = span
  let page: Page | undefined
  if (parsed.page === '') {
    const current = ctx.pages.get(ctx.currentPageId)
    // A bare `[[]]` has nothing to point at.
    if (current && current.deletedAt === null && (parsed.heading || parsed.blockId)) page = current
  } else {
    const found = resolvePageTarget(ctx.pages, ctx.workspaceId, parsed.page, ctx.aliases)
    if (found.status === 'resolved') page = found.page
    else return { status: found.status, page: null, anchor: null }
  }
  if (!page) return { status: 'unresolved', page: null, anchor: null }
  return { status: 'resolved', page, anchor: resolveRefAnchor(parsed, ctx.blocks, page.id) }
}
