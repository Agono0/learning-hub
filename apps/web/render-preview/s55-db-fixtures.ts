/**
 * S4-S55 fixtures: one reading-list collection, in the shapes `@learning-hub/core/databases` reads.
 *
 * The layouts (calendar, gallery, feed, form, timeline, chart) were never photographed, so every
 * payload here is invented but shaped by the component's own types: a `DatabaseState` with the six
 * views, a `QueryResult` for the row-based layouts, and the three server answers the date layouts
 * and the chart read from their own routes. Dates are generated from today, so a shot always lands
 * inside the month the calendar draws.
 */
import type {
  CellValue,
  DatabaseProperty,
  DatabaseRow,
  DatabaseState,
  DatabaseView,
  QueryResult,
  ViewConfig,
} from '@learning-hub/core/databases/index'
import type {
  CalendarEvent,
  CalendarResult,
} from '@learning-hub/core/databases/calendar'
import type {
  TimelineEvent,
  TimelineResult,
} from '@learning-hub/core/databases/timeline'
import type { ChartGroup, ChartResult } from '@learning-hub/core/databases/chart'

export const WORKSPACE = 'ws-s55'
export const DATABASE_ID = 'db-s55-reading'
export const PAGE_ID = 'pg-s55-reading'

const DAY = 86_400_000

/** Today at UTC midnight, as a `YYYY-MM-DD` day. */
export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

/** A day `offset` days from today, as `YYYY-MM-DD`. */
export function day(offset: number): string {
  return new Date(Date.now() + offset * DAY).toISOString().slice(0, 10)
}

const property = (
  id: string,
  name: string,
  type: DatabaseProperty['type'],
  position: string,
  config: DatabaseProperty['config'] = {},
): DatabaseProperty => ({ id, name, type, position, config, deletedAt: null })

export const PROPERTIES: DatabaseProperty[] = [
  property('p-title', 'Title', 'title', 'a'),
  property('p-author', 'Author', 'text', 'b'),
  property('p-status', 'Status', 'select', 'c', {
    options: [
      { id: 'o-todo', label: 'To read', color: 'gray' },
      { id: 'o-reading', label: 'Reading', color: 'blue' },
      { id: 'o-done', label: 'Done', color: 'green' },
      { id: 'o-paused', label: 'Paused', color: 'amber' },
    ],
  }),
  property('p-tags', 'Tags', 'multi_select', 'd', {
    options: [
      { id: 't-bio', label: 'biology', color: 'emerald' },
      { id: 't-hist', label: 'history', color: 'violet' },
      { id: 't-cs', label: 'computer science', color: 'cyan' },
    ],
  }),
  property('p-due', 'Due', 'date', 'e'),
  property('p-pages', 'Pages', 'number', 'f', { decimals: 0 }),
  property('p-rating', 'Rating', 'number', 'g', { decimals: 0 }),
  property('p-notes', 'Notes', 'text', 'h'),
  property('p-link', 'Link', 'url', 'i'),
]

interface Seed {
  title: string
  author: string
  status: string
  tags: string[]
  due: number | null
  pages: number | null
  rating: number | null
  notes: string
  link: string | null
}

/**
 * Fourteen rows. The titles mix Latin and Arabic on purpose: bidi in a title cell, a long title that
 * has to truncate at 360, and an Arabic title with Latin punctuation are the cases the layouts have
 * to survive. `due` is a day offset from today, so the calendar and timeline are never empty.
 */
