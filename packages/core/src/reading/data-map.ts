/**
 * What a reading item stores (spec 18/09 RDX-001).
 *
 * The list is generated from the model rather than written by hand, so a column added to a reading table appears on
 * the page without anyone remembering to add it. Every category carries its own delete action and its consequence,
 * and the consequence is stated in words rather than implied: deleting extracted text keeps the file and stops
 * search from covering that item, which is a trade a reader can only make if they are told it. Statistics are their
 * own category so they can be deleted without touching a highlight.
 */

export type DataCategory =
  | 'file'
  | 'extractedText'
  | 'positions'
  | 'annotations'
  | 'statistics'
  | 'transcripts'
  | 'cachedImages'

/** The order the page lists the categories in, most essential first. */
export const DATA_CATEGORIES: readonly DataCategory[] = [
  'file',
  'extractedText',
  'positions',
  'annotations',
  'statistics',
  'transcripts',
  'cachedImages',
]

export interface DataField {
  table: string
  column: string
  category: DataCategory
}

/**
 * The model the page is generated from. It mirrors the reading columns that exist today; a column added later is one
 * line here, and the page and its tests follow without a second list to keep in step.
 */
export const READING_FIELDS: readonly DataField[] = [
  { table: 'sources', column: 'content', category: 'file' },
  { table: 'sources', column: 'title', category: 'file' },
  { table: 'sources', column: 'extracted_text', category: 'extractedText' },
  { table: 'sources', column: 'position', category: 'positions' },
  { table: 'sources', column: 'last_read_at', category: 'positions' },
  { table: 'highlights', column: 'quote', category: 'annotations' },
  { table: 'highlights', column: 'note', category: 'annotations' },
  { table: 'reading_positions', column: 'ordinal', category: 'positions' },
  { table: 'reading_positions', column: 'percent', category: 'positions' },
  { table: 'reading_book_chapters', column: 'content', category: 'extractedText' },
  { table: 'reading_book_pages', column: 'text', category: 'extractedText' },
  { table: 'reading_stats', column: 'seconds', category: 'statistics' },
  { table: 'reading_stats', column: 'pages', category: 'statistics' },
  { table: 'reading_transcripts', column: 'text', category: 'transcripts' },
  { table: 'reading_cache', column: 'bytes', category: 'cachedImages' },
]

export interface CategoryRow {
  category: DataCategory
  /** Fields in the model that belong to this category, so the page can name them. */
  fields: string[]
  sizeBytes: number
  /** The consequence of deleting it, as a message key. */
  consequenceKey: string
  deletable: boolean
}

export function consequenceKey(category: DataCategory): string {
  return `l6.data.consequence.${category}`
}

/** Every category appears, even at zero size: a page that hides an empty category hides the fact that it exists. */
export function dataMap(
  sizes: Partial<Record<DataCategory, number>>,
  fields: readonly DataField[] = READING_FIELDS,
): CategoryRow[] {
  return DATA_CATEGORIES.map((category) => ({
    category,
    fields: fields
      .filter((field) => field.category === category)
      .map((field) => `${field.table}.${field.column}`),
    sizeBytes: Math.max(0, Math.round(sizes[category] ?? 0)),
    consequenceKey: consequenceKey(category),
    deletable: category !== 'file',
  }))
}

export interface AfterDelete {
  /** What is left of the item. */
  kept: DataCategory[]
  /** True when search still covers this item. */
  searchCovers: boolean
  /** The line the page shows after the delete. */
  noteKey: string
}

/**
 * Deleting one category. Extracted text is the interesting case: the file stays and search stops covering the item,
 * and the page says so rather than leaving the reader to discover it on their next search.
 */
export function afterDelete(category: DataCategory): AfterDelete {
  if (category === 'file') {
    return { kept: [], searchCovers: false, noteKey: 'l6.data.note.fileGone' }
  }
  const kept = DATA_CATEGORIES.filter((other) => other !== category)
  return {
    kept,
    searchCovers: category !== 'extractedText',
    noteKey: category === 'extractedText' ? 'l6.data.note.searchStopped' : 'l6.data.note.deleted',
  }
}
