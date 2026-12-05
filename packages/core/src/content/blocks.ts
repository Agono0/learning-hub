/**
 * The block types a lesson may contain (spec 20.11 LMS-120).
 *
 * A lesson body is an ordered array of blocks of a small, stated set of types,
 * never free HTML, so a lesson is portable and no markup can be injected. Every
 * block has an id that is stable within the lesson, so a question or a note can
 * point at it, and every block carries a direction that defaults to the
 * lesson's. A type outside the list is refused at save with the type named. A
 * lesson with no blocks cannot be published, and the checklist says which item
 * failed. Each type has one renderer, and a test holds the two lists together.
 *
 * Pure: the caller stores the body.
 */

export const BLOCK_TYPES = [
  'paragraph',
  'heading',
  'list',
  'image',
  'audio',
  'callout',
  'code',
  'question-reference',
] as const
export type BlockType = (typeof BLOCK_TYPES)[number]

/** One renderer per type, named here so a missing one is a failing test. */
export const BLOCK_RENDERERS: Record<BlockType, string> = {
  paragraph: 'ParagraphBlock',
  heading: 'HeadingBlock',
  list: 'ListBlock',
  image: 'ImageBlock',
  audio: 'AudioBlock',
  callout: 'CalloutBlock',
  code: 'CodeBlock',
  'question-reference': 'QuestionReferenceBlock',
}

export type Direction = 'ltr' | 'rtl'

export interface Block {
  id: string
  type: BlockType
  /** Falls back to the lesson direction when unset. */
  direction?: Direction
  text?: string
  /** 1 to 3 for a heading. */
  level?: 1 | 2 | 3
  ordered?: boolean
  items?: string[]
  /** An asset id for an image or an audio block. */
  assetId?: string
  questionId?: string
}

export type BodyRefusal =
  | { kind: 'unknown-type'; type: string }
  | { kind: 'duplicate-id'; id: string }
  | { kind: 'empty-lesson' }
  | { kind: 'empty-block'; id: string }

/** A body is blocks, never markup: anything that is not a block is refused. */
export function checkBody(blocks: readonly Block[]): BodyRefusal | null {
  if (blocks.length === 0) return { kind: 'empty-lesson' }
  const seen = new Set<string>()
  for (const block of blocks) {
    if (!(BLOCK_TYPES as readonly string[]).includes(block.type)) {
      return { kind: 'unknown-type', type: block.type }
    }
    if (seen.has(block.id)) return { kind: 'duplicate-id', id: block.id }
    seen.add(block.id)
    if (block.type === 'list' ? (block.items ?? []).length === 0 : !hasContent(block)) {
      return { kind: 'empty-block', id: block.id }
    }
  }
  return null
}

function hasContent(block: Block): boolean {
  switch (block.type) {
    case 'image':
    case 'audio':
      return Boolean(block.assetId)
    case 'question-reference':
      return Boolean(block.questionId)
    default:
      return Boolean(block.text && block.text.trim() !== '')
  }
}

/** A block keeps its own direction, and inherits the lesson's when it has none. */
export function directionOf(block: Block, lessonDirection: Direction): Direction {
  return block.direction ?? lessonDirection
}

/** A lesson with no blocks cannot be published, and the checklist names the item. */
export function publishCheck(
  blocks: readonly Block[],
): { ok: true } | { ok: false; item: 'lesson-body'; reason: BodyRefusal } {
  const refusal = checkBody(blocks)
  return refusal ? { ok: false, item: 'lesson-body', reason: refusal } : { ok: true }
}
