/**
 * Rendering a lesson body as text (spec 20.11 LMS-120, LMS-121).
 *
 * The renderer produces the lesson's words with the small set of marks it
 * supports, and escapes every other character, so no markup from an author
 * reaches the page as markup. With styles off the text is still readable, which
 * is the point of storing blocks instead of HTML. List numbering is generated
 * here rather than stored. A block with no renderer is a programming error, and
 * a missing asset still leaves the block's words in place.
 *
 * Pure: no DOM.
 */

import { BLOCK_RENDERERS, type Block, type Direction } from './blocks'
import { listMarker } from './text-blocks'

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export interface RenderOptions {
  /** False drops the marks and keeps the words, for a plain reading. */
  styles?: boolean
  lessonDirection?: Direction
}

/** One line of output per block, with the block id kept so a note can point at it. */
export interface RenderedBlock {
  id: string
  direction: Direction
  text: string
}

export function renderBlock(block: Block, options: RenderOptions = {}): RenderedBlock {
  const styles = options.styles ?? true
  const direction = block.direction ?? options.lessonDirection ?? 'ltr'
  const renderer = BLOCK_RENDERERS[block.type]
  if (!renderer) throw new Error(`no renderer for block type ${block.type}`)
  let text: string
  switch (block.type) {
    case 'heading':
      text = styles
        ? `${'#'.repeat(block.level ?? 1)} ${escape(block.text ?? '')}`
        : escape(block.text ?? '')
      break
    case 'list':
      text = (block.items ?? [])
        .map(
          (item, index) =>
            `${styles ? `${listMarker(Boolean(block.ordered), index)} ` : ''}${escape(item)}`,
        )
        .join('\n')
      break
    case 'code':
      text = styles ? `\`\`\`\n${escape(block.text ?? '')}\n\`\`\`` : escape(block.text ?? '')
      break
    case 'image':
      text = block.text ? escape(block.text) : block.assetId ? '' : ''
      break
    case 'question-reference':
      text = styles ? `[question ${escape(block.questionId ?? '')}]` : escape(block.text ?? '')
      break
    default:
      text = escape(block.text ?? '')
  }
  return { id: block.id, direction, text }
}

export function renderBody(blocks: readonly Block[], options: RenderOptions = {}): RenderedBlock[] {
  return blocks.map((block) => renderBlock(block, options))
}

/** With styles off nothing is lost but the marks: the words are still there. */
export function wordsOnly(blocks: readonly Block[]): string {
  return renderBody(blocks, { styles: false })
    .map((b) => b.text)
    .filter((t) => t !== '')
    .join('\n')
}
