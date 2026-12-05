/**
 * The block kinds the row surface can add. A row is a textarea over the block's own words, so a kind
 * is offered only when it holds text: the counter, links, date and steps blocks keep their content in
 * props and would arrive as a row with nothing to type in, which is worse than not offering them.
 */
import { defaultRegistry } from '@learning-hub/core/blocks/index'
import type { DesignerKindChoice } from '../designer/BlockKindPicker'

export const ADDABLE_KIND_ORDER = [
  'paragraph',
  'heading',
  'bulleted_list_item',
  'numbered_list_item',
  'to_do',
  'quote',
  'callout',
  'code',
] as const

/** Every kind the registry knows that holds its own words, in the order a person expects to see. */
export function addableKinds(): DesignerKindChoice[] {
  const known = ADDABLE_KIND_ORDER.filter((type) => defaultRegistry.get(type)?.holdsText === true)
  return known.map((type) => {
    const spec = defaultRegistry.get(type)!
    return { type, label: spec.label, description: spec.keywords.join(', ') }
  })
}
