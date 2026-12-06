/**
 * Where the database's space goes, for the capacity console (spec 22.19, REL-2101 to REL-2104).
 *
 * The facts are read from SQLite's page accounting (`readDbSpace`). The rules are
 * `@learning-hub/core/diagnostics/size` and `/space`: tables are grouped into families, a figure that
 * could not be measured stays absent, the backup is checked against its size limit and the free
 * space before anything is written, and the space a vacuum needs is stated. Nothing here writes.
 */
import { statfsSync } from 'node:fs'
import { readDbSpace } from '@learning-hub/db/repos/db-space'
import {
  SIZE_FAMILIES,
  UNBOUNDED_TABLES,
  familyTotals,
  pageReport,
  planVacuum,
  type SizeFamily,
  type TableSize,
} from '@learning-hub/core/diagnostics/size'
import {
  BACKUPS_KEPT,
  BACKUP_SIZE_LIMIT_BYTES,
  backupDecision,
  estimateBackupBytes,
} from '@learning-hub/core/diagnostics/space'

/**
 * Which family a table belongs to. By name, because the schema does not carry one; a table no rule
 * names is `rest`, which is stated rather than hidden.
 */
export function familyOf(table: string): SizeFamily {
  if ((UNBOUNDED_TABLES as readonly string[]).includes(table)) return 'append-only-events'
  if (/(^|_)fts(_|$)/.test(table)) return 'full-text'
  if (/review|fsrs|card_state/.test(table)) return 'review-events'
  if (/^(cards?|notes?|decks?)(_|$)/.test(table)) return 'cards-and-notes'
  if (/session|focus|pomodoro/.test(table)) return 'sessions-and-focus'
  if (/group|league|friend|social|raid|share/.test(table)) return 'social-and-groups'
  if (/asset|media|image|audio|attachment|blob/.test(table)) return 'media-references'
  return 'rest'
}

function freeBytesOnDisk(): number | null {
  try {
    const stats = statfsSync(process.cwd())
    return Number(stats.bavail) * Number(stats.bsize)
  } catch {
    return null
  }
}

export function spaceView() {
  const facts = readDbSpace()
  const tables: TableSize[] = facts.tables.map((table) => ({
    table: table.name,
    family: familyOf(table.name),
    bytes: table.bytes,
  }))
  const totals = familyTotals(tables)
  const file = pageReport({
    pageSize: facts.pageSize,
    pageCount: facts.pageCount,
    freePages: facts.freePages,
  })
  const availableBytes = freeBytesOnDisk()
  const estimate = estimateBackupBytes(totals)
  return {
    families: SIZE_FAMILIES.map((family) => {
      const total = totals.find((entry) => entry.family === family)!
      return {
        family,
        bytes: total.bytes,
        tables: tables.filter((t) => t.family === family).length,
      }
    }),
    unbounded: [...UNBOUNDED_TABLES],
    tableBytesAvailable: facts.tableBytesAvailable,
    file: { bytes: file.fileBytes, freeBytes: file.freeBytes, grewAndShrank: file.grewAndShrank },
    vacuum:
      availableBytes === null
        ? null
        : planVacuum({
            fileBytes: file.fileBytes,
            freeBytes: file.freeBytes,
            availableBytes,
            writeInProgress: false,
          }),
    backup: {
      limitBytes: BACKUP_SIZE_LIMIT_BYTES,
      kept: BACKUPS_KEPT,
      estimatedBytes: estimate.estimatedBytes,
      freeBytesOnDisk: availableBytes,
      decision: availableBytes === null ? null : backupDecision({ estimate, availableBytes }),
    },
  }
}
