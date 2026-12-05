/**
 * A page's own outline (DSG-14500..14504).
 *
 * The headings a page holds, in their page order, one line each with the heading's own text and its
 * depth shown by indentation rather than colour. A block without a heading adds no line, a plain
 * block is never listed, and the app never invents a heading out of a block's first words. A page
 * with one heading still shows one line. The panel is a reading aid: it never prints, never exports,
 * never counts its lines, never renames or deletes anything, and never keeps a reader's place after
 * the page is closed.
 */
import { toPlainText } from '../blocks/text'
import type { Block } from '../blocks/tree'

export const OUTLINE_LABEL_KEY = 'designer.headings.label'

export const OUTLINE_JUMP_KEY = 'designer.headings.jump'

export const OUTLINE_COLLAPSE_KEY = 'designer.headings.collapse'

export const OUTLINE_EXPAND_KEY = 'designer.headings.expand'

export const OUTLINE_HELP_KEY = 'designer.headings.help'

/** The deepest level the panel indents to; a deeper heading shows at this level (DSG-14503.3). */
export const OUTLINE_MAX_DEPTH = 4

/** Where the outline is drawn. */
export type OutlineSurface = 'page' | 'print' | 'file'

export interface OutlineLine {
  /** The heading block's own id, which a press jumps to. */
  id: string
  /** The heading's own text, never a guessed one. */
  text: string
  /** The heading's own level, as the block holds it. */
  level: number
  /** The depth the panel indents to, held at the deepest level the panel shows. */
  depth: number
  /** True when the heading is deeper than the panel indents to. */
  clamped: boolean
}

function headingLevel(block: Block): number | null {
  if (block.type !== 'heading') return null
  const level = block.props.level
  return typeof level === 'number' && Number.isFinite(level) ? Math.max(1, Math.trunc(level)) : 1
}

/** DSG-14500.1: the headings of a page in their own order, and nothing else. */
export function pageOutline(blocks: readonly Block[]): OutlineLine[] {
  const lines: OutlineLine[] = []
  for (const block of blocks) {
    const level = headingLevel(block)
    if (level === null) continue
    if (block.props.hidden === true) continue
    lines.push({
      id: block.id,
      text: toPlainText(block.text),
      level,
      depth: Math.min(level, OUTLINE_MAX_DEPTH),
      clamped: level > OUTLINE_MAX_DEPTH,
    })
  }
  return lines
}

export interface OutlinePanelView {
  lines: OutlineLine[]
  /** A page with no headings shows no panel at all, and no line about being empty. */
  shown: boolean
  /** The outline is never printed or exported (DSG-14500.6). */
  printed: false
  /** The panel never counts its lines (DSG-14503.6). */
  counted: false
  /** Only the reader collapses a group, with a control (DSG-14503.4). */
  collapses: 'control-only'
  /** The panel says nothing about itself. */
  notice: null
}

/** DSG-14500 to DSG-14503: what the page draws for its outline. */
export function outlinePanelView(input: {
  blocks: readonly Block[]
  surface?: OutlineSurface
}): OutlinePanelView {
  const lines = pageOutline(input.blocks)
  const surface = input.surface ?? 'page'
  return {
    lines,
    shown: surface === 'page' && lines.length > 0,
    printed: false,
    counted: false,
    collapses: 'control-only',
    notice: null,
  }
}

/**
 * DSG-14501.3: a press lands on the heading itself. When that heading is gone the press does
 * nothing at all rather than dropping the reader at the top of the page.
 */
export function outlineJump(lines: readonly OutlineLine[], id: string): string | null {
  return lines.some((line) => line.id === id) ? id : null
}

/** DSG-14501.2: one line is marked, the one the reader is at. */
export function outlineActive(lines: readonly OutlineLine[], id: string | null): string | null {
  if (!id) return null
  return lines.some((line) => line.id === id) ? id : null
}

/** The lines a collapsed group hides: every deeper heading that follows it. */
export function hiddenUnder(lines: readonly OutlineLine[], index: number): string[] {
  const from = lines[index]
  if (!from) return []
  const hidden: string[] = []
  for (let at = index + 1; at < lines.length; at += 1) {
    if (lines[at].depth <= from.depth) break
    hidden.push(lines[at].id)
  }
  return hidden
}
