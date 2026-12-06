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
      /** Obsidian fold marker: '+' foldable and open, '-' foldable and closed. Absent: fixed. */
      fold: z.enum(['+', '-']).optional(),
    }),
    defaultProps: { kind: 'note', icon: '', color: '' },
    holdsText: true,
    allowsChildren: true,
    // A callout holds text, lists, images, code and quotes, but not layout containers (BLK-006).
    allowedChildren: TEXT_CHILDREN,
    markdown: { syntaxProps: ['kind', 'fold'] },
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
    propsSchema: z.object({
      day: z
        .string()
        .refine((day) => parseDay(day) !== null)
        .nullable(),
    }),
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
      steps: z.array(z.object({ text: z.string().max(500), done: z.boolean() })).max(200),
    }),
    defaultProps: { steps: [{ text: '', done: false }] },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) =>
      Array.isArray(b.props.steps)
        ? (b.props.steps as { text?: string }[])
            .map((step) => step.text ?? '')
            .join(' ')
            .trim()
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
    // BLK-060: 2 to 6 columns side by side. The list holds only `column` children.
    type: 'column_list',
    label: 'Columns',
    icon: 'columns-2',
    keywords: ['columns', 'column', 'side by side', 'layout', 'split'],
    propsSchema: z.object({}),
    defaultProps: {},
    holdsText: false,
    allowsChildren: true,
    allowedChildren: ['column'],
    markdown: { carrierOnly: true },
  },
  {
    // `ratio` is a fraction of the list width; the ratios of one list sum to 1 (columns.ts).
    type: 'column',
    label: 'Column',
    icon: 'columns-2',
    keywords: ['column'],
    propsSchema: z.object({ ratio: z.number().min(0.15).max(1) }),
    defaultProps: { ratio: 0.5 },
    holdsText: false,
    allowsChildren: true,
    markdown: { carrierOnly: true },
  },
  {
    // BLK-051: a link card. Only http and https addresses draw (bookmark.ts).
    type: 'bookmark',
    label: 'Bookmark',
    icon: 'bookmark',
    keywords: ['bookmark', 'link card', 'website', 'url', 'preview'],
    propsSchema: z.object({
      url: z.string().max(4096),
      title: z.string().max(300).optional(),
      description: z.string().max(300).optional(),
      fetchedAt: z.string().max(40).optional(),
    }),
    defaultProps: { url: '' },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) =>
      typeof b.props.title === 'string' ? b.props.title : String(b.props.url ?? ''),
  },
  {
    // BLK-052: playable video. `src` is a web address or a relative page asset (media.ts).
    type: 'video',
    label: 'Video',
    icon: 'video',
    keywords: ['video', 'movie', 'clip', 'mp4'],
    propsSchema: z.object({
      src: z.string().max(4096),
      caption: z.string().max(500).optional(),
      startAt: z.number().min(0).optional(),
    }),
    defaultProps: { src: '' },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => (typeof b.props.caption === 'string' ? b.props.caption : ''),
  },
  {
    type: 'audio',
    label: 'Audio',
    icon: 'audio-lines',
    keywords: ['audio', 'sound', 'recording', 'mp3', 'podcast'],
    propsSchema: z.object({ src: z.string().max(4096), caption: z.string().max(500).optional() }),
    defaultProps: { src: '' },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => (typeof b.props.caption === 'string' ? b.props.caption : ''),
  },
  {
    type: 'pdf',
    label: 'PDF',
    icon: 'file-text',
    keywords: ['pdf', 'document', 'paper'],
    propsSchema: z.object({
      src: z.string().max(4096),
      name: z.string().max(300).optional(),
      page: z.number().int().min(1).optional(),
      caption: z.string().max(500).optional(),
    }),
    defaultProps: { src: '' },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => (typeof b.props.name === 'string' ? b.props.name : ''),
  },
  {
    // BLK-054: a downloadable attachment with its name and size.
    type: 'file',
    label: 'File',
    icon: 'paperclip',
    keywords: ['file', 'attachment', 'download', 'upload'],
    propsSchema: z.object({
      src: z.string().max(4096),
      name: z.string().max(300).optional(),
      size: z.number().min(0).optional(),
    }),
    defaultProps: { src: '' },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => (typeof b.props.name === 'string' ? b.props.name : ''),
  },
  {
    // BLK-053: an allowlisted third-party embed. Other hosts become bookmarks (embeds.ts).
    type: 'embed',
    label: 'Embed',
    icon: 'frame',
    keywords: ['embed', 'youtube', 'vimeo', 'figma', 'spotify', 'drive', 'iframe'],
    propsSchema: z.object({
      url: z.string(),
      provider: z.string(),
      height: z.number().min(100).max(1600).optional(),
    }),
    defaultProps: { url: '', provider: '' },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
  },
  {
    // BLK-062: 2 to 8 `tab` children, each a labeled pane (tabs.ts).
    type: 'tabs',
    label: 'Tabs',
    icon: 'panel-top',
    keywords: ['tabs', 'tab', 'panes', 'sections', 'layout'],
    propsSchema: z.object({}),
    defaultProps: {},
    holdsText: false,
    allowsChildren: true,
    allowedChildren: ['tab'],
    markdown: { carrierOnly: true },
  },
  {
    type: 'tab',
    label: 'Tab',
    icon: 'panel-top',
    keywords: ['tab'],
    propsSchema: z.object({ label: z.string().max(60) }),
    defaultProps: { label: '' },
    holdsText: false,
    allowsChildren: true,
    markdown: { carrierOnly: true },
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
    type: 'card_embed',
    label: 'Card',
    icon: 'layers',
    keywords: ['card', 'reference', 'embed', 'flashcard'],
    /**
     * A reference to a deck card by its stable id (KNW-320). The id is stored as text because it is
     * an identity, not a number to count with: a card renamed, retyped or moved keeps the reference.
     * `displayText` is the author's own words when they set them; the card's front is shown otherwise.
     * An empty id is a block that has not picked a card yet, which is how a new one is inserted (the
     * picker shows); the link index skips it.
     * The block holds no card text of its own, so it can never drift from the card it points at.
     */
    propsSchema: z.object({
      cardId: z.string().max(32),
      displayText: z.string().max(500).optional(),
    }),
    defaultProps: { cardId: '' },
    holdsText: false,
    allowsChildren: false,
    markdown: { carrierOnly: true },
    toPlainText: (b) => {
      const props = b.props as { cardId?: unknown; displayText?: unknown }
      if (typeof props.displayText === 'string' && props.displayText.trim() !== '')
        return props.displayText.trim()
      // A card id is an identity, not a name. Printing it on paper hands the reader something like
      // `k7Xq2mP0` where a card belongs, which reads as a bug. A fixed word is used instead of a
      // translated one because this is a pure serializer with no locale, and threading a locale in
      // for a single word is a bigger change than the fix it serves.
      return 'Card'
    },
  },
]
