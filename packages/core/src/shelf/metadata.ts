/**
 * Document metadata editing (spec 18.66 SHL-003 and SHL-008 case 2).
 */

/** Rule 1: what a file hands over before the reader edits anything. */
export interface FileMeta {
  title?: string | null
  author?: string | null
  year?: string | null
  language?: string | null
}

export interface ShelfMeta {
  id: string
  title: string
  author: string
  year: string
  language: string
  /** Rule 3: derived from the language, so the reader never sets direction by hand. */
  dir: 'ltr' | 'rtl'
  /** SHL-008 case 2: the title is stored whole; the list shows a shortened form. */
  displayTitle: string
}

export const UNKNOWN_AUTHOR = 'Unknown author'
export const DISPLAY_TITLE_MAX = 80

const RTL_LANGUAGES = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi'])

/** Rule 3: language to direction, with the base subtag matched so `ar-EG` is still rtl. */
export function directionOf(language: string | null | undefined): 'ltr' | 'rtl' {
  const base = (language ?? '').trim().toLowerCase().split(/[-_]/)[0] ?? ''
  return RTL_LANGUAGES.has(base) ? 'rtl' : 'ltr'
}

/**
 * Rule 1 fills what the file knows, rule 2 lets the reader change it, and a title is never shortened in storage:
 * SHL-008 case 2 has a 300 character title stored whole and shown at 80.
 */
export function normalizeShelfMeta(
  id: string,
  file: FileMeta,
  edit: Partial<FileMeta> = {},
): ShelfMeta {
  const title = (edit.title ?? file.title ?? '').trim() || 'Untitled'
  const author = (edit.author ?? file.author ?? '').trim() || UNKNOWN_AUTHOR
  const year = (edit.year ?? file.year ?? '').trim()
  const language = (edit.language ?? file.language ?? '').trim()
  return {
    id,
    title,
    author,
    year,
    language,
    dir: directionOf(language),
    displayTitle:
      title.length > DISPLAY_TITLE_MAX ? `${title.slice(0, DISPLAY_TITLE_MAX - 1)}…` : title,
  }
}

/** SHL-008 case 2: an unknown author sorts after every known one instead of among them. */
export function sortMetaByAuthor(metas: readonly ShelfMeta[]): ShelfMeta[] {
  return [...metas].sort((a, b) => {
    const aUnknown = a.author === UNKNOWN_AUTHOR
    const bUnknown = b.author === UNKNOWN_AUTHOR
    if (aUnknown !== bUnknown) return aUnknown ? 1 : -1
    return a.author.localeCompare(b.author) || a.id.localeCompare(b.id)
  })
}

/** Rule 4 and rule 5: a bulk edit returns the previous values too, so one undo puts everything back. */
export interface BulkResult {
  metas: ShelfMeta[]
  undo: { id: string; previous: ShelfMeta }[]
}

export function bulkEdit(
  metas: readonly ShelfMeta[],
  ids: readonly string[],
  edit: Partial<FileMeta>,
): BulkResult {
  const target = new Set(ids)
  const undo: { id: string; previous: ShelfMeta }[] = []
  const next = metas.map((meta) => {
    if (!target.has(meta.id)) return meta
    undo.push({ id: meta.id, previous: meta })
    const language = (edit.language ?? meta.language).trim()
    const title = (edit.title ?? meta.title).trim() || meta.title
    const author = (edit.author ?? meta.author).trim() || meta.author
    const year = (edit.year ?? meta.year).trim()
    return {
      ...meta,
      title,
      author,
      year,
      language,
      dir: directionOf(language),
      displayTitle:
        title.length > DISPLAY_TITLE_MAX ? `${title.slice(0, DISPLAY_TITLE_MAX - 1)}…` : title,
    }
  })
  return { metas: next, undo }
}

/** Rule 5: undo puts the exact previous rows back, not a re-derived guess. */
export function undoBulk(
  metas: readonly ShelfMeta[],
  undo: readonly { id: string; previous: ShelfMeta }[],
): ShelfMeta[] {
  const byId = new Map(undo.map((u) => [u.id, u.previous]))
  return metas.map((meta) => byId.get(meta.id) ?? meta)
}
