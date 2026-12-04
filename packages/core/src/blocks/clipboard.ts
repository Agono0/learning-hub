/**
 * Copy and cut serialization (spec 02.05 BLK-101).
 *
 * Copying writes four formats at once from the same selection: the internal
 * block payload, text/html, text/markdown and text/plain, so one copy pastes
 * into the app, into another editor and into a terminal. Cutting marks the
 * blocks for move; the first paste moves them and clears the marks. A partial
 * text selection writes text formats only, never a block payload. Copying a
 * synced block copies a reference, and pasting it in another page creates a
 * new instance unless the person asks for a detached copy. Hidden blocks
 * inside a collapsed toggle come along when their parent is selected. A code
 * block carries its language tag so a paste back restores it.
 *
 * Pure: the caller supplies the serialized blocks.
 */

export interface ClipboardBlock {
  id: string
  type: string
  text?: string
  language?: string
  /** Heading level 1 to 3. */
  level?: number
  /** To-do state. */
  checked?: boolean
  /** An explicit direction override; absent reads as auto. */
  dir?: 'auto' | 'ltr' | 'rtl'
  /** The block's typed props, so a paste back into the app restores them. */
  props?: Record<string, unknown>
  hidden?: boolean
  synced?: { instanceOf: string }
  children?: ClipboardBlock[]
}

export interface ClipboardWrite {
  internal?: string
  html: string
  markdown: string
  plain: string
}

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Hidden children of a selected parent are included; a selected hidden block on its own is not. */
export function expandSelection(blocks: readonly ClipboardBlock[]): ClipboardBlock[] {
  const out: ClipboardBlock[] = []
  const walk = (list: readonly ClipboardBlock[], force: boolean) => {
    for (const b of list) {
      if (b.hidden === true && !force) continue
      out.push(b)
      if (b.children) walk(b.children, true)
    }
  }
  walk(blocks, false)
  return out
}

const HEADING_TYPES = new Set(['heading'])
const BULLET_TYPES = new Set(['bullet', 'bulleted_list_item'])
const NUMBER_TYPES = new Set(['number', 'numbered_list_item'])
const TODO_TYPES = new Set(['todo', 'to_do'])

const headingLevel = (block: ClipboardBlock): number => Math.min(6, Math.max(1, block.level ?? 1))

function toMarkdown(block: ClipboardBlock): string {
  const text = block.text ?? ''
  if (HEADING_TYPES.has(block.type)) return `${'#'.repeat(headingLevel(block))} ${text}`
  if (BULLET_TYPES.has(block.type)) return `- ${text}`
  if (NUMBER_TYPES.has(block.type)) return `1. ${text}`
  if (TODO_TYPES.has(block.type)) return `- [${block.checked === true ? 'x' : ' '}] ${text}`
  switch (block.type) {
    case 'code':
      return `\`\`\`${block.language ?? ''}\n${text}\n\`\`\``
    case 'quote':
      return `> ${text}`
    default:
      return text
  }
}

const dirAttr = (block: ClipboardBlock): string =>
  block.dir === 'ltr' || block.dir === 'rtl' ? ` dir="${block.dir}"` : ''

function toHtml(block: ClipboardBlock): string {
  const text = escapeHtml(block.text ?? '')
  const dir = dirAttr(block)
  if (HEADING_TYPES.has(block.type)) {
    const level = headingLevel(block)
    return `<h${level}${dir}>${text}</h${level}>`
  }
  if (BULLET_TYPES.has(block.type)) return `<ul><li${dir}>${text}</li></ul>`
  if (NUMBER_TYPES.has(block.type)) return `<ol><li${dir}>${text}</li></ol>`
  if (TODO_TYPES.has(block.type))
    return `<ul><li${dir}>${block.checked === true ? '[x]' : '[ ]'} ${text}</li></ul>`
  switch (block.type) {
    case 'code':
      return `<pre><code data-language="${escapeHtml(block.language ?? '')}">${text}</code></pre>`
    case 'quote':
      return `<blockquote${dir}>${text}</blockquote>`
    default:
      return `<p${dir}>${text}</p>`
  }
}

/**
 * Builds the clipboard for a block selection. A partial text selection writes
 * text formats only. `detachSynced` asks for a detached copy instead of a
 * reference.
 */
export function copyBlocks(input: {
  blocks: readonly ClipboardBlock[]
  partialText?: string
  detachSynced?: boolean
}): ClipboardWrite {
  if (input.partialText !== undefined) {
    return {
      html: escapeHtml(input.partialText),
      markdown: input.partialText,
      plain: input.partialText,
    }
  }
  const blocks = expandSelection(input.blocks).map((b) =>
    b.synced && input.detachSynced ? { ...b, synced: undefined } : b,
  )
  const internal = JSON.stringify({ app: 'learning-hub', version: 1, blocks })
  return {
    internal,
    html: blocks.map(toHtml).join(''),
    markdown: blocks.map(toMarkdown).join('\n\n'),
    plain: blocks.map((b) => b.text ?? '').join('\n'),
  }
}

export interface CutMarks {
  cut: string[]
  /** The first paste moves the blocks and clears the marks. */
  cleared: boolean
}

export function cutBlocks(ids: readonly string[]): CutMarks {
  return { cut: [...ids], cleared: false }
}

export function consumeCut(marks: CutMarks): CutMarks {
  return { cut: [], cleared: true }
}
