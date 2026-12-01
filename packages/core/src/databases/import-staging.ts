/**
 * Staging bulk writes against property rules (DBS-467). Import and paste produce candidate rows;
 * this runs the one evaluator over them before anything commits, so the preview can show per-row,
 * per-cell violations and the importer can choose what to do with a row that breaks a rule.
 *
 * Rows are staged whole (rule 5): a row either commits with every cell or is left out, never a
 * partial write. Hard rules (required, uniqueness) can only skip or abort; soft rules may also be
 * imported anyway, because the grid marks them rather than refusing them.
 */
import type { CellValue, DatabaseProperty, DatabaseRow } from './types'
import { missingRequired, validateRules } from './rules'
import { uniqueConflict } from './uniqueness'
import { csvField } from './import-report'

export type StagingMode = 'skip' | 'abort' | 'import_anyway'
export type StagedKind = 'required' | 'unique' | 'rule'

export interface StagedViolation {
  /** 1-based position of the row in the staged batch. */
  index: number
  propertyId: string
  kind: StagedKind
  message: string
  value: string
  hard: boolean
}

export interface StagedRowInput {
  title: string
  values: Record<string, CellValue>
}

export interface StagingResult {
  violations: StagedViolation[]
  /** Batch indexes (1-based) that commit under the chosen mode. */
  accepted: number[]
  /** Batch indexes left out, with the reason the mode left them out. */
  skipped: number[]
  /** True when the mode is `abort` and at least one row violated; nothing should commit. */
  aborted: boolean
}

function asRow(input: StagedRowInput, index: number): DatabaseRow {
  return {
    id: `staged-${index}`,
    title: input.title,
    values: input.values,
    deletedAt: null,
  } as unknown as DatabaseRow
}

function textOf(value: CellValue): string {
  if (value === null || value === undefined) return ''
  return typeof value === 'string' ? value : JSON.stringify(value)
}

/** Every violation for one staged row. Uniqueness is checked against saved rows and earlier staged rows. */
export function stageRow(
  properties: readonly DatabaseProperty[],
  row: StagedRowInput,
  index: number,
  context: readonly DatabaseRow[],
  locale = 'en',
): StagedViolation[] {
  const out: StagedViolation[] = []
  const asDb = asRow(row, index)
  for (const id of missingRequired(properties, asDb)) {
    const property = properties.find((p) => p.id === id)
    out.push({
      index,
      propertyId: id,
      kind: 'required',
      message: `"${property?.name ?? id}" is required`,
      value: '',
      hard: true,
    })
  }
  for (const property of properties) {
    if (property.deletedAt !== null) continue
    const value = property.type === 'title' ? row.title : (row.values[property.id] ?? null)
    for (const v of validateRules(property, value, locale))
      out.push({
        index,
        propertyId: property.id,
        kind: 'rule',
        message: v.message,
        value: textOf(value),
        hard: false,
      })
    if (property.config.unique === true) {
      const hit = uniqueConflict(properties, context, property.id, value, null)
      if (hit)
        out.push({
          index,
          propertyId: property.id,
          kind: 'unique',
          message: `"${property.name}" already holds this value`,
          value: textOf(value),
          hard: true,
        })
    }
  }
  return out
}

/**
 * Stages a whole batch. `saved` are the rows already in the database. A row that is accepted joins
 * the context for later rows, so two staged rows with the same unique value collide with each other.
 */
export function stageBatch(
  properties: readonly DatabaseProperty[],
  rows: readonly StagedRowInput[],
  saved: readonly DatabaseRow[],
  mode: StagingMode,
  locale = 'en',
): StagingResult {
  const context: DatabaseRow[] = [...saved]
  const violations: StagedViolation[] = []
  const accepted: number[] = []
  const skipped: number[] = []
  rows.forEach((row, i) => {
    const index = i + 1
    const found = stageRow(properties, row, index, context, locale)
    violations.push(...found)
    const hard = found.some((v) => v.hard)
    const any = found.length > 0
    const keep = !any || (mode === 'import_anyway' && !hard)
    if (keep) {
      accepted.push(index)
      context.push(asRow(row, index))
    } else skipped.push(index)
  })
  const aborted = mode === 'abort' && violations.length > 0
  return aborted
    ? { violations, accepted: [], skipped: rows.map((_, i) => i + 1), aborted }
    : { violations, accepted, skipped, aborted }
}

/** The downloadable violations report (DBS-467 rule 4): the row, the property, the message, the value. */
export function violationsCsv(
  violations: readonly StagedViolation[],
  propertyName: (id: string) => string,
): string {
  const lines = [['row', 'property', 'message', 'value'].map((s) => csvField(s)).join(',')]
  for (const v of violations)
    lines.push(
      [String(v.index), propertyName(v.propertyId), v.message, v.value]
        .map((s) => csvField(s))
        .join(','),
    )
  return lines.join('\n') + '\n'
}
