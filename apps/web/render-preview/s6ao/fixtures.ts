/** Fixture data for the S6-AO editor harness. Mixed English/Arabic on purpose: the mixed-direction
 * modules are what was never browser-rendered, so every surface here carries RTL runs, numerals in
 * both styles and long unbroken strings that only show a layout fault at 360. */
import { textToRuns, type Block } from '@learning-hub/core/blocks/index'

const at = Date.UTC(2026, 11, 1, 9, 0, 0)

function block(
  id: string,
  position: string,
  type: string,
  text: string,
  props: Record<string, unknown> = {},
  parentId: string | null = null,
  dir?: 'auto' | 'ltr' | 'rtl',
): Block {
  return {
    id,
    pageId: 'p1',
    parentId,
    type,
    props: props as Block['props'],
    text: textToRuns(text),
    position,
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
    ...(dir ? { dir } : {}),
  }
}

export const blocks: Block[] = [
  block('b1', 'a00', 'heading', 'Spaced repetition, in practice', { level: 1 }),
  block(
    'b2',
    'a01',
    'paragraph',
    'The forgetting curve is steepest in the first hour. A first review the same day costs ten minutes; the same review next week costs forty.',
  ),
  block('b3', 'a02', 'heading', 'المراجعة المتباعدة', { level: 2 }),
  block(
    'b4',
    'a03',
    'paragraph',
    'كلما زادت الفترة بين المراجعات، ثبتت المعلومة في الذاكرة طويلة المدى. ابدأ بيوم، ثم ثلاثة أيام، ثم سبعة.',
    {},
    null,
    'rtl',
  ),
  block('b5', 'a04', 'bulleted_list_item', 'One day after the first read'),
  block('b6', 'a05', 'bulleted_list_item', 'Three days after that'),
  block('b7', 'a06', 'bulleted_list_item', 'مراجعة رابعة بعد أسبوعين'),
  block('b8', 'a07', 'numbered_list_item', 'Write the question, not the answer'),
  block('b9', 'a08', 'numbered_list_item', 'Answer it out loud before you check'),
  block('b10', 'a09', 'to_do', 'Book the Tuesday review slot', { checked: true }),
  block('b11', 'a10', 'to_do', 'Export the deck for the tablet', { checked: false }),
  block(
    'b12',
    'a11',
    'quote',
    '“The mind is not a vessel to be filled but a fire to be kindled.” — Plutarch',
  ),
  block(
    'b13',
    'a12',
    'callout',
    'Two short sessions beat one long one, and the second session should start with what you got wrong.',
    { kind: 'note', icon: '', color: '' },
  ),
  block(
    'b14',
    'a13',
    'code',
    'const schedule = [1, 3, 7, 14, 30].map((days) => addDays(firstRead, days))\nconst next = schedule.find((d) => d > today) ?? schedule[schedule.length - 1]',
    { language: 'ts', wrap: false },
  ),
  block('b15', 'a14', 'divider', ''),
  block(
    'b16',
    'a15',
    'paragraph',
    'Mixed line: review after 1 day, 3 days, then 7 — راجع بعد يوم وثلاثة أيام ثم سبعة — and keep the Arabic numerals ١٢٣٤٥ beside the Latin 12345.',
  ),
  block(
    'b17',
    'a16',
    'paragraph',
    'A long unbroken token to test wrapping at 360: https://learning-hub.example/curriculum/biology/cell-structure/mitochondria-and-cellular-respiration?week=12&lang=ar',
  ),
  block('b18', 'a17', 'paragraph', 'The row the caret sits in shows raw Markdown.'),
]