const SEEDS: Seed[] = [
  {
    title: 'The mitochondrion: a very short introduction',
    author: 'N. Lane',
    status: 'o-reading',
    tags: ['t-bio'],
    due: -1,
    pages: 224,
    rating: 4,
    notes: 'Chapter 3 on proton gradients is the one to re-read.',
    link: 'https://example.org/mitochondrion',
  },
  {
    title: 'كيف تعمل الذاكرة؟ (How memory works)',
    author: 'H. Abdelrahman',
    status: 'o-done',
    tags: ['t-bio', 't-hist'],
    due: -3,
    pages: 312,
    rating: 5,
    notes: 'Encoding, consolidation, retrieval — the three stages the app models.',
    link: null,
  },
  {
    title: 'Structure and Interpretation of Computer Programs',
    author: 'Abelson & Sussman',
    status: 'o-todo',
    tags: ['t-cs'],
    due: 2,
    pages: 657,
    rating: null,
    notes: 'Exercise 1.3 still unopened.',
    link: 'https://example.org/sicp',
  },
  {
    title: 'تاريخ العلم في الحضارة الإسلامية',
    author: 'A. Sayili',
    status: 'o-paused',
    tags: ['t-hist'],
    due: 4,
    pages: 480,
    rating: 3,
    notes: 'Paused at the Baghdad observatory.',
    link: null,
  },
  {
    title: 'Spaced repetition: a practical guide for people who have tried it before and stopped',
    author: 'P. Wozniak',
    status: 'o-reading',
    tags: ['t-cs', 't-bio'],
    due: 1,
    pages: 96,
    rating: 4,
    notes: 'The long title is the overflow case at 360.',
    link: 'https://example.org/srs',
  },
  {
    title: 'الدماغ واللغة',
    author: 'R. M. شادي',
    status: 'o-todo',
    tags: ['t-bio'],
    due: 7,
    pages: 268,
    rating: null,
    notes: '',
    link: null,
  },
  {
    title: 'Gödel, Escher, Bach',
    author: 'D. Hofstadter',
    status: 'o-paused',
    tags: ['t-cs', 't-hist'],
    due: -8,
    pages: 777,
    rating: 5,
    notes: 'Achilles and the tortoise, again.',
    link: 'https://example.org/geb',
  },
  {
    title: 'The Art of Memory',
    author: 'F. Yates',
    status: 'o-done',
    tags: ['t-hist'],
    due: -12,
    pages: 400,
    rating: 5,
    notes: 'Memory palaces, from Simonides to Giordano Bruno.',
    link: null,
  },
  {
    title: 'علم النفس المعرفي',
    author: 'S. K. نور',
    status: 'o-reading',
    tags: ['t-bio'],
    due: 0,
    pages: 350,
    rating: 3,
    notes: 'Working memory chapter.',
    link: null,
  },
  {
    title: 'Algorithms to Live By',
    author: 'Christian & Griffiths',
    status: 'o-todo',
    tags: ['t-cs'],
    due: 11,
    pages: 368,
    rating: null,
    notes: '',
    link: 'https://example.org/algorithms',
  },
  {
    title: 'معجم المصطلحات التربوية',
    author: 'M. Deeb',
    status: 'o-done',
    tags: ['t-hist'],
    due: -5,
    pages: 512,
    rating: 4,
    notes: 'Reference, not a read-through.',
    link: null,
  },
  {
    title: 'Why We Sleep',
    author: 'M. Walker',
    status: 'o-reading',
    tags: ['t-bio'],
    due: 3,
    pages: 368,
    rating: 2,
    notes: 'The claims about learning are the ones that matter here.',
    link: null,
  },
  {
    title: 'Types and Programming Languages',
    author: 'B. Pierce',
    status: 'o-todo',
    tags: ['t-cs'],
    due: -2,
    pages: 623,
    rating: null,
    notes: '',
    link: 'https://example.org/tapl',
  },
  {
    title: 'الأندلس: قرون من العلم',
    author: 'I. Ḥasan',
    status: 'o-paused',
    tags: ['t-hist', 't-bio'],
    due: 9,
    pages: 288,
    rating: 4,
    notes: '',
    link: null,
  },
]

const STAMP = Date.parse('2026-11-20T09:00:00Z')

export const ROWS: DatabaseRow[] = SEEDS.map((seed, index) => {
  const values: Record<string, CellValue> = {
    'p-author': seed.author,
    'p-status': seed.status,
    'p-tags': seed.tags,
    'p-due': seed.due === null ? null : { start: day(seed.due), hasTime: false },
    'p-pages': seed.pages,
    'p-rating': seed.rating,
    'p-notes': seed.notes,
    'p-link': seed.link,
  }
  return {
    id: `row-${index + 1}`,
    pageId: `pg-row-${index + 1}`,
    title: seed.title,
    values,
    position: `a${String(index + 1).padStart(3, '0')}`,
    createdAt: STAMP + index * 3_600_000,
    updatedAt: STAMP + index * 7_200_000,
    deletedAt: null,
  }
})

function baseConfig(visible: string[]): ViewConfig {
  return {
    version: 1,
    visiblePropertyIds: visible,
    filter: { op: 'and', items: [] },
    sorts: [],
    groupBy: null,
    showNewProperties: true,
  }
}

const ALL = PROPERTIES.map((p) => p.id)

