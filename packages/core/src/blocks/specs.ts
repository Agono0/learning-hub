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
import { COUNTER_MIN } from './counter'
import { parseDay } from './date'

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
  'counter',
  'links',
  'date',
  'steps',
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
    // DSG-13900: one number the person steps up and down, kept with the block.
    type: 'counter',
    label: 'Counter',
    icon: 'hash',
    keywords: ['counter', 'count', 'tally', 'number'],
    propsSchema: z.object({
      value: z.number().int().min(COUNTER_MIN),
      label: z.string().max(40),
      top: z.number().int().min(COUNTER_MIN).nullable(),
    }),
    defaultProps: { value: COUNTER_MIN, label: '', top: null },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) =>
      [String(b.props.value ?? COUNTER_MIN), String(b.props.label ?? '')].join(' ').trim(),
  },
  {
    // DSG-14000: a short list of addresses, each with the name the person typed.
    type: 'links',
    label: 'Link list',
    icon: 'link',
    keywords: ['links', 'link list', 'addresses', 'bookmarks', 'urls'],
    propsSchema: z.object({
      rows: z
        .array(
          z.object({
            name: z.string().max(200),
            address: z.string().max(2048),
            touched: z.boolean().optional(),
          }),
        )
        .max(200),
    }),
    defaultProps: { rows: [{ name: '', address: '' }] },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) =>
      Array.isArray(b.props.rows)
        ? (b.props.rows as { name?: string; address?: string }[])
            .map((row) => row.name || row.address || '')
            .join(' ')
            .trim()
        : '',
  },
  {
    // DSG-14300: one day, stored as text, with no time of day.
    type: 'date',
    label: 'Date',
    icon: 'calendar',
    keywords: ['date', 'day', 'calendar', 'when'],
    // A stored day has to be a day this app can draw: the module that draws it decides.
    propsSchema: z.object({ day: z.string().refine((day) => parseDay(day) !== null).nullable() }),
    defaultProps: { day: null },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => (typeof b.props.day === 'string' ? b.props.day : ''),
  },
  {
    // DSG-15100: an ordered list whose numbers come from the order, never from the person.
    type: 'steps',
    label: 'Steps',
    icon: 'list-ordered',
    keywords: ['steps', 'how to', 'instructions', 'numbered', 'procedure'],
    propsSchema: z.object({
      steps: z
        .array(z.object({ text: z.string().max(500), done: z.boolean() }))
        .max(200),
    }),
    defaultProps: { steps: [{ text: '', done: false }] },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) =>
      Array.isArray(b.props.steps)
        ? (b.props.steps as { text?: string }[]).map((step) => step.text ?? '').join(' ').trim()
        : '',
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
  {
    type: 'counter',
    label: 'Counter',
    icon: 'plus-minus',
    keywords: ['counter', 'count', 'tally', 'number', 'steps up'],
    // One number the person steps themselves (DSG-13900..13904): it starts at zero, never counts
    // anything on its own, and stops at its own top or at zero.
    propsSchema: z.object({
      value: z.number().int().min(0).optional(),
      label: z.string().max(120).optional(),
      top: z.number().int().min(0).nullable().optional(),
    }),
    defaultProps: { value: 0, label: '', top: null },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => {
      const label = (b.props as { label?: unknown }).label
      return typeof label === 'string' ? label : ''
    },
  },
  {
    type: 'steps',
    label: 'Steps',
    icon: 'list-ordered',
    keywords: ['steps', 'procedure', 'recipe', 'how to', 'sequence'],
    // Numbered by place, never by a number the person typed (DSG-15100..15104).
    propsSchema: z.object({
      steps: z
        .array(z.object({ text: z.string().max(2000), done: z.boolean() }))
        .max(200)
        .optional(),
    }),
    defaultProps: { steps: [{ text: '', done: false }] },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => {
      const steps = (b.props as { steps?: unknown }).steps
      if (!Array.isArray(steps)) return ''
      return steps
        .map((step) =>
          step && typeof step === 'object' ? String((step as { text?: unknown }).text ?? '') : '',
        )
        .join('\n')
    },
  },
  {
    type: 'link_list',
    label: 'Link list',
    icon: 'link',
    keywords: ['links', 'bookmarks', 'addresses', 'references'],
    // A name the person typed and an address they typed, kept as typed (DSG-14000..14002).
    propsSchema: z.object({
      rows: z
        .array(
          z.object({
            name: z.string().max(300),
            address: z.string().max(2000),
            touched: z.boolean().optional(),
          }),
        )
        .max(100)
        .optional(),
    }),
    defaultProps: { rows: [{ name: '', address: '' }] },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => {
      const rows = (b.props as { rows?: unknown }).rows
      if (!Array.isArray(rows)) return ''
      return rows
        .map((row) => {
          if (!row || typeof row !== 'object') return ''
          const record = row as { name?: unknown; address?: unknown }
          const name = typeof record.name === 'string' ? record.name : ''
          const address = typeof record.address === 'string' ? record.address : ''
          return name && address ? `${name} ${address}` : name || address
        })
        .filter(Boolean)
        .join('\n')
    },
  },
]
