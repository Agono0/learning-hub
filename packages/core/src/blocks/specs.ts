/**
 * Built-in block types.
 *
 * Slice 1a registers the types whose behaviour is fully specified by the block model
 * and the Markdown mapping: text, headings, lists, task, toggle, quote, callout,
 * code, divider, equation and image. Tables, columns, embeds and the learning blocks
 * arrive with the editor slices and register through the same function.
 */
import { z } from 'zod'
import type { BlockSpec } from './registry'

export const CALLOUT_KINDS = [
  'note',
  'info',
  'tip',
  'warning',
  'danger',
  'question',
  'quote',
  'success',
] as const
export type CalloutKind = (typeof CALLOUT_KINDS)[number]

const TEXT_CHILDREN = [
  'paragraph',
  'bulleted_list_item',
  'numbered_list_item',
  'to_do',
  'toggle',
  'quote',
  'callout',
  'code',
  'divider',
  'equation',
  'image',
] as const

export const BUILTIN_SPECS: readonly BlockSpec[] = [
  {
    type: 'paragraph',
    label: 'Text',
    icon: 'type',
    keywords: ['text', 'paragraph', 'plain', 'p'],
    propsSchema: z.object({}),
    defaultProps: {},
    holdsText: true,
    allowsChildren: true,
    markdown: { syntaxProps: [] },
  },
  {
    type: 'heading',
    label: 'Heading',
    icon: 'heading',
    keywords: ['heading', 'title', 'h1', 'h2', 'h3', 'header'],
    // Headings never contain children; a toggle heading is its own type (BLK-040).
    propsSchema: z.object({ level: z.number().int().min(1).max(3) }),
    defaultProps: { level: 1 },
    holdsText: true,
    allowsChildren: false,
    markdownShortcut: '#',
    markdown: { syntaxProps: ['level'] },
  },
  {
    type: 'bulleted_list_item',
    label: 'Bulleted list',
    icon: 'list',
    keywords: ['bullet', 'list', 'ul', 'unordered'],
    propsSchema: z.object({}),
    defaultProps: {},
    holdsText: true,
    allowsChildren: true,
    markdownShortcut: '-',
    markdown: { syntaxProps: [] },
  },
  {
    type: 'numbered_list_item',
    label: 'Numbered list',
    icon: 'list-ordered',
    keywords: ['number', 'numbered', 'list', 'ol', 'ordered'],
    propsSchema: z.object({}),
    defaultProps: {},
    holdsText: true,
    allowsChildren: true,
    markdownShortcut: '1.',
    markdown: { syntaxProps: [] },
  },
  {
    type: 'to_do',
    label: 'To-do',
    icon: 'check-square',
    keywords: ['todo', 'task', 'checkbox', 'check'],
    propsSchema: z.object({ checked: z.boolean() }),
    defaultProps: { checked: false },
    holdsText: true,
    allowsChildren: true,
    markdownShortcut: '[]',
    markdown: { syntaxProps: ['checked'] },
  },
  {
    type: 'toggle',
    label: 'Toggle',
    icon: 'chevron-right',
    keywords: ['toggle', 'collapse', 'fold', 'details'],
    propsSchema: z.object({ open: z.boolean() }),
    defaultProps: { open: false },
    holdsText: true,
    allowsChildren: true,
    markdown: { carrierOnly: true },
  },
  {
    type: 'quote',
    label: 'Quote',
    icon: 'quote',
    keywords: ['quote', 'blockquote', 'cite'],
    propsSchema: z.object({}),
    defaultProps: {},
    holdsText: true,
    allowsChildren: true,
    allowedChildren: TEXT_CHILDREN,
    markdownShortcut: '>',
    markdown: { syntaxProps: [] },
  },
  {
    type: 'callout',
    label: 'Callout',
    icon: 'info',
    keywords: ['callout', 'note', 'info', 'warning', 'tip', 'admonition'],
    propsSchema: z.object({
      kind: z.enum(CALLOUT_KINDS),
      icon: z.string().max(32),
      color: z.string().max(32),
    }),
    defaultProps: { kind: 'note', icon: '', color: '' },
    holdsText: true,
    allowsChildren: true,
    // A callout holds text, lists, images, code and quotes, but not layout containers (BLK-006).
    allowedChildren: TEXT_CHILDREN,
    markdown: { syntaxProps: ['kind'] },
  },
  {
    type: 'code',
    label: 'Code',
    icon: 'code',
    keywords: ['code', 'snippet', 'pre', 'fence'],
    propsSchema: z.object({ language: z.string().max(40), wrap: z.boolean() }),
    defaultProps: { language: '', wrap: false },
    holdsText: true,
    allowsChildren: false,
    markdownShortcut: '```',
    markdown: { syntaxProps: ['language'] },
  },
  {
    type: 'divider',
    label: 'Divider',
    icon: 'minus',
    keywords: ['divider', 'line', 'hr', 'separator', 'rule'],
    propsSchema: z.object({}),
    defaultProps: {},
    holdsText: false,
    allowsChildren: false,
    markdownShortcut: '---',
    markdown: { syntaxProps: [] },
  },
  {
    type: 'equation',
    label: 'Equation',
    icon: 'sigma',
    keywords: ['equation', 'math', 'latex', 'katex', 'formula'],
    propsSchema: z.object({ tex: z.string().max(20000) }),
    defaultProps: { tex: '' },
    holdsText: false,
    allowsChildren: false,
    markdownShortcut: '$$',
    markdown: { syntaxProps: ['tex'] },
    toPlainText: (b) => (typeof b.props.tex === 'string' ? b.props.tex : ''),
  },
  {
    type: 'checklist',
    label: 'Checklist',
    icon: 'list-checks',
    keywords: ['checklist', 'items', 'boxes', 'tick', 'check'],
    // Items live as `to_do` children, so an item holds words and one tick and nothing else (DSG-9704).
    propsSchema: z.object({}),
    defaultProps: {},
    holdsText: false,
    allowsChildren: true,
    allowedChildren: ['to_do'],
    markdown: { carrierOnly: true },
  },
  {
    type: 'image',
    label: 'Image',
    icon: 'image',
    keywords: ['image', 'picture', 'photo', 'img'],
    propsSchema: z.object({
      src: z.string().max(4096),
      alt: z.string().max(1000),
      width: z.number().positive().nullable(),
    }),
    defaultProps: { src: '', alt: '', width: null },
    holdsText: true, // the caption
    allowsChildren: false,
    markdown: { syntaxProps: ['src', 'alt'] },
    toPlainText: (b) => (typeof b.props.alt === 'string' ? b.props.alt : ''),
  },
  {
    type: 'table',
    label: 'Table',
    icon: 'table',
    keywords: ['table', 'grid', 'rows', 'columns', 'cells'],
    // One block for selection, undo and sync: the cells live in the props, never as child blocks
    // (BLK-398). Limits are enforced by `table.ts`; the schema repeats them as a hard stop.
    propsSchema: z.object({
      headerRow: z.boolean(),
      headerCol: z.boolean(),
      cells: z
        .array(z.array(z.string().max(2000)).min(1).max(20))
        .min(1)
        .max(200),
    }),
    defaultProps: {
      headerRow: true,
      headerCol: false,
      cells: [
        ['', ''],
        ['', ''],
      ],
    },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => {
      const cells = (b.props as { cells?: unknown }).cells
      if (!Array.isArray(cells)) return ''
      return cells.map((row) => (Array.isArray(row) ? row.join('\t') : '')).join('\n')
    },
  },
  {
    type: 'flashcard',
    label: 'Flashcards',
    icon: 'layers',
    keywords: ['flashcard', 'flashcards', 'card', 'cards', 'deck', 'review', 'study'],
    // Cards are leaf content with stable ids so review history survives edits (BLK-246).
    propsSchema: z.object({
      cards: z
        .array(
          z.object({
            id: z.string().min(1).max(64),
            front: z.string().max(5000),
            back: z.string().max(5000),
            archived: z.boolean().optional(),
          }),
        )
        .max(500),
    }),
    defaultProps: { cards: [] },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => {
      const cards = (b.props as { cards?: unknown }).cards
      if (!Array.isArray(cards)) return ''
      return cards
        .map((c) =>
          c && typeof c === 'object' ? String((c as { front?: unknown }).front ?? '') : '',
        )
        .filter(Boolean)
        .join('\n')
    },
  },
]
