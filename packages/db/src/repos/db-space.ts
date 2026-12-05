/**
 * What the local database file holds, read from SQLite's own page accounting (spec 22.19, REL-2101
 * and REL-2104).
 *
 * `PRAGMA page_size`, `page_count` and `freelist_count` give the file size and how much of it is free
 * pages. Per table bytes come from the `dbstat` virtual table, indexes counted with their table. A
 * build of SQLite without `dbstat` returns no table figures at all: the caller shows them as
 * unavailable rather than inventing them. Reads only; nothing here writes or vacuums.
 */
import { getDb, type LearningHubDB } from '../client'

export interface DbSpaceTable {
  readonly name: string
  /** Page-accounted bytes, table plus its indexes. Absent when the engine cannot report them. */
  readonly bytes?: number
}

export interface DbSpaceFacts {
  readonly pageSize: number
  readonly pageCount: number
  readonly freePages: number
  readonly tables: readonly DbSpaceTable[]
  /** False when `dbstat` was not available, so the per table bytes are absent and not zero. */
  readonly tableBytesAvailable: boolean
}

export function readDbSpace(options: { database?: LearningHubDB } = {}): DbSpaceFacts {
  const client = (options.database ?? getDb()).$client
  const pragma = (name: string): number => {
    const row = client.prepare(`PRAGMA ${name}`).get() as Record<string, number> | undefined
    return Number(row ? Object.values(row)[0] : 0)
  }
  const names = client
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as Array<{ name: string }>
  let bytesByTable: Map<string, number> | null = null
  try {
    const rows = client
      .prepare(
        `SELECT m.tbl_name AS name, SUM(d.pgsize) AS bytes
           FROM dbstat d JOIN sqlite_master m ON m.name = d.name
          GROUP BY m.tbl_name`,
      )
      .all() as Array<{ name: string; bytes: number }>
    bytesByTable = new Map(rows.map((row) => [row.name, Number(row.bytes)]))
  } catch {
    bytesByTable = null
  }
  return {
    pageSize: pragma('page_size'),
    pageCount: pragma('page_count'),
    freePages: pragma('freelist_count'),
    tables: names.map(({ name }) => ({
      name,
      bytes: bytesByTable?.get(name),
    })),
    tableBytesAvailable: bytesByTable !== null,
  }
}
