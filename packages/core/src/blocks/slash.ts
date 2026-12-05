/**
 * Slash menu and `[[` autocomplete logic for the page editor. Pure text in,
 * text out: the editor passes the Markdown source and the caret offset and
 * gets back the active trigger, the ranked items, or the edited text.
 *
 * Markdown is the source of truth, so every slash item inserts the Markdown
 * that `importMarkdown` reads back as that block type. Page links here are
 * page titles only: `[[Title]]`. Heading and block references, aliases and
 * escaping wait for the agreed link syntax contract, so a query that already
 * holds `#`, `^` or `|` opens no menu.
 */

import { normalizeBlockId } from './refs'
import { newColumnsMarkdown } from './columns'
import { newTabsMarkdown } from './tabs'

export interface SlashItem {
  /** Stable id, also the suffix of the catalog label key `editor.slash.item.<id>`. */
  id: string
  /** The registered block type this item creates. */
  type: string
  /** English label and match words. A translated label can be matched too. */
  label: string
  keywords: readonly string[]
  /** Markdown written in place of the `/query` text. */
  insert: string
  /** Characters to move the caret back from the end of `insert`. */
  caretBack: number
}

const CARRIER_TOGGLE = '<!--lh:block {"type":"toggle","props":{"open":false}}-->'

/** A carrier line for a block with no markdown form of its own; the card fills in its address. */
function carrier(type: string): string {
  return `<!--lh:block ${JSON.stringify({ type, props: {} })}-->`
}

/** The menu order. Each `type` must exist in the default registry (tested). */
export const SLASH_ITEMS: readonly SlashItem[] = [
  {
    id: 'text',
    type: 'paragraph',
    label: 'Text',
    keywords: ['text', 'paragraph', 'plain'],
    insert: '',
    caretBack: 0,
  },
  {
    id: 'h1',
    type: 'heading',
    label: 'Heading 1',
    keywords: ['heading', 'title', 'h1', 'header'],
    insert: '# ',
    caretBack: 0,
  },
  {
    id: 'h2',
    type: 'heading',
    label: 'Heading 2',
    keywords: ['heading', 'h2', 'subtitle'],
    insert: '## ',
    caretBack: 0,
  },
  {
    id: 'h3',
    type: 'heading',
    label: 'Heading 3',
    keywords: ['heading', 'h3'],
    insert: '### ',
    caretBack: 0,
  },
  {
    id: 'bullet',
    type: 'bulleted_list_item',
    label: 'Bulleted list',
    keywords: ['bullet', 'list', 'ul'],
    insert: '- ',
    caretBack: 0,
  },
  {
    id: 'numbered',
    type: 'numbered_list_item',
    label: 'Numbered list',
    keywords: ['number', 'list', 'ol'],
    insert: '1. ',
    caretBack: 0,
  },
  {
    id: 'todo',
    type: 'to_do',
    label: 'To-do',
    keywords: ['todo', 'task', 'checkbox'],
    insert: '- [ ] ',
    caretBack: 0,
  },
  {
    id: 'toggle',
    type: 'toggle',
    label: 'Toggle',
    keywords: ['toggle', 'collapse', 'fold'],
    insert: CARRIER_TOGGLE,
    caretBack: 0,
  },
  {
    id: 'quote',
    type: 'quote',
    label: 'Quote',
    keywords: ['quote', 'blockquote'],
    insert: '> ',
    caretBack: 0,
  },
  {
    id: 'callout',
    type: 'callout',
    label: 'Callout',
    keywords: ['callout', 'note', 'admonition', 'info'],
    insert: '> [!note] ',
    caretBack: 0,
  },
  {
    id: 'code',
    type: 'code',
    label: 'Code',
    keywords: ['code', 'fence', 'snippet'],
    insert: '```\n\n```',
    caretBack: 4,
  },
  {
    id: 'divider',
    type: 'divider',
    label: 'Divider',
    keywords: ['divider', 'line', 'rule', 'hr'],
    insert: '---\n',
    caretBack: 0,
  },
  {
    id: 'equation',
    type: 'equation',
    label: 'Equation',
    keywords: ['equation', 'math', 'latex', 'tex'],
    insert: '$$\n\n$$',
    caretBack: 3,
  },
  {
    id: 'image',
    type: 'image',
    label: 'Image',
    keywords: ['image', 'picture', 'photo'],
    insert: '![]()',
    caretBack: 1,
  },
  {
    id: 'columns2',
    type: 'column_list',
    label: 'Two columns',
    keywords: ['columns', 'column', 'layout', 'two'],
    insert: newColumnsMarkdown(2),
    caretBack: 0,
  },
  {
    id: 'columns3',
    type: 'column_list',
    label: 'Three columns',
    keywords: ['columns', 'column', 'layout', 'three'],
    insert: newColumnsMarkdown(3),
    caretBack: 0,
  },
  {
    id: 'bookmark',
    type: 'bookmark',
    label: 'Bookmark',
    keywords: ['bookmark', 'link', 'card', 'url'],
    insert: carrier('bookmark'),
    caretBack: 0,
  },
  {
    id: 'date',
    type: 'date',
    label: 'Date',
    keywords: ['date', 'day', 'calendar'],
    insert: carrier('date'),
    caretBack: 0,
  },
  {
    id: 'video',
    type: 'video',
    label: 'Video',
    keywords: ['video', 'movie', 'clip'],
    insert: carrier('video'),
    caretBack: 0,
  },
  {
    id: 'audio',
    type: 'audio',
    label: 'Audio',
    keywords: ['audio', 'sound', 'podcast'],
    insert: carrier('audio'),
    caretBack: 0,
  },
  {
    id: 'pdf',
    type: 'pdf',
    label: 'PDF',
    keywords: ['pdf', 'document'],
    insert: carrier('pdf'),
    caretBack: 0,
  },
  {
    id: 'file',
    type: 'file',
    label: 'File',
    keywords: ['file', 'attachment', 'upload'],
    insert: carrier('file'),
    caretBack: 0,
  },
  {
    id: 'embed',
    type: 'embed',
    label: 'Embed',
    keywords: ['embed', 'youtube', 'vimeo', 'figma', 'spotify', 'iframe'],
    insert: carrier('embed'),
    caretBack: 0,
  },
  {
    id: 'tabs',
    type: 'tabs',
    label: 'Tabs',
    keywords: ['tabs', 'tab', 'panes', 'sections'],
    insert: newTabsMarkdown(2),
    caretBack: 0,
  },
]

