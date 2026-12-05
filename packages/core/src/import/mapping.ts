/**
 * Saved mappings: the part of an import a user should never have to redo.
 *
 * IPT-003 asks for a mapping the user can see and correct, a preview before
 * anything is written, a shape check so a saved mapping is not silently applied
 * to a different file, and a refusal when a target property already exists with
 * a conflicting type.
 *
 * The shape signature is deliberately simple and stable: the lower-cased column
 * names joined by "|". Two files with the same columns in the same order match;
 * a reordered file does not, and the UI asks the user to review instead of
 * guessing which column moved.
 */
import type { CsvMapping, ImportColumnType } from './csv'

export interface MappingPreview {
  columns: { column: string; target: string; type: ImportColumnType }[]
  /** The first rows after mapping, exactly as the writer would receive them. */
  rows: { sourceRow: number; title: string; values: Record<string, string> }[]
}

/** Stable signature of a CSV header, used to match a saved mapping. */
export function csvSourceShape(header: readonly string[]): string {
  return header.map((name) => name.trim().toLowerCase()).join('|')
}

/** True when a saved mapping was made for this exact header. */
export function mappingMatchesShape(savedShape: string, header: readonly string[]): boolean {
  return savedShape === csvSourceShape(header)
}

/**
 * First few mapped rows, so the confirm screen shows what will be created
 * (IPT-003 rule 6). Mapping only: nothing is validated here that the writer
 * would not validate again.
 */
export function mappingPreview(
  mapping: CsvMapping,
  header: readonly string[],
  rows: readonly (readonly string[])[],
  rowNumbers: readonly number[],
  limit = 3,
): MappingPreview {
  const indexOf = new Map(header.map((name, index) => [name, index]))
  const columns = mapping.columns.filter((column) => indexOf.has(column.column))
  const preview = rows.slice(0, limit).map((row, r) => {
    const values: Record<string, string> = {}
    for (const column of columns) {
      const index = indexOf.get(column.column) ?? 0
      if (column.target !== 'title') values[column.target] = (row[index] ?? '').trim()
    }
    const titleColumn = columns.find((column) => column.target === 'title')
    const title =
      (titleColumn ? (row[indexOf.get(titleColumn.column) ?? 0] ?? '').trim() : '') ||
      `Row ${rowNumbers[r] ?? r + 2}`
    return { sourceRow: rowNumbers[r] ?? r + 2, title, values }
  })
  return { columns, rows: preview }
}

/**
 * Target properties whose existing type conflicts with the mapping.
 *
 * Notes store properties as text today, so a conflict is only possible once a
 * property is typed (bundle 3's database properties). The function is written
 * against the general contract now so the writer can refuse with both types
 * named the day types exist (IPT-003 rule 8), instead of converting silently.
 */
export function mappingTypeConflicts(
  mapping: CsvMapping,
  existing: Readonly<Record<string, ImportColumnType>>,
): { property: string; existing: ImportColumnType; mapped: ImportColumnType }[] {
  const conflicts: { property: string; existing: ImportColumnType; mapped: ImportColumnType }[] = []
  for (const column of mapping.columns) {
    const current = existing[column.target]
    if (current && current !== column.type) {
      conflicts.push({ property: column.target, existing: current, mapped: column.type })
    }
  }
  return conflicts
}

export interface FrontmatterMapping {
  /** Keep frontmatter keys the mapping does not name as page properties. */
  keepUnknown: boolean
  /** Keys renamed on import: source key -> property name. */
  rename: Record<string, string>
}

/** Default frontmatter mapping: every key is kept under its own name. */
export function inferFrontmatterMapping(keys: readonly string[]): FrontmatterMapping {
  const rename: Record<string, string> = {}
  for (const key of keys) rename[key] = key
  return { keepUnknown: true, rename }
}

/** Apply a frontmatter mapping to parsed properties. */
export function applyFrontmatterMapping(
  mapping: FrontmatterMapping,
  properties: Readonly<Record<string, string>>,
): { properties: Record<string, string>; dropped: string[] } {
  const out: Record<string, string> = {}
  const dropped: string[] = []
  for (const [key, value] of Object.entries(properties)) {
    const target = mapping.rename[key]
    if (target) out[target] = value
    else if (mapping.keepUnknown) out[key] = value
    else dropped.push(key)
  }
  return { properties: out, dropped }
}
