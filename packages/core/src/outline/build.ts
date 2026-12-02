/**
 * OTL-001 and OTL-004: build the outline from what the document gives, in the
 * order the spec sets: the PDF's own outline first, then the EPUB nav document,
 * then the document's headings, and finally nothing with a message that says so.
 *
 * A source outline is never silently reshaped: a node deeper than six levels is
 * clamped and counted, a node with no title is dropped and counted, and a
 * document over the entry cap is cut with the number that was cut.
 */
import { headingKey } from '../blocks/refs'
import {
  OUTLINE_MAX_DEPTH,
  OUTLINE_MAX_ENTRIES,
  countEntries,
  flattenOutline,
  type HeadingCandidate,
  type Outline,
  type OutlineEntry,
  type SourceNode,
} from './types'

export interface BuildOutlineInput {
  /** The PDF's own outline, when the viewer exposes one. */
  pdf?: SourceNode[]
  /** The EPUB nav document. */
  epub?: SourceNode[]
  /** Headings found in the document text. */
  headings?: HeadingCandidate[]
}

function entryId(title: string, depth: number, ordinal: number): string {
  const key = headingKey(title).slice(0, 60) || 'section'
  return `outline-${depth}-${key}-${ordinal}`
}

interface BuildState {
  dropped: number
  truncated: number
  ordinal: number
  kept: number
}

function countNodeTree(node: SourceNode): number {
  let total = 1
  for (const child of node.children ?? []) total += countNodeTree(child)
  return total
}

function fromNodes(nodes: SourceNode[], depth: number, state: BuildState): OutlineEntry[] {
  const out: OutlineEntry[] = []
  for (const node of nodes) {
    if (state.kept >= OUTLINE_MAX_ENTRIES) {
      state.truncated += countNodeTree(node)
      continue
    }
    const title = typeof node.title === 'string' ? node.title.trim() : ''
    // OTL-008 rule 2: a malformed outline drops the node it cannot read and keeps
    // the rest, rather than failing the whole outline.
    if (!title) {
      state.dropped += 1
      continue
    }
    const level = Math.min(OUTLINE_MAX_DEPTH, depth)
    state.kept += 1
    state.ordinal += 1
    const entry: OutlineEntry = {
      id: entryId(title, level, state.ordinal),
      title,
      depth: level,
      children: [],
    }
    if (typeof node.page === 'number' && Number.isFinite(node.page)) {
      entry.page = Math.max(1, Math.trunc(node.page))
    }
    if (typeof node.href === 'string' && node.href) entry.href = node.href
    if (node.children?.length) entry.children = fromNodes(node.children, depth + 1, state)
    out.push(entry)
  }
  return out
}

function fromHeadings(headings: HeadingCandidate[], state: BuildState): OutlineEntry[] {
  const roots: OutlineEntry[] = []
  // The stack holds the open ancestors: index 0 is depth 1.
  const stack: OutlineEntry[] = []
  for (const heading of headings) {
    if (state.kept >= OUTLINE_MAX_ENTRIES) {
      state.truncated += 1
      continue
    }
    const title = typeof heading.text === 'string' ? heading.text.trim() : ''
    if (!title) {
      state.dropped += 1
      continue
    }
    const depth = Math.min(OUTLINE_MAX_DEPTH, Math.max(1, Math.trunc(heading.level) || 1))
    state.kept += 1
    state.ordinal += 1
    const entry: OutlineEntry = {
      id: entryId(title, depth, state.ordinal),
      title,
      depth,
      children: [],
    }
    if (heading.page !== undefined) entry.page = heading.page
    if (heading.wordStart !== undefined) entry.wordStart = heading.wordStart
    while (stack.length > 0 && stack[stack.length - 1]!.depth >= depth) stack.pop()
    const parent = stack[stack.length - 1]
    if (parent) parent.children.push(entry)
    else roots.push(entry)
    stack.push(entry)
  }
  return roots
}

function finish(entries: OutlineEntry[], source: Outline['source'], state: BuildState): Outline {
  const outline: Outline = {
    entries,
    source,
    guessed: flattenOutline(entries).some((e) => e.guessed === true),
    dropped: state.dropped,
    truncated: state.truncated,
  }
  if (countEntries(entries) === 0) outline.emptyKey = 'outline.empty'
  return outline
}

export function buildOutline(input: BuildOutlineInput): Outline {
  const state: BuildState = { dropped: 0, truncated: 0, ordinal: 0, kept: 0 }

  if (input.pdf && input.pdf.length > 0) {
    const entries = fromNodes(input.pdf, 1, state)
    if (entries.length > 0) return finish(entries, 'pdf', state)
  }
  if (input.epub && input.epub.length > 0) {
    const entries = fromNodes(input.epub, 1, state)
    if (entries.length > 0) return finish(entries, 'epub', state)
  }
  if (input.headings && input.headings.length > 0) {
    const entries = fromHeadings(input.headings, state)
    if (entries.length > 0) return finish(entries, 'headings', state)
  }
  return {
    entries: [],
    source: 'headings',
    guessed: false,
    dropped: state.dropped,
    truncated: state.truncated,
    emptyKey: 'outline.empty',
  }
}

/**
 * OTL-001 rule 3: the entry the reader is in, by page. The last entry at or
 * before the page wins, because a page belongs to the section that started most
 * recently, not to the one that starts next.
 */
export function entryAtPage(entries: OutlineEntry[], page: number): OutlineEntry | null {
  const candidates: OutlineEntry[] = []
  const walk = (list: OutlineEntry[]) => {
    for (const entry of list) {
      if (entry.page !== undefined && entry.page <= page) candidates.push(entry)
      walk(entry.children)
    }
  }
  walk(entries)
  return candidates.length > 0 ? candidates[candidates.length - 1]! : null
}

/** The entry the reader is in, by word offset. Same rule, with offsets. */
export function entryAtWord(entries: OutlineEntry[], word: number): OutlineEntry | null {
  const candidates: OutlineEntry[] = []
  const walk = (list: OutlineEntry[]) => {
    for (const entry of list) {
      if (entry.wordStart !== undefined && entry.wordStart <= word) candidates.push(entry)
      walk(entry.children)
    }
  }
  walk(entries)
  return candidates.length > 0 ? candidates[candidates.length - 1]! : null
}