export interface SlashTrigger {
  /** Offset of the `/`. */
  start: number
  /** Offset just after the query, which is the caret. */
  end: number
  query: string
}

function lineStart(text: string, offset: number): number {
  return text.lastIndexOf('\n', offset - 1) + 1
}

/** True when `offset` sits inside an open ``` fence, where `/` is plain text. */
function insideFence(text: string, offset: number): boolean {
  let open = false
  for (const line of text.slice(0, lineStart(text, offset)).split('\n')) {
    if (/^\s*```/.test(line)) open = !open
  }
  return open
}

/**
 * The slash trigger at the caret, or null. A `/` opens the menu when it starts
 * a line or follows whitespace, the text between it and the caret has no
 * whitespace, and the caret is not inside a code fence. A URL such as
 * `https://x` never opens it because the `/` follows a colon.
 */
export function detectSlashTrigger(text: string, caret: number): SlashTrigger | null {
  if (caret < 1 || caret > text.length) return null
  const from = lineStart(text, caret)
  const before = text.slice(from, caret)
  const slash = before.lastIndexOf('/')
  if (slash === -1) return null
  const query = before.slice(slash + 1)
  if (/\s/.test(query)) return null
  if (slash > 0 && !/\s/.test(before[slash - 1])) return null
  if (insideFence(text, caret)) return null
  return { start: from + slash, end: caret, query }
}

function fold(s: string): string {
  return s.normalize('NFKC').toLowerCase()
}

/**
 * Items matching `query`, best first: label prefix, keyword prefix, label
 * substring, keyword substring. An empty query returns every item in menu
 * order. `labelOf` lets the caller match the translated label as well.
 */
export function filterSlashItems(
  query: string,
  items: readonly SlashItem[] = SLASH_ITEMS,
  labelOf: (item: SlashItem) => string = (i) => i.label,
): SlashItem[] {
  const q = fold(query.trim())
  if (!q) return [...items]
  const scored: { item: SlashItem; score: number; index: number }[] = []
  items.forEach((item, index) => {
    const labels = [fold(labelOf(item)), fold(item.label)]
    const words = item.keywords.map(fold)
    let score = 0
    if (labels.some((l) => l.startsWith(q))) score = 4
    else if (words.some((w) => w.startsWith(q))) score = 3
    else if (labels.some((l) => l.includes(q))) score = 2
    else if (words.some((w) => w.includes(q))) score = 1
    if (score > 0) scored.push({ item, score, index })
  })
  return scored.sort((a, b) => b.score - a.score || a.index - b.index).map((s) => s.item)
}

export interface TextEdit {
  text: string
  caret: number
}

/**
 * Replace the `/query` with the item's Markdown. A block item must stand at
 * the start of its line, so the text before the slash on that line is kept
 * only when it is blank, and a non-blank prefix gets a line break first.
 */
export function applySlashItem(text: string, trigger: SlashTrigger, item: SlashItem): TextEdit {
  const from = lineStart(text, trigger.start)
  const prefix = text.slice(from, trigger.start)
  const lead = prefix.trim() === '' ? '' : '\n'
  const head = text.slice(0, trigger.start) + lead
  const tail = text.slice(trigger.end)
  const out = head + item.insert + tail
  return { text: out, caret: head.length + item.insert.length - item.caretBack }
}

export interface WikilinkTrigger {
  /** Offset of the first `[` of `[[`. */
  start: number
  /** The caret. */
  end: number
  query: string
  /** Offset just after an existing closing `]]` that follows the caret, else equal to `end`. */
  closeEnd: number
}

/**
 * The open `[[` at the caret, or null. The query is the text after `[[` up to
 * the caret on one line. It holds no bracket and no `|` (aliases are typed by
 * hand). `#` may appear and starts a fragment (see `splitWikilinkQuery`); `^`
 * only after that `#`. An existing `]]` right after the caret is reported so
 * the insert does not double it.
 */
export function detectWikilinkTrigger(text: string, caret: number): WikilinkTrigger | null {
  if (caret < 2 || caret > text.length) return null
  const from = lineStart(text, caret)
  const before = text.slice(from, caret)
  const open = before.lastIndexOf('[[')
  if (open === -1) return null
  const query = before.slice(open + 2)
  if (/[[\]|]/.test(query)) return null
  // `#` starts a heading or block fragment; a `^` is only valid after it.
  if (query.startsWith('^') || (query.includes('^') && !query.includes('#'))) return null
  if (insideFence(text, caret)) return null
  const rest = text.slice(caret)
  const closeEnd = rest.startsWith(']]') ? caret + 2 : caret
  return { start: from + open, end: caret, query, closeEnd }
}

export type WikilinkQuery =
  | { stage: 'title'; title: string }
  | { stage: 'heading'; title: string; needle: string }
  | { stage: 'block'; title: string; needle: string }

/**
 * Split what was typed after `[[` the way the link reader does: the first `#`
 * ends the title (an empty title means the page being edited). After it, a
 * leading `^` means a block id link and the rest filters blocks; anything
 * else filters headings, and later `#` or `^` characters stay in the heading.
 */
export function splitWikilinkQuery(query: string): WikilinkQuery {
  const hash = query.indexOf('#')
  if (hash === -1) return { stage: 'title', title: query }
  const title = query.slice(0, hash)
  const frag = query.slice(hash + 1)
  if (frag.startsWith('^')) return { stage: 'block', title, needle: frag.slice(1) }
  return { stage: 'heading', title, needle: frag }
}

export interface LinkTarget {
  /** Page title; empty for a link to the same page. */
  title: string
  heading?: string
  blockId?: string
}

/** Titles the title-only link form can hold. */
export function isLinkableTitle(title: string): boolean {
  const t = title.trim()
  return t !== '' && !/[[\]#^|\n]/.test(t)
}

/**
 * Write `[[Title]]` in place of `[[query`. Returns null for a title that the
 * title-only form cannot hold (see `isLinkableTitle`), so the caller can show
 * the page without inserting a link that would break on re-read.
 */
export function applyWikilink(
  text: string,
  trigger: WikilinkTrigger,
  title: string,
): TextEdit | null {
  if (!isLinkableTitle(title)) return null
  const link = `[[${title.trim()}]]`
  const out = text.slice(0, trigger.start) + link + text.slice(trigger.closeEnd)
  return { text: out, caret: trigger.start + link.length }
}

/**
 * Next highlighted index for a menu of `count` rows when `key` arrives.
 * ArrowDown and Tab step forward, ArrowUp steps back, both wrap. Other keys
 * keep the index. An empty menu always answers 0.
 */
export function moveMenuIndex(index: number, count: number, key: string): number {
  if (count <= 0) return 0
  if (key === 'ArrowDown' || key === 'Tab') return (index + 1) % count
  if (key === 'ArrowUp') return (index - 1 + count) % count
  return Math.min(Math.max(index, 0), count - 1)
}

export interface TitleHit {
  id: string
  title: string
  kind: string
}

/** Page kinds a `[[` link can name. Rows, layouts and templates are not link targets. */
export const LINKABLE_PAGE_KINDS: readonly string[] = ['doc', 'database']

/**
 * Order search hits for the `[[` list: exact title, then title prefix, then
 * the rest, each group by shorter title first and then by input order. Kinds
 * that cannot be linked and titles that do not contain the query are dropped. At most `limit` hits are returned.
 */
export function rankPageTitles<T extends TitleHit>(
  query: string,
  pages: readonly T[],
  limit = 8,
): T[] {
  const q = fold(query.trim())
  const rank = (title: string) => {
    const t = fold(title)
    return t === q ? 0 : t.startsWith(q) ? 1 : 2
  }
  return pages
    .map((page, index) => ({ page, index }))
    .filter(({ page }) => LINKABLE_PAGE_KINDS.includes(page.kind) && fold(page.title).includes(q))
    .sort(
      (a, b) =>
        rank(a.page.title) - rank(b.page.title) ||
        a.page.title.length - b.page.title.length ||
        a.index - b.index,
    )
    .slice(0, limit)
    .map(({ page }) => page)
}

export interface MenuPlacement {
  left: number
  top: number
  width: number
  /** True when the menu opens above the caret. */
  above: boolean
}

/**
 * Where to put a popup of `size` for a caret at `anchor` (viewport pixels). It
 * stays inside the viewport with an 8px margin, is never wider than the
 * viewport, opens above the caret when there is not room below and more room
 * above, and in a right to left line it ends at the caret instead of
 * starting there.
 */
export function placeMenu(input: {
  anchor: { left: number; top: number; bottom: number }
  viewport: { width: number; height: number }
  size: { width: number; height: number }
  dir: 'ltr' | 'rtl'
}): MenuPlacement {
  const margin = 8
  const { anchor, viewport, size, dir } = input
  const width = Math.min(size.width, Math.max(0, viewport.width - margin * 2))
  const wanted = dir === 'rtl' ? anchor.left - width : anchor.left
  const left = Math.min(Math.max(wanted, margin), Math.max(margin, viewport.width - width - margin))
  const below = viewport.height - anchor.bottom - margin
  const aboveRoom = anchor.top - margin
  const above = below < size.height && aboveRoom > below
  const top = above ? Math.max(margin, anchor.top - size.height) : anchor.bottom + 4
  return { left, top, width, above }
}

/**
 * Write a link in place of `[[query`: `[[Title]]`, `[[Title#Heading]]` or
 * `[[Title#^ID]]` (an empty title makes the same page form `[[#Heading]]`).
 * The block id is written in upper case. Returns null when the link reader
 * could not read the result back: a title with `#`, a leading `^`, a bracket,
 * a bar or a line break, heading text with a bar, bracket, backslash or line
 * break, a block id that is not 26 Crockford characters, both a heading and
 * a block id, or an empty title with no fragment.
 */
export function applyLinkTarget(
  text: string,
  trigger: WikilinkTrigger,
  target: LinkTarget,
): TextEdit | null {
  const title = target.title.trim()
  if (title && !isLinkableTitle(title)) return null
  if (target.heading !== undefined && target.blockId !== undefined) return null
  let inner = title
  if (target.heading !== undefined) {
    const heading = target.heading.trim()
    if (heading === '' || /[|[\]\\\n]/.test(heading)) return null
    inner = `${title}#${heading}`
  } else if (target.blockId !== undefined) {
    const id = normalizeBlockId(target.blockId)
    if (!id) return null
    inner = `${title}#^${id}`
  } else if (!title) return null
  const link = `[[${inner}]]`
  return {
    text: text.slice(0, trigger.start) + link + text.slice(trigger.closeEnd),
    caret: trigger.start + link.length,
  }
}
