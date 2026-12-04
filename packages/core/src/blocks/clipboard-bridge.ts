/**
 * The seam between the live block tree and the clipboard rules (spec 02.05 BLK-090, BLK-101).
 *
 * `clipboard.ts` and `paste.ts` speak in serialized blocks; the editor holds `Block` rows with runs
 * and typed props. This module converts both ways so one copy writes the four formats from the
 * selected rows, and one paste reads the first present format (internal payload, then HTML, then
 * Markdown, then plain text) into the rows to insert. Direction travels with the text: a block's
 * own `dir` override is written to `dir=` in the HTML and the payload, a pasted `dir=` becomes the
 * block's override, and direction control characters are stripped from pasted text, because stored
 * text never carries them (`bidi.ts`).
 *
 * Pure: the caller parses the clipboard's HTML into `HtmlNode`s and applies the inserts.
 */
import type { Block } from './tree'
import { isBlockHidden } from './hidden'
import { toPlainText } from './text'
import { defaultRegistry } from './index'
import { importMarkdown } from './markdown'
import { newBlockId } from './ids'
import { stripDirectionControls } from './bidi'
import type { ClipboardBlock } from './clipboard'
import {
  chooseFormat,
  plainTextBlocks,
  planPaste,
  readPayload,
  sanitizeNode,
  type ClipboardLike,
  type HtmlNode,
  type PasteFormat,
  type PastePlan,
  type SerializedBlock,
} from './paste'
import { DEFAULT_MAX_DEPTH } from './registry'

/** A page holds at most this many block rows (the database refuses the next one). */
export const PAGE_BLOCK_LIMIT = 20_000

const HEADING_MAX = 3

type Dir = 'auto' | 'ltr' | 'rtl'

/** The selected rows as serialized blocks: children nest under a selected parent, order is kept. */
export function blocksToClipboard(
  blocks: readonly Block[],
  selectedIds: readonly string[],
): ClipboardBlock[] {
  const wanted = new Set(selectedIds)
  const byId = new Map<string, ClipboardBlock>()
  const roots: ClipboardBlock[] = []
  for (const block of blocks) {
    if (!wanted.has(block.id)) continue
    const props = block.props ?? {}
    const item: ClipboardBlock = {
      id: block.id,
      type: block.type,
      text: toPlainText(block.text ?? []),
      props: { ...props },
      ...(typeof props.level === 'number' ? { level: props.level } : {}),
      ...(typeof props.checked === 'boolean' ? { checked: props.checked } : {}),
      ...(typeof props.language === 'string' ? { language: props.language } : {}),
      ...(block.dir && block.dir !== 'auto' ? { dir: block.dir } : {}),
      ...(isBlockHidden(block) ? { hidden: true } : {}),
    }
    byId.set(block.id, item)
    const parent = block.parentId === null ? undefined : byId.get(block.parentId)
    if (parent) (parent.children ??= []).push(item)
    else roots.push(item)
  }
  return roots
}

/** One block to create from a paste. */
export interface PasteDraft {
  type: string
  props: Record<string, unknown>
  text: string
  dir?: 'ltr' | 'rtl'
  children: PasteDraft[]
}

const known = new Set(defaultRegistry.list().map((spec) => spec.type))

function draftOf(
  type: string,
  text: string,
  props: Record<string, unknown> = {},
  dir?: unknown,
): PasteDraft {
  return {
    type,
    props,
    text: stripDirectionControls(text),
    ...(dir === 'ltr' || dir === 'rtl' ? { dir } : {}),
    children: [],
  }
}

