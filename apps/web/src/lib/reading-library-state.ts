export const SOURCE_KINDS = [
  'all',
  'pdf',
  'epub',
  'article',
  'paste',
  'youtube',
  'markdown',
] as const
export const SOURCE_STATUSES = ['all', 'queued', 'reading', 'done'] as const
export interface LibraryScope {
  query: string
  kind: string
  status: string
}
export interface LibrarySource {
  id: number
  title: string
  kind: string
  status: string
  priority: number
  position: number
  /** Stored page images; above zero marks a fixed-layout book. Absent on rows from an older server. */
  pageCount?: number
}
export interface LibraryPage<T extends LibrarySource = LibrarySource> {
  sources: T[]
  hasMore: boolean
  nextOffset: number | null
}
export function normalizeLibraryScope(scope: LibraryScope): LibraryScope {
  return {
    query: scope.query.trim().slice(0, 200),
    kind: SOURCE_KINDS.includes(scope.kind as (typeof SOURCE_KINDS)[number]) ? scope.kind : 'all',
    status: SOURCE_STATUSES.includes(scope.status as (typeof SOURCE_STATUSES)[number])
      ? scope.status
      : 'all',
  }
}
export function libraryScopeKey(scope: LibraryScope): string {
  const normalized = normalizeLibraryScope(scope)
  return JSON.stringify([normalized.query, normalized.kind, normalized.status])
}
export function libraryRequestUrl(scope: LibraryScope, offset: number): string {
  const value = normalizeLibraryScope(scope)
  return `/api/reading?${new URLSearchParams({ q: value.query, kind: value.kind, status: value.status, limit: '24', offset: String(offset) })}`
}
export function mergeLibraryPages<T extends LibrarySource>(pages: LibraryPage<T>[]): T[] {
  const seen = new Set<number>()
  return pages.flatMap((page) =>
    page.sources.filter((source) => {
      if (seen.has(source.id)) return false
      seen.add(source.id)
      return true
    }),
  )
}
/** A scope check for any manually retained result; query cache also keys by this identity. */
export function isCurrentLibraryScope(current: LibraryScope, request: LibraryScope): boolean {
  return libraryScopeKey(current) === libraryScopeKey(request)
}
export function selectedOutsideLibrary(activeId: number | null, sources: LibrarySource[]): boolean {
  return activeId !== null && !sources.some((source) => source.id === activeId)
}

/** A fixed-layout book is one with stored pages. A reflowable book, or a row from an older server, is not. */
export function librarySourceLayout(source: LibrarySource): { fixed: boolean; pageCount: number } {
  const count = Number(source.pageCount)
  const pageCount = Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0
  return { fixed: pageCount > 0, pageCount }
}