export const VIEWS: DatabaseView[] = [
  {
    id: 'v-table',
    name: 'All books',
    layout: 'table',
    position: 'a',
    config: baseConfig(ALL),
  },
  {
    id: 'v-calendar',
    name: 'Due dates',
    layout: 'calendar',
    position: 'b',
    config: {
      ...baseConfig(ALL),
      calendar: { datePropertyId: 'p-due', mode: 'month' },
    },
  },
  {
    id: 'v-gallery',
    name: 'Covers',
    layout: 'gallery',
    position: 'c',
    config: {
      ...baseConfig(ALL),
      gallery: {
        coverPropertyId: null,
        fit: 'cover',
        size: 'medium',
        showPropertyIds: ['p-status', 'p-author', 'p-pages'],
      },
    },
  },
  {
    id: 'v-feed',
    name: 'Reading log',
    layout: 'feed',
    position: 'd',
    config: {
      ...baseConfig(ALL),
      feed: {
        datePropertyId: 'p-due',
        showPropertyIds: ['p-author', 'p-status', 'p-notes'],
        order: 'newest',
      },
    },
  },
  {
    id: 'v-form',
    name: 'Add a book',
    layout: 'form',
    position: 'e',
    config: {
      ...baseConfig(ALL),
      form: {
        fieldPropertyIds: ['p-author', 'p-status', 'p-tags', 'p-due', 'p-pages', 'p-link'],
        requiredPropertyIds: ['p-author'],
        labels: {},
        thankYou: '',
        publicLink: false,
      },
    },
  },
  {
    id: 'v-timeline',
    name: 'Timeline',
    layout: 'timeline',
    position: 'f',
    config: {
      ...baseConfig(ALL),
      timeline: { datePropertyId: 'p-due', zoom: 'month', showToday: true },
    },
  },
  {
    id: 'v-chart',
    name: 'By status',
    layout: 'chart',
    position: 'g',
    config: {
      ...baseConfig(ALL),
      chart: {
        chartType: 'bar',
        groupPropertyId: 'p-status',
        metricPropertyId: null,
        aggregation: 'count',
        dateGranularity: 'month',
      },
    },
  },
]

export const LAYOUTS = ['calendar', 'gallery', 'feed', 'form', 'timeline', 'chart'] as const
export type Layout = (typeof LAYOUTS)[number]

/** The database with `layout` as its default view, which is how the page picks the view to draw. */
export function databaseFor(layout: Layout): DatabaseState {
  const view = VIEWS.find((v) => v.layout === layout) ?? VIEWS[0]!
  return {
    id: DATABASE_ID,
    workspaceId: WORKSPACE,
    pageId: PAGE_ID,
    title: 'Reading list',
    defaultViewId: view.id,
    properties: PROPERTIES,
    rows: ROWS,
    views: VIEWS,
  }
}

export function queryResult(): QueryResult {
  return { rows: ROWS, groups: [], total: ROWS.length, nextOffset: null }
}

/** The rows that carry a due date, as the calendar route answers them. */
export function calendarResult(): CalendarResult {
  const events: CalendarEvent[] = ROWS.flatMap((row) => {
    const value = row.values['p-due'] as { start: string } | null
    if (!value) return []
    return [
      {
        row,
        startDay: value.start,
        endDay: value.start,
        allDay: true,
        value: { start: value.start, hasTime: false },
      },
    ]
  })
  return {
    events,
    total: events.length,
    truncated: false,
    undated: ROWS.filter((row) => !row.values['p-due']),
    undatedTotal: ROWS.filter((row) => !row.values['p-due']).length,
    from: day(-31),
    until: day(31),
  }
}

export function timelineResult(): TimelineResult {
  const events: TimelineEvent[] = ROWS.flatMap((row) => {
    const value = row.values['p-due'] as { start: string } | null
    if (!value) return []
    return [
      {
        row,
        value: { start: value.start, hasTime: false },
        startDay: value.start,
        endDay: value.start,
        milestone: false,
        clippedStart: false,
        clippedEnd: false,
      },
    ]
  })
  return {
    events,
    total: events.length,
    truncated: false,
    undated: ROWS.filter((row) => !row.values['p-due']),
    undatedTotal: ROWS.filter((row) => !row.values['p-due']).length,
    groups: [],
    from: day(-31),
    until: day(31),
  }
}

const STATUS_ORDER = ['o-todo', 'o-reading', 'o-done', 'o-paused']

export function chartResult(): ChartResult {
  const groups: ChartGroup[] = STATUS_ORDER.map((optionId, index) => {
    const members = ROWS.filter((row) => row.values['p-status'] === optionId)
    const label = PROPERTIES.find((p) => p.id === 'p-status')?.config.options?.find(
      (o) => o.id === optionId,
    )?.label
    return {
      key: optionId,
      label: label ?? optionId,
      value: members.length,
      rowCount: members.length,
      numericCount: members.length,
      colorIndex: index,
    }
  })
  return {
    groups,
    table: groups,
    total: ROWS.length,
    rowCount: ROWS.length,
    numericCount: ROWS.length,
    multiMembership: false,
    allEmpty: false,
    donutAllowed: true,
    ordered: true,
  }
}