function fromSerialized(block: SerializedBlock): PasteDraft {
  const text = typeof block.text === 'string' ? block.text : ''
  const props =
    typeof block.props === 'object' && block.props !== null && !Array.isArray(block.props)
      ? { ...(block.props as Record<string, unknown>) }
      : {}
  if (typeof block.level === 'number') props.level = Math.min(HEADING_MAX, Math.max(1, block.level))
  if (typeof block.checked === 'boolean') props.checked = block.checked
  if (typeof block.language === 'string') props.language = block.language
  delete props.hidden
  const type = known.has(block.type) ? block.type : 'paragraph'
  const draft = draftOf(type, text, type === block.type ? props : {}, block.dir)
  if (Array.isArray(block.children))
    draft.children = (block.children as SerializedBlock[]).map(fromSerialized)
  return draft
}

function textOf(node: HtmlNode): string {
  if (node.tag === 'br') return '\n'
  return (node.text ?? '') + (node.children ?? []).map(textOf).join('')
}

function fromListItem(node: HtmlNode, ordered: boolean, inherited: string | undefined): PasteDraft {
  const raw = textOf(node)
  const task = /^\[( |x|X)\]\s?/.exec(raw)
  const dir = node.attrs?.dir ?? inherited
  if (task) {
    return draftOf(
      'to_do',
      raw.slice(task[0].length),
      { checked: task[1]!.toLowerCase() === 'x' },
      dir,
    )
  }
  return draftOf(ordered ? 'numbered_list_item' : 'bulleted_list_item', raw, {}, dir)
}

function walkHtml(nodes: readonly HtmlNode[], out: PasteDraft[], dir?: string): void {
  let loose = ''
  const flush = () => {
    if (loose.trim() !== '') out.push(draftOf('paragraph', loose.trim(), {}, dir))
    loose = ''
  }
  for (const node of nodes) {
    const nodeDir = node.attrs?.dir ?? dir
    const heading = /^h([1-6])$/.exec(node.tag)
    if (heading) {
      flush()
      out.push(
        draftOf(
          'heading',
          textOf(node),
          { level: Math.min(HEADING_MAX, Number(heading[1])) },
          nodeDir,
        ),
      )
    } else if (node.tag === 'p') {
      flush()
      out.push(draftOf('paragraph', textOf(node), {}, nodeDir))
    } else if (node.tag === 'blockquote') {
      flush()
      out.push(draftOf('quote', textOf(node), {}, nodeDir))
    } else if (node.tag === 'pre') {
      flush()
      const code = (node.children ?? []).find((c) => c.tag === 'code')
      const language = code?.attrs?.['data-language'] ?? ''
      out.push(draftOf('code', textOf(node), { language, wrap: false }))
    } else if (node.tag === 'ul' || node.tag === 'ol') {
      flush()
      for (const item of node.children ?? [])
        if (item.tag === 'li') out.push(fromListItem(item, node.tag === 'ol', nodeDir))
    } else if (node.tag === 'li') {
      flush()
      out.push(fromListItem(node, false, nodeDir))
    } else {
      loose += textOf(node)
    }
  }
  flush()
}

/** A draft per block of the HTML, after the sanitizer has unwrapped what the allowlist refuses. */
export function htmlToDrafts(nodes: readonly HtmlNode[]): PasteDraft[] {
  const out: PasteDraft[] = []
  walkHtml(
    nodes.flatMap((n) => sanitizeNode(n)),
    out,
  )
  return out
}

function markdownToDrafts(markdown: string): PasteDraft[] {
  const imported = importMarkdown(defaultRegistry, markdown, { pageId: 'paste', newId: newBlockId })
  const byId = new Map<string, PasteDraft>()
  const roots: PasteDraft[] = []
  for (const block of imported.blocks) {
    const draft = draftOf(
      known.has(block.type) ? block.type : 'paragraph',
      toPlainText(block.text ?? []),
      { ...(block.props ?? {}) },
      block.dir,
    )
    byId.set(block.id, draft)
    const parent = block.parentId === null ? undefined : byId.get(block.parentId)
    if (parent) parent.children.push(draft)
    else roots.push(draft)
  }
  return roots
}

export interface ReadClipboard {
  format: PasteFormat
  drafts: PasteDraft[]
  /** Fields of a newer internal payload that this app dropped. */
  dropped: number
  newer: boolean
}

