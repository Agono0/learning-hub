/**
 * Built-in block types.
 *
 * Slice 1a registers the types whose behaviour is fully specified by the block model
 * and the Markdown mapping: text, headings, lists, task, toggle, quote, callout,
 * code, divider, equation and image. Tables, columns, embeds and the learning blocks
 * arrive with the editor slices and register through the same function.
 */
import type { BlockSpec } from './registry'
import { bool, list, num, oneOf, shape, str } from './props-coercers'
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
    coerce: {},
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
    coerce: { level: num({ int: true, min: 1, max: 3 }) },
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
    coerce: {},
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
    coerce: {},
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
    coerce: { checked: bool() },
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
    coerce: { open: bool() },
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
    coerce: {},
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
    coerce: {
      kind: oneOf(CALLOUT_KINDS),
      icon: str({ max: 32 }),
      color: str({ max: 32 }),
      fold: oneOf(['+', '-'], { optional: true }),
    },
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
    coerce: { language: str({ max: 40 }), wrap: bool() },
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
    coerce: {},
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
    coerce: { tex: str({ max: 20000 }) },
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
    coerce: {},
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
    coerce: {
      value: num({ int: true, min: COUNTER_MIN }),
      label: str({ max: 40 }),
      top: num({ int: true, min: COUNTER_MIN, nullable: true }),
    },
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
    coerce: {
      rows: list(
        shape({
          name: str({ max: 200 }),
          address: str({ max: 2048 }),
          touched: bool({ optional: true }),
        }),
        { max: 200 },
      ),
    },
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
    coerce: { day: str({ nullable: true, refine: (day: string) => parseDay(day) !== null }) },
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
    coerce: { steps: list(shape({ text: str({ max: 500 }), done: bool() }), { max: 200 }) },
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
    coerce: {
      src: str({ max: 4096 }),
      alt: str({ max: 1000 }),
      width: num({ positive: true, nullable: true }),
    },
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
    coerce: {},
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
    coerce: { ratio: num({ min: 0.15, max: 1 }) },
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
    coerce: {
      url: str({ max: 4096 }),
      title: str({ max: 300, optional: true }),
      description: str({ max: 300, optional: true }),
      fetchedAt: str({ max: 40, optional: true }),
    },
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
    coerce: {
      src: str({ max: 4096 }),
      caption: str({ max: 500, optional: true }),
      startAt: num({ min: 0, optional: true }),
    },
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
    coerce: { src: str({ max: 4096 }), caption: str({ max: 500, optional: true }) },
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
    coerce: {
      src: str({ max: 4096 }),
      name: str({ max: 300, optional: true }),
      page: num({ int: true, min: 1, optional: true }),
      caption: str({ max: 500, optional: true }),
    },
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
    coerce: {
      src: str({ max: 4096 }),
      name: str({ max: 300, optional: true }),
      size: num({ min: 0, optional: true }),
    },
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
    coerce: { url: str(), provider: str(), height: num({ min: 100, max: 1600, optional: true }) },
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
    coerce: {},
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
    coerce: { label: str({ max: 60 }) },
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
    coerce: {
      headerRow: bool(),
      headerCol: bool(),
      cells: list(list(str({ max: 2000 }), { min: 1, max: 20 }), { min: 1, max: 200 }),
    },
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
    coerce: {
      cards: list(
        shape({
          id: str({ min: 1, max: 64 }),
          front: str({ max: 5000 }),
          back: str({ max: 5000 }),
          archived: bool({ optional: true }),
        }),
        { max: 500 },
      ),
    },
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
    coerce: { cardId: str({ max: 32 }), displayText: str({ max: 500, optional: true }) },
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
