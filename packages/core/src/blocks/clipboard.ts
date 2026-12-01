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

function toMarkdown(block: ClipboardBlock): string {
  const text = block.text ?? ''
  switch (block.type) {
    case 'heading':
      return `# ${text}`
    case 'code':
      return `\`\`\`${block.language ?? ''}\n${text}\n\`\`\``
    case 'quote':
      return `> ${text}`
    case 'todo':
      return `- [ ] ${text}`
    case 'bullet':
      return `- ${text}`
    case 'number':
      return `1. ${text}`
    default:
      return text
  }
}

function toHtml(block: ClipboardBlock): string {
  const text = escapeHtml(block.text ?? '')
  switch (block.type) {
    case 'heading':
      return `<h2>${text}</h2>`
    case 'code':
      return `<pre><code data-language="${escapeHtml(block.language ?? '')}">${text}</code></pre>`
    case 'quote':
      return `<blockquote>${text}</blockquote>`
    default:
      return `<p>${text}</p>`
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
