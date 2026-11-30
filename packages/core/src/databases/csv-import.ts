import { sha256Hex } from '../crypto-sync'
import { activeProperty, dbAssert } from './validation'
import { cellValue, propertySpec, validatePropertyConfig } from './properties'
import { importDuplicateKey } from './import-duplicates'
import {
  parseImportCell,
  parseImportNumber,
  parseImportDate,
  type ImportLocale,
} from './import-parse'
import type { DatabaseImportIssue, ImportReason } from './import-report'
import {
  DATABASE_LIMITS,
  DatabaseError,
  type CellValue,
  type DatabaseState,
  type DatabaseProperty,
} from './types'

export const TRANSFER_LIMITS = {
  bytes: 512 * 1024,
  rows: 5000,
  columns: 100,
  cellCharacters: 10000,
} as const
export type Delimiter = ',' | ';' | '\t'
export interface DelimitedInput {
  header: string[]
  rows: { row: number; cells: string[] }[]
  delimiter: Delimiter
}
/** A finite-state parser: malformed quotes are refused, never silently repaired. */
function records(text: string, delimiter: Delimiter): { row: number; cells: string[] }[] {
  dbAssert(
    new TextEncoder().encode(text).byteLength <= TRANSFER_LIMITS.bytes,
    'import_size',
    'Import source exceeds 512 KiB',
  )
  const source = text.replace(/^\uFEFF/, '')
  const out: { row: number; cells: string[] }[] = []
  let cells: string[] = [],
    field = '',
    quoted = false,
    closed = false,
    line = 1,
    start = 1
  const push = () => {
    dbAssert(
      field.length <= TRANSFER_LIMITS.cellCharacters,
      'cell_limit',
      'Cell exceeds 10000 characters',
    )
    cells.push(field)
    field = ''
    closed = false
    dbAssert(cells.length <= TRANSFER_LIMITS.columns, 'column_limit', 'Import exceeds 100 columns')
  }
  const finish = () => {
    push()
    out.push({ row: start, cells })
    cells = []
    dbAssert(out.length <= TRANSFER_LIMITS.rows + 1, 'row_limit', 'Import exceeds 5000 data rows')
  }
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          field += '"'
          i++
        } else {
          quoted = false
          closed = true
        }
      } else {
        field += ch
        if (ch === '\n') line++
      }
    } else if (ch === delimiter) push()
    else if (ch === '\r' || ch === '\n') {
      finish()
      if (ch === '\r' && source[i + 1] === '\n') i++
      line++
      start = line
    } else if (ch === '"') {
      dbAssert(!field && !closed, 'csv_syntax', 'Quote must start a field')
      quoted = true
    } else {
      dbAssert(!closed, 'csv_syntax', 'Unexpected text after a closing quote')
      field += ch
    }
    dbAssert(
      field.length <= TRANSFER_LIMITS.cellCharacters,
      'cell_limit',
      'Cell exceeds 10000 characters',
    )
  }
  dbAssert(!quoted, 'csv_syntax', 'Unclosed quoted field')
  if (field || cells.length || closed) finish()
  return out
}
export function parseDatabaseDelimited(
  text: string,
  options: { delimiter?: Delimiter; header: boolean },
): DelimitedInput {
  let delimiter = options.delimiter
  if (!delimiter) {
    let best = -1
    for (const candidate of [',', ';', '\t'] as Delimiter[]) {
      try {
        const sample = records(text, candidate).slice(0, 20),
          width = sample[0]?.cells.length ?? 0
        const score = width > 1 ? sample.filter((r) => r.cells.length === width).length * width : 0
        if (score > best) {
          best = score
          delimiter = candidate
        }
      } catch {
        /* A competing delimiter may make otherwise quoted fields invalid. */
      }
    }
    delimiter ??= ','
  }
  const all = records(text, delimiter)
  dbAssert(all.length > 0, 'empty_import', 'Import has no records')
  const header = options.header ? all.shift()!.cells : all[0].cells.map((_, i) => `Column ${i + 1}`)
  dbAssert(all.length <= TRANSFER_LIMITS.rows, 'row_limit', 'Import exceeds 5000 data rows')
  return { header, rows: all, delimiter }
}
export function inferImportType(values: string[], locale: ImportLocale): string {
  const sample = values.filter((s) => s !== '').slice(0, 20)
  if (!sample.length) return 'text'
  if (sample.every((s) => /^(true|false|yes|no)$/i.test(s.trim()))) return 'checkbox'
  if (
    sample.every((s) => {
      try {
        parseImportNumber(s, locale.decimal)
        return true
      } catch {
        return false
      }
    })
  )
    return 'number'
  if (
    sample.every((s) => {
      try {
        const p = {
          id: '',
          name: '',
          type: 'date',
          config: {},
          position: '',
          deletedAt: null,
        } as DatabaseProperty
        parseImportCell(s, p, locale)
        return Boolean(parseImportDate(s, locale.dateOrder))
      } catch {
        return false
      }
    })
  )
    return 'date'
  return 'text'
}
export interface DatabaseImportInput {
  source: string
  delimiter?: Delimiter
  header: boolean
  mapping: (string | null)[]
  locale: ImportLocale
  keyPropertyId?: string
  onDuplicate: 'skip' | 'copy'
  createOptions: boolean
}
export interface DatabaseImportPlan {
  fingerprint: string
  delimiter: Delimiter
  header: string[]
  rows: { sourceRow: number; title: string; values: Record<string, CellValue> }[]
  issues: DatabaseImportIssue[]
  skippedRows: { row: number; cells: string[] }[]
  duplicates: { row: number; key: string }[]
  duplicateCount: number
  options: { propertyId: string; id: string; label: string; color: string }[]
}
/** Preview is deterministic; commit recomputes it against current saved state. */
export function planDatabaseImport(
  state: DatabaseState,
  input: DatabaseImportInput,
): DatabaseImportPlan {
  const parsed = parseDatabaseDelimited(input.source, input)
  dbAssert(
    input.mapping.length === parsed.header.length,
    'invalid_mapping',
    'Map every source column or choose Skip',
  )
  const ids = input.mapping.filter((id): id is string => id !== null)
  dbAssert(
    ids.length > 0 && new Set(ids).size === ids.length,
    'invalid_mapping',
    'Map at least one property and each property only once',
  )
  const properties = state.properties.map((p) => structuredClone(p))
  for (const id of ids)
    dbAssert(
      !propertySpec(activeProperty(state, id).type).computed,
      'invalid_mapping',
      'Computed properties cannot be imported',
    )
  const keyProperty = input.keyPropertyId ? activeProperty(state, input.keyPropertyId) : undefined
  if (keyProperty)
    dbAssert(ids.includes(keyProperty.id), 'invalid_mapping', 'Duplicate key must be mapped')
  const keys = new Set<string>()
  if (keyProperty)
    for (const row of state.rows.filter((r) => r.deletedAt === null)) {
      const key = importDuplicateKey(cellValue(row, keyProperty), keyProperty)
      if (key !== null) keys.add(key)
    }
  const plan: DatabaseImportPlan = {
    fingerprint: '',
    delimiter: parsed.delimiter,
    header: parsed.header,
    rows: [],
    issues: [],
    skippedRows: [],
    duplicates: [],
    duplicateCount: 0,
    options: [],
  }
  for (const record of parsed.rows) {
    const errors: DatabaseImportIssue[] = [],
      values: Record<string, CellValue> = Object.create(null)
    let title = ''
    const rowOptions: DatabaseImportPlan['options'] = []
    if (record.cells.length !== input.mapping.length)
      errors.push({
        row: record.row,
        column: 0,
        raw: record.cells.join(parsed.delimiter),
        propertyId: '',
        reason: 'column_count',
      })
    for (let column = 0; column < input.mapping.length; column++) {
      const id = input.mapping[column]
      if (id === null) continue
      const original = properties.find((p) => p.id === id)!,
        p = structuredClone(original),
        raw = record.cells[column] ?? ''
      try {
        if (input.createOptions && ['select', 'multi_select'].includes(p.type)) {
          for (const label of (p.type === 'select' ? [raw] : raw.split('; ')).filter(Boolean)) {
            if (p.config.options?.some((o) => o.label === label)) continue
            dbAssert(
              label.length <= 200 && label.trim().length > 0,
              'invalid_value',
              'Option label is invalid',
            )
            const option = {
              id: `import-${sha256Hex(p.id + '\u0000' + label).slice(0, 24)}`,
              label,
              color: ['gray', 'blue', 'green', 'orange', 'purple'][
                (p.config.options?.length ?? 0) % 5
              ],
            }
            p.config.options = [...(p.config.options ?? []), option]
            validatePropertyConfig(p.type, p.config)
            rowOptions.push({ propertyId: id, ...option })
          }
        }
        const value = parseImportCell(raw, p, input.locale)
        if (p.type === 'title') title = String(value ?? '')
        else values[id] = value
      } catch (e) {
        const code = e instanceof DatabaseError ? e.code : 'invalid_value'
        errors.push({
          row: record.row,
          column: column + 1,
          raw,
          propertyId: id,
          reason: ([
            'bad_date',
            'bad_number',
            'bad_checkbox',
            'unknown_option_policy',
            'too_long',
          ].includes(code)
            ? code
            : 'invalid_value') as ImportReason,
        })
      }
    }
    if (errors.length) {
      plan.issues.push(...errors)
      plan.skippedRows.push(record)
      continue
    }
    if (keyProperty) {
      const key = importDuplicateKey(
        keyProperty.type === 'title' ? title : (values[keyProperty.id] ?? null),
        keyProperty,
      )
      if (key !== null) {
        if (keys.has(key)) {
          plan.duplicateCount++
          if (plan.duplicates.length < 100) plan.duplicates.push({ row: record.row, key })
          if (input.onDuplicate === 'skip') continue
        }
        keys.add(key)
      }
    }
    for (const option of rowOptions) {
      const p = properties.find((p) => p.id === option.propertyId)!
      if (!p.config.options?.some((o) => o.id === option.id)) {
        p.config.options = [
          ...(p.config.options ?? []),
          { id: option.id, label: option.label, color: option.color },
        ]
        plan.options.push(option)
      }
    }
    plan.rows.push({ sourceRow: record.row, title, values })
  }
  dbAssert(
    state.rows.filter((r) => r.deletedAt === null).length + plan.rows.length <=
      DATABASE_LIMITS.rows,
    'row_limit',
    'Database row limit reached',
  )
  plan.fingerprint = sha256Hex(
    JSON.stringify({
      state,
      input,
      rows: plan.rows,
      issues: plan.issues,
      duplicates: plan.duplicates,
      options: plan.options,
    }),
  )
  return plan
}
