/**
 * The block kinds, as names only.
 *
 * `specs.ts` carries each kind's props schema, and that schema is zod. A screen that only needs the
 * list of kinds - the canvas's insert menu, which renders one option per kind - should not carry a
 * validator for props it never validates. The insert menu now maps this list, so no props schema
 * enters its graph. That edge alone did not move /pages/canvas: zod stays reachable from other
 * modules in the same graph, and the route total came down when `settings-store.ts` stopped
 * importing the core barrel. The list is kept for the edge it removes, and the test keeps it honest.
 *
 * This list is the names and nothing else. `block-kinds.test.ts` fails if it drifts from
 * `BUILTIN_SPECS`, so a new kind cannot be registered without appearing here.
 */
export const BLOCK_KIND_TYPES = [
  'paragraph',
  'heading',
  'bulleted_list_item',
  'numbered_list_item',
  'to_do',
  'toggle',
  'quote',
  'callout',
  'code',
  'divider',
  'equation',
  'checklist',
  'counter',
  'links',
  'date',
  'steps',
  'image',
  'table',
  'flashcard',
  'card_embed',
] as const

export type BlockKindType = (typeof BLOCK_KIND_TYPES)[number]
