import {
  blocksToClipboard,
  placeDrafts,
  planClipboardPaste,
  type PasteInsert,
  type ReadClipboard,
} from '@learning-hub/core/blocks/clipboard-bridge'
import { copyBlocks, type ClipboardWrite } from '@learning-hub/core/blocks/clipboard'
import type { ClipboardLike, HtmlNode } from '@learning-hub/core/blocks/paste'
import { textToRuns, type Block } from '@learning-hub/core/blocks/index'
import { stripDirectionControls } from '@learning-hub/core/blocks/bidi'
import type { BlockOp } from '@/lib/blocks-api'
import { depthOf } from './block-view'

/**
 * Copy, cut and paste on the block surface (spec 02.05 BLK-090, BLK-101), the browser half of
 * `core/blocks/clipboard-bridge`: this file reads and writes the clipboard's formats and turns a
 * paste into the operations the blocks route takes. The rules themselves (format order, sanitizing,
 * the page limit, where a block may nest) are core's; nothing here restates them.
 */

/** The internal payload travels under its own type next to the three text formats. */
export const INTERNAL_MIME = 'application/x-learning-hub-blocks'

const SKIPPED_TAGS = new Set(['script', 'style', 'meta', 'head', 'title', 'link'])
const KEPT_ATTRS = ['dir', 'lang', 'href', 'src', 'alt', 'data-language']

function toNode(node: Node): HtmlNode | null {
  if (node.nodeType === 3) return { tag: '#text', text: node.textContent ?? '' }
  if (node.nodeType !== 1) return null
  const el = node as Element
  const tag = el.tagName.toLowerCase()
  if (SKIPPED_TAGS.has(tag)) return null
  const attrs: Record<string, string> = {}
  for (const name of KEPT_ATTRS) {
    const value = el.getAttribute(name)
    if (value !== null) attrs[name] = value
  }
  const children = [...el.childNodes].map(toNode).filter((n): n is HtmlNode => n !== null)
  return { tag, attrs, ...(children.length ? { children } : {}) }
}

/** The clipboard's HTML as nodes for the sanitizer. Scripts and styles never get this far. */
export function parseClipboardHtml(html: string): HtmlNode[] {
  if (html.trim() === '') return []
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return [...doc.body.childNodes].map(toNode).filter((n): n is HtmlNode => n !== null)
}

export function readClipboardData(data: DataTransfer): ClipboardLike {
  return {
    internal: data.getData(INTERNAL_MIME),
    html: data.getData('text/html'),
    markdown: data.getData('text/markdown'),
    plain: data.getData('text/plain'),
  }
}

export function writeClipboardData(data: DataTransfer, write: ClipboardWrite): void {
  if (write.internal !== undefined) data.setData(INTERNAL_MIME, write.internal)
  data.setData('text/html', write.html)
  data.setData('text/markdown', write.markdown)
  data.setData('text/plain', write.plain)
}

/** What a copy of selected rows writes: the four formats, from the rows' own text and props. */
export function copyRows(live: readonly Block[], selectedIds: readonly string[]): ClipboardWrite {
  // A selected row's children go with it, selected or not.
  const wanted = new Set(selectedIds)
  for (const block of live) {
    let parent = block.parentId ?? null
    let guard = 0
    while (parent !== null && guard++ < 64) {
      if (wanted.has(parent)) {
        wanted.add(block.id)
        break
      }
      parent = live.find((b) => b.id === parent)?.parentId ?? null
    }
  }
  return copyBlocks({ blocks: blocksToClipboard(live, [...wanted]) })
}

/** What a copy of part of one row's text writes: the three text formats, never a block payload. */
export function copyText(partial: string): ClipboardWrite {
  return copyBlocks({ blocks: [], partialText: stripDirectionControls(partial) })
}

export type PasteResult =
  | { kind: 'refuse'; wouldAdd: number; limit: number }
  | { kind: 'inline'; text: string }
  | { kind: 'ops'; ops: BlockOp[]; focus: string | null }

const siblingsOf = (live: readonly Block[], parentId: string | null): Block[] =>
  live.filter((b) => (b.parentId ?? null) === parentId)

const insertOps = (inserts: readonly PasteInsert[]): BlockOp[] =>
  inserts.map((row) => ({
    kind: 'insert',
    id: row.id,
    parentId: row.parentId,
    index: row.index,
    type: row.type,
    props: row.props,
    text: textToRuns(row.text) as { t: string }[],
    ...(row.dir ? { dir: row.dir } : {}),
  }))

const TAIL_TYPES = new Set([
  'paragraph',
  'bulleted_list_item',
  'numbered_list_item',
  'to_do',
  'quote',
  'heading',
])

/**
 * The operations for one paste into a text row. One plain paragraph is typed into the row at the
 * caret (direction controls already stripped). Several blocks, or one block that is not a plain
 * paragraph, become rows: into an empty row they replace it, at the caret of a text row they split
 * it (the text after the caret follows the pasted rows), and a paste past the page limit is refused
 * whole with the count.
 */
