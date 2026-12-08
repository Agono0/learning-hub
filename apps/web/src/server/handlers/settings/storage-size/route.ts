/**
 * /api/settings/storage-size — where the space in this device's database goes (spec 22/10 REL-1101,
 * 22/19 REL-2101 … REL-2105).
 *
 *   GET /api/settings/storage-size   the file's total, live and free bytes, the largest tables, and
 *                                    what the app does when free space runs low
 *
 * The numbers are SQLite's own page counts, never an estimate from a file path: page count times
 * page size is the file, and freelist count times page size is what a vacuum could return. Per-table
 * bytes come from the `dbstat` virtual table, which a SQLite build may leave out; when it does, the
 * report carries no table rows rather than a guess, and the page shows the file totals alone.
 *
 * Read only: nothing here vacuums, deletes or writes. Being near a limit is a state a screen shows,
 * not something this route acts on.
 */
import { getRawDb, type RawSqliteHandle } from '@learning-hub/db/client'
import { databaseSizeReport, lowSpaceAdvice, type TableSize } from '@learning-hub/core/capacity'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'settings.read' } as const

/** How many tables the page names. The rest are counted in the file total, not listed. */
const LARGEST_TABLES = 8

/** One of SQLite's single-value pragmas, which answer as `[{ <name>: value }]`. */
function pragmaNumber(raw: RawSqliteHandle, name: string): number {
  const rows = raw.pragma(name) as Record<string, number>[] | undefined
  const first = rows?.[0]
  if (!first) return 0
  return Number(Object.values(first)[0] ?? 0)
}

/** One table's row count, or a refusal: a count that could not be read is never reported as zero. */
function countRows(raw: RawSqliteHandle, table: string): number {
  const row = raw.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as { n: number } | undefined
  if (!row) throw new Error(`no row count for ${table}`)
  return Number(row.n)
}

/**
 * The biggest tables by page bytes, or nothing at all when this build has no `dbstat` or a table's
 * row count cannot be read. Zero rows is a value a real table can have, so a failed count is not
 * one: the page shows the file totals alone rather than a false zero beside a real byte size.
 */
function tableSizes(raw: RawSqliteHandle): TableSize[] {
  try {
    const rows = raw
      .prepare('SELECT name, SUM(pgsize) AS bytes FROM dbstat GROUP BY name')
      .all() as { name: string; bytes: number }[]
    return rows
      .filter((row) => !row.name.startsWith('sqlite_'))
      .sort((a, b) => Number(b.bytes) - Number(a.bytes) || a.name.localeCompare(b.name))
      .slice(0, LARGEST_TABLES)
      .map((row) => ({
        table: row.name,
        rows: countRows(raw, row.name),
        bytes: Number(row.bytes),
      }))
  } catch {
    return []
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.read' })
  const raw = getRawDb()
  const pageSize = pragmaNumber(raw, 'page_size')
  const report = databaseSizeReport({
    pageSize: pageSize > 0 ? pageSize : undefined,
    pageCount: pragmaNumber(raw, 'page_count'),
    freePages: pragmaNumber(raw, 'freelist_count'),
    tables: tableSizes(raw),
  })
  return Response.json({ ok: true, report, advice: lowSpaceAdvice(report.freeBytes) })
})