/**
 * The first present format wins, in the fixed order. A format that is present but yields nothing
 * (an HTML fragment of only tags, a damaged payload) falls through to the next, so a paste never
 * silently inserts nothing while text is on the clipboard.
 */
export function readClipboard(
  clipboard: ClipboardLike,
  htmlNodes: readonly HtmlNode[] = [],
): ReadClipboard | null {
  const order: PasteFormat[] = ['internal', 'html', 'markdown', 'plain']
  const first = chooseFormat(clipboard)
  if (first === null) return null
  for (const format of order.slice(order.indexOf(first))) {
    const raw = clipboard[format]
    if (typeof raw !== 'string' || raw.trim() === '') continue
    if (format === 'internal') {
      const payload = readPayload(raw)
      if (payload && payload.blocks.length > 0)
        return {
          format,
          drafts: payload.blocks.map(fromSerialized),
          dropped: payload.unknown,
          newer: payload.newer,
        }
    } else if (format === 'html') {
      const drafts = htmlToDrafts(htmlNodes)
      if (drafts.length > 0) return { format, drafts, dropped: 0, newer: false }
    } else if (format === 'markdown') {
      const drafts = markdownToDrafts(raw)
      if (drafts.length > 0) return { format, drafts, dropped: 0, newer: false }
    } else {
      const drafts = plainTextBlocks(raw).map((text) => draftOf('paragraph', text))
      if (drafts.length > 0) return { format, drafts, dropped: 0, newer: false }
    }
  }
  return null
}

export function countDrafts(drafts: readonly PasteDraft[]): number {
  return drafts.reduce((sum, d) => sum + 1 + countDrafts(d.children), 0)
}

/** One row to insert, in the order the batch must send them. */
export interface PasteInsert {
  id: string
  parentId: string | null
  index: number
  type: string
  props: Record<string, unknown>
  text: string
  dir?: 'ltr' | 'rtl'
}

/**
 * Rows for the drafts, placed from `index` under `parentId`. A child the model would refuse under
 * its parent (a heading holds nothing, a list item may only hold what the registry allows, the
 * depth cap) is placed right after that parent as its sibling instead, so one paste is never
 * refused whole. `depth` is the level the first row sits at (0 is the top level).
 */
export function placeDrafts(
  drafts: readonly PasteDraft[],
  at: { parentId: string | null; index: number; depth: number },
  newId: () => string = newBlockId,
): PasteInsert[] {
  const out: PasteInsert[] = []
  const place = (
    list: readonly PasteDraft[],
    parentId: string | null,
    depth: number,
    start: number,
  ): void => {
    let index = start
    const queue = [...list]
    while (queue.length > 0) {
      const draft = queue.shift()!
      const id = newId()
      out.push({
        id,
        parentId,
        index,
        type: draft.type,
        props: draft.props,
        text: draft.text,
        ...(draft.dir ? { dir: draft.dir } : {}),
      })
      index += 1
      const nests = (kid: PasteDraft) =>
        defaultRegistry.checkNest(draft.type, kid.type, depth + 1, DEFAULT_MAX_DEPTH).ok
      const inside = draft.children.filter(nests)
      const spill = draft.children.filter((kid) => !nests(kid))
      if (inside.length > 0) place(inside, id, depth + 1, 0)
      queue.unshift(...spill)
    }
  }
  place(drafts, at.parentId, at.depth, at.index)
  return out
}

/** The plan for one paste into a text row: refusal count, caret split, or a plain insert. */
export function planClipboardPaste(input: {
  drafts: readonly PasteDraft[]
  targetKind: 'text' | 'code' | 'empty'
  text: string
  caret: number
  pageCount: number
}): PastePlan {
  return planPaste({
    targetKind: input.targetKind,
    text: input.text,
    caret: input.caret,
    incoming: countDrafts(input.drafts),
    pageCount: input.pageCount,
    pageLimit: PAGE_BLOCK_LIMIT,
  })
}