export const liveDoc = [
  '# Live preview notes',
  '',
  'Markdown is the source of truth. The block with the caret shows raw text; every other block is drawn.',
  '',
  '## المراجعة المتباعدة',
  '',
  'كلما زادت الفترة بين المراجعات، ثبتت المعلومة في الذاكرة طويلة المدى. راجع بعد يوم، ثم ثلاثة أيام، ثم سبعة.',
  '',
  '- One day after the first read',
  '- Three days after that',
  '- مراجعة رابعة بعد أسبوعين',
  '',
  '1. Write the question, not the answer',
  '2. Answer it out loud before you check',
  '',
  '- [x] Book the Tuesday review slot',
  '- [ ] Export the deck for the tablet',
  '',
  '> [!note] Two short sessions beat one long one.',
  '> The second session should start with what you got wrong.',
  '',
  'A footnote lives here[^1] and a wikilink points at [[Cell structure]].',
  '',
  '$$ E = mc^2 $$',
  '',
  '```mermaid',
  'graph TD',
  '  A[Read] --> B[Recall]',
  '  B --> C[Review]',
  '```',
  '',
  '| Interval | Cost |',
  '| --- | --- |',
  '| 1 day | 10 min |',
  '| 7 days | 40 min |',
  '',
  'A long unbroken token to test wrapping at 360: https://learning-hub.example/curriculum/biology/cell-structure/mitochondria-and-cellular-respiration?week=12&lang=ar',
  '',
  '[^1]: Ebbinghaus, 1885.',
].join('\n')

export const threads = [
  {
    id: 't1',
    pageId: 'p1',
    blockId: 'b2',
    startOffset: 0,
    endOffset: 26,
    quote: 'The forgetting curve is steepest in the first hour.',
    resolvedAt: null,
    createdBy: 'u1',
    comments: [
      {
        id: 'c1',
        authorName: 'Mariam Hassan',
        authorId: 'u2',
        body: 'Is the ten minutes measured with or without the card flip?',
        createdAt: at,
      },
      {
        id: 'c2',
        authorName: 'Youssef Nabil',
        authorId: 'u3',
        body: 'قياس بدون قلب البطاقة، والفرق يظهر في الأسبوع الثاني.',
        createdAt: at + 60_000,
      },
    ],
  },
  {
    id: 't2',
    pageId: 'p1',
    blockId: 'b4',
    startOffset: 0,
    endOffset: 18,
    quote: 'كلما زادت الفترة بين المراجعات',
    resolvedAt: null,
    createdBy: 'u2',
    comments: [
      {
        id: 'c3',
        authorName: 'Mariam Hassan',
        authorId: 'u2',
        body: '@ag lok this is the sentence we should quote in the intro.',
        createdAt: at + 120_000,
      },
    ],
  },
  {
    id: 't3',
    pageId: 'p1',
    blockId: 'b9',
    startOffset: 0,
    endOffset: 22,
    quote: 'Answer it out loud before you check',
    resolvedAt: at + 300_000,
    createdBy: 'u3',
    comments: [
      {
        id: 'c4',
        authorName: 'Youssef Nabil',
        authorId: 'u3',
        body: 'Done, reworded in the deck.',
        createdAt: at + 240_000,
      },
    ],
  },
]

export const regions = [
  {
    id: 'r1',
    page: 1,
    label: 'Cell diagram',
    kind: 'figure',
    rect: { x: 0.1, y: 0.2, w: 0.4, h: 0.3 },
    text: 'mitochondria',
    noteIds: ['12'],
  },
  {
    id: 'r2',
    page: 2,
    label: 'خريطة الميتوكوندريا والتنفس الخلوي',
    kind: 'figure',
    rect: { x: 0.2, y: 0.4, w: 0.5, h: 0.2 },
    text: 'التنفس الخلوي',
    noteIds: ['12'],
  },
  {
    id: 'r3',
    page: 7,
    label: 'Marginal note on ATP yield',
    kind: 'note',
    rect: { x: 0.55, y: 0.1, w: 0.3, h: 0.15 },
    text: 'ATP',
    noteIds: ['12'],
  },
]

export const cursors = [
  { userId: 'mariam', blockId: 'b2', anchor: 4, head: 26, color: '#e11d48', movedAtMs: Date.now(), state: 'typing' },
  { userId: 'youssef', blockId: 'b2', anchor: 30, head: 30, color: '#0d9488', movedAtMs: Date.now(), state: 'idle' },
]
