/**
 * The block menu of the page editor (slash menu, spec 02 BLK-070 to BLK-079). Each item names what
 * it creates as a block type plus props, so the surface never writes Markdown to make a block.
 * The `/` trigger works on the block's own text: it opens when the block text is `/` or `/query`
 * with the caret at the end of it, and closes the moment it stops matching.
 */
import type { BlockProps } from './registry'

export interface BlockMenuItem {
  /** Stable id, also the suffix of the catalog key `editor.block.menu.<id>`. */
  id: string
  type: string
  props: BlockProps
  /** English label and match words. A translated label is matched too. */
  label: string
  keywords: readonly string[]
  group: 'basic' | 'list' | 'rich' | 'media' | 'learning'
}

export const BLOCK_MENU_ITEMS: readonly BlockMenuItem[] = [
  {
    id: 'text',
    type: 'paragraph',
    props: {},
    label: 'Text',
    keywords: ['text', 'paragraph', 'plain'],
    group: 'basic',
  },
  {
    id: 'h1',
    type: 'heading',
    props: { level: 1 },
    label: 'Heading 1',
    keywords: ['heading', 'title', 'h1'],
    group: 'basic',
  },
  {
    id: 'h2',
    type: 'heading',
    props: { level: 2 },
    label: 'Heading 2',
    keywords: ['heading', 'h2'],
    group: 'basic',
  },
  {
    id: 'h3',
    type: 'heading',
    props: { level: 3 },
    label: 'Heading 3',
    keywords: ['heading', 'h3'],
    group: 'basic',
  },
  {
    id: 'bullet',
    type: 'bulleted_list_item',
    props: {},
    label: 'Bulleted list',
    keywords: ['bullet', 'list', 'ul'],
    group: 'list',
  },
  {
    id: 'numbered',
    type: 'numbered_list_item',
    props: {},
    label: 'Numbered list',
    keywords: ['number', 'list', 'ol'],
    group: 'list',
  },
  {
    id: 'todo',
    type: 'to_do',
    props: { checked: false },
    label: 'To-do',
    keywords: ['todo', 'task', 'checkbox'],
    group: 'list',
  },
  {
    id: 'toggle',
    type: 'toggle',
    props: { open: true },
    label: 'Toggle',
    keywords: ['toggle', 'collapse', 'fold'],
    group: 'list',
  },
  {
    id: 'quote',
    type: 'quote',
    props: {},
    label: 'Quote',
    keywords: ['quote', 'blockquote'],
    group: 'rich',
  },
  {
    id: 'callout',
    type: 'callout',
    props: { kind: 'note', icon: '', color: '' },
    label: 'Callout',
    keywords: ['callout', 'note', 'info', 'admonition'],
    group: 'rich',
  },
  {
    id: 'code',
    type: 'code',
    props: { language: '', wrap: false },
    label: 'Code',
    keywords: ['code', 'snippet', 'fence'],
    group: 'rich',
  },
  {
    id: 'divider',
    type: 'divider',
    props: {},
    label: 'Divider',
    keywords: ['divider', 'line', 'rule', 'hr'],
    group: 'rich',
  },
  {
    id: 'equation',
    type: 'equation',
    props: { tex: '' },
    label: 'Equation',
    keywords: ['equation', 'math', 'latex'],
    group: 'rich',
  },
  {
    id: 'table',
    type: 'table',
    props: {
      headerRow: true,
      headerCol: false,
      cells: [
        ['', ''],
        ['', ''],
      ],
    },
    label: 'Table',
    keywords: ['table', 'grid', 'rows'],
    group: 'rich',
  },
  {
    id: 'image',
    type: 'image',
    props: { src: '', alt: '', width: null },
    label: 'Image',
    keywords: ['image', 'picture', 'photo'],
    group: 'media',
  },
  {
    id: 'flashcards',
    type: 'flashcard',
    props: { cards: [] },
    label: 'Flashcards',
    keywords: ['flashcard', 'card', 'deck', 'study'],
    group: 'learning',
  },
  {
    id: 'card-embed',
    type: 'card_embed',
    props: { cardId: '' },
    label: 'Reference a card',
    keywords: ['reference', 'embed', 'link'],
    group: 'learning',
  },
]

export interface BlockMenuTrigger {
  query: string
}

/** The open menu's query, or null when the text is not a slash command with the caret at its end. */
export function detectBlockMenu(text: string, caret: number): BlockMenuTrigger | null {
  if (caret !== text.length) return null
  const m = text.match(/^\/([^\s/]{0,24})$/)
  return m ? { query: m[1]! } : null
}

function fold(value: string): string {
  return value.toLocaleLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
}

/**
 * Items for a query, best first: label starts with it, then a keyword starts with it, then any
 * match inside the label or a keyword. An empty query keeps the menu order. `labelOf` gives the
 * translated label so an Arabic query matches the Arabic name.
 */
export function filterBlockMenu(
  query: string,
  items: readonly BlockMenuItem[] = BLOCK_MENU_ITEMS,
  labelOf: (item: BlockMenuItem) => string = (i) => i.label,
): BlockMenuItem[] {
  const q = fold(query.trim())
  if (q === '') return items.slice()
  const scored: { item: BlockMenuItem; score: number; order: number }[] = []
  items.forEach((item, order) => {
    const labels = [fold(labelOf(item)), fold(item.label)]
    const words = item.keywords.map(fold)
    let score = 0
    if (labels.some((l) => l.startsWith(q))) score = 3
    else if (words.some((w) => w.startsWith(q))) score = 2
    else if (labels.some((l) => l.includes(q)) || words.some((w) => w.includes(q))) score = 1
    if (score > 0) scored.push({ item, score, order })
  })
  return scored.sort((a, b) => b.score - a.score || a.order - b.order).map((s) => s.item)
}
