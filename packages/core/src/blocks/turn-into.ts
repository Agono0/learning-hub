/**
 * Turn-into rules (spec 02, BLK-040 to BLK-045 and the turn-into details). One list of targets, one
 * function that says which of them a given block may become, and one that says which props the
 * block keeps. The server's `convertBlock` is the last word; this keeps the menu from offering a
 * conversion it would refuse and keeps the user's small settings (a tick, a callout kind) alive.
 */
import type { BlockProps } from './registry'

export interface TurnIntoTarget {
  /** Stable id, also the suffix of the catalog key `editor.block.turn.<id>`. */
  id: string
  type: string
  props: BlockProps
}

export const TURN_INTO_TARGETS: readonly TurnIntoTarget[] = [
  { id: 'text', type: 'paragraph', props: {} },
  { id: 'h1', type: 'heading', props: { level: 1 } },
  { id: 'h2', type: 'heading', props: { level: 2 } },
  { id: 'h3', type: 'heading', props: { level: 3 } },
  { id: 'bullet', type: 'bulleted_list_item', props: {} },
  { id: 'numbered', type: 'numbered_list_item', props: {} },
  { id: 'todo', type: 'to_do', props: { checked: false } },
  { id: 'toggle', type: 'toggle', props: { open: false } },
  { id: 'quote', type: 'quote', props: {} },
  { id: 'callout', type: 'callout', props: { kind: 'note', icon: '', color: '' } },
  { id: 'code', type: 'code', props: { language: '', wrap: false } },
]

/** Types whose body is words. Only these can turn into each other; the rest keep their own editor. */
export const TEXT_BLOCK_TYPES: readonly string[] = [
  'paragraph',
  'heading',
  'bulleted_list_item',
  'numbered_list_item',
  'to_do',
  'toggle',
  'quote',
  'callout',
  'code',
]

/** Types that cannot hold child blocks, so a block with children cannot become one. */
const LEAF_TYPES = new Set(['heading', 'code'])

function sameTarget(target: TurnIntoTarget, type: string, props: BlockProps): boolean {
  if (target.type !== type) return false
  if (type === 'heading') return target.props.level === props.level
  return true
}

/**
 * The targets this block may turn into. The block's own kind is left out (a level 2 heading is not
 * offered "Heading 2"). A block with children cannot become a heading or code, and a block that is
 * not a text block turns into nothing.
 */
export function turnIntoOptions(
  block: { type: string; props: BlockProps },
  opts: { hasChildren?: boolean } = {},
): TurnIntoTarget[] {
  if (!TEXT_BLOCK_TYPES.includes(block.type)) return []
  return TURN_INTO_TARGETS.filter((t) => {
    if (sameTarget(t, block.type, block.props)) return false
    if (opts.hasChildren === true && LEAF_TYPES.has(t.type)) return false
    return true
  })
}

/**
 * The props a block carries into the target. A tick stays on a to-do that becomes a to-do again,
 * a callout keeps its kind, icon and color across a callout change, and a to-do turned into a
 * heading and back starts unticked (the tick is not stored on a heading).
 */
export function turnIntoProps(
  block: { type: string; props: BlockProps },
  target: TurnIntoTarget,
): BlockProps {
  if (target.type === block.type) {
    if (target.type === 'to_do') return { checked: block.props.checked === true }
    if (target.type === 'callout') return { ...target.props, ...block.props }
    if (target.type === 'toggle') return { open: block.props.open === true }
    if (target.type === 'code') return { ...target.props, ...block.props }
  }
  return { ...target.props }
}

/** Find the target for an id (`h2`, `todo`...), or undefined. */
export function turnIntoTarget(id: string): TurnIntoTarget | undefined {
  return TURN_INTO_TARGETS.find((t) => t.id === id)
}