export function pasteOps(input: {
  live: readonly Block[]
  target: Block
  value: string
  selStart: number
  selEnd: number
  read: ReadClipboard
  pageCount: number
  newId?: () => string
}): PasteResult {
  const { read, target } = input
  const only = read.drafts.length === 1 ? read.drafts[0]! : null
  if (
    only !== null &&
    only.type === 'paragraph' &&
    only.children.length === 0 &&
    only.dir === undefined
  )
    return { kind: 'inline', text: only.text }

  const empty = input.value.trim() === ''
  const caret = input.selStart
  const plan = planClipboardPaste({
    drafts: read.drafts,
    targetKind: empty ? 'empty' : 'text',
    text: input.value,
    caret,
    pageCount: input.pageCount,
  })
  if (plan.action === 'refuse')
    return { kind: 'refuse', wouldAdd: plan.wouldAdd, limit: plan.limit }

  const parentId = target.parentId ?? null
  const at = siblingsOf(input.live, parentId).findIndex((b) => b.id === target.id)
  const before = input.value.slice(0, caret)
  const after = input.value.slice(input.selEnd)
  const intoStart = !empty && caret === 0 && input.selEnd === 0
  const ops: BlockOp[] = []
  let index = at + 1
  if (plan.action === 'split-insert') {
    ops.push({ kind: 'update', id: target.id, text: textToRuns(before) as { t: string }[] })
  } else if (intoStart) {
    index = at
  } else if (empty) {
    index = at
  }
  const inserts = placeDrafts(
    read.drafts,
    { parentId, index, depth: depthOf(input.live, target.id) },
    input.newId,
  )
  ops.push(...insertOps(inserts))
  if (plan.action === 'split-insert' && after !== '') {
    const topLevel = inserts.filter((r) => r.parentId === parentId)
    const tailIndex = (topLevel.at(-1)?.index ?? at) + 1
    ops.push({
      kind: 'insert',
      parentId,
      index: tailIndex,
      type: TAIL_TYPES.has(target.type) ? target.type : 'paragraph',
      props: TAIL_TYPES.has(target.type) ? target.props : {},
      text: textToRuns(after) as { t: string }[],
      ...(target.dir && target.dir !== 'auto' ? { dir: target.dir } : {}),
    })
  }
  if (empty && plan.action === 'insert-blocks') ops.push({ kind: 'delete', id: target.id })
  const last = inserts.at(-1)
  return { kind: 'ops', ops, focus: last?.id ?? null }
}

/**
 * The moves a paste of cut rows makes: the cut rows keep their ids, their words and their
 * children, and land together after `anchorId` (or first among the siblings when it has no row to
 * follow). Each move is worked out against the sibling list as the earlier moves left it. Pasting
 * a row into its own subtree does nothing.
 */
export function cutMoveOps(
  live: readonly Block[],
  cutIds: readonly string[],
  target: Block,
  place: 'before' | 'after',
): BlockOp[] {
  const cutSet = new Set(cutIds)
  const roots = live.filter((b) => {
    if (!cutSet.has(b.id)) return false
    let p = b.parentId ?? null
    let guard = 0
    while (p !== null && guard++ < 64) {
      if (cutSet.has(p)) return false
      p = live.find((x) => x.id === p)?.parentId ?? null
    }
    return true
  })
  const inside = (id: string): boolean => {
    let p: string | null = id
    let guard = 0
    while (p !== null && guard++ < 64) {
      if (cutSet.has(p)) return true
      p = live.find((x) => x.id === p)?.parentId ?? null
    }
    return false
  }
  if (roots.length === 0 || inside(target.id)) return []
  const parentId = target.parentId ?? null
  const list = siblingsOf(live, parentId).map((b) => b.id)
  const ops: BlockOp[] = []
  let anchor = list.indexOf(target.id) + (place === 'after' ? 1 : 0)
  for (const root of roots) {
    const from = list.indexOf(root.id)
    if (from >= 0) {
      list.splice(from, 1)
      if (from < anchor) anchor -= 1
    }
    list.splice(anchor, 0, root.id)
    ops.push({ kind: 'move', id: root.id, parentId, index: anchor })
    anchor += 1
  }
  return ops
}

/** A paste with rows selected (no caret): the rows land after the last selected row, never over it. */
export function pasteAfter(input: {
  live: readonly Block[]
  after: Block
  read: ReadClipboard
  pageCount: number
  newId?: () => string
}): PasteResult {
  const plan = planClipboardPaste({
    drafts: input.read.drafts,
    targetKind: 'text',
    text: '',
    caret: 0,
    pageCount: input.pageCount,
  })
  if (plan.action === 'refuse')
    return { kind: 'refuse', wouldAdd: plan.wouldAdd, limit: plan.limit }
  const parentId = input.after.parentId ?? null
  const at = siblingsOf(input.live, parentId).findIndex((b) => b.id === input.after.id)
  const inserts = placeDrafts(
    input.read.drafts,
    { parentId, index: at + 1, depth: depthOf(input.live, input.after.id) },
    input.newId,
  )
  return { kind: 'ops', ops: insertOps(inserts), focus: inserts.at(-1)?.id ?? null }
}
