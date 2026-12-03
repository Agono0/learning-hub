/**
 * Property type conversion (spec 03-databases DBS-192).
 *
 * One pure function per source and target pair in the matrix, planned before anything is written:
 * `planConversion` reports the kind, the loss, the failed cells and the samples; `convertProperty`
 * applies the plan to a copy of the state and returns an undo entry that restores the exact prior
 * config and cell values. Nothing here touches storage; the caller persists the returned state in
 * one transaction.
 *
 * Choices this module makes on purpose:
 * - A view filter clause that would not validate after the change refuses the whole conversion
 *   with a count. Views are never rewritten silently (DBS-192 rule 6), and the view validator has
 *   no "missing property" warning state yet, so a stale clause cannot be kept.
 * - Values that cannot be read become empty and are listed in `failedRowIds`, so the UI can badge
 *   them. Option overflow (more distinct values than the option cap) is listed in `overflowValues`,
 *   and any overflow makes the plan require confirmation, because those values are emptied.
 * - Relation to text and formula to text need data the caller owns (related row titles and the
 *   frozen computed values). Without them the conversion is refused instead of guessing.
 */
import { validateCell, validatePropertyConfig } from './properties'
import { validateClause } from './operators'
import { validateDatabase } from './integrity'
import { relationTargets } from './relation'
import { activeProperty, dbAssert } from './validation'
import {
  DATABASE_LIMITS,
  DatabaseError,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type DateValue,
  type Filter,
  type PropertyConfig,
  type PropertyType,
  type SelectOption,
} from './types'

/** Undo stays available for 30 days (DBS-192 rule 5, proposal). */
export const CONVERSION_UNDO_MS = 30 * 24 * 60 * 60 * 1000
/** Samples shown in the confirm dialog (DBS-192 rule 3). */
export const CONVERSION_SAMPLE_SIZE = 5
/** Longest text that can become an option label (matches the option label cap). */
const OPTION_LABEL_MAX = 200
const OPTION_COLORS = ['gray', 'blue', 'green', 'orange', 'purple'] as const
/** Computed and system types can never be a conversion target (DBS-192 rule 4). */
const FORBIDDEN_TARGETS: readonly PropertyType[] = [
  'formula',
  'rollup',
  'created_time',
  'edited_time',
]

export type ConversionKind = 'direct' | 'parse' | 'lossy'

export type ConversionRefusal =
  | 'forbidden'
  | 'not_offered'
  | 'title_exists'
  | 'needs_related_titles'
  | 'computed_values_required'
  | 'stale_clauses'
  | 'confirmation_required'
  | 'undo_expired'
  | 'undo_conflict'

export const CONVERSION_REFUSAL_MESSAGES: Record<ConversionRefusal, string> = {
  forbidden: 'This property type cannot be a conversion target',
  not_offered: 'This conversion is not offered',
  title_exists: 'The database already has a title property',
  needs_related_titles: 'Related row titles are needed to convert relations to text',
  computed_values_required: 'Computed values are needed to freeze a formula into text',
  stale_clauses: 'View filters use this property in a way the new type cannot keep',
  confirmation_required: 'This conversion changes some values and needs confirmation',
  undo_expired: 'This conversion can no longer be undone',
  undo_conflict: 'The property or its values changed after this conversion',
}

export interface ConversionOptions {
  /** Titles of related rows keyed by row id; required for relation to text. */
  related?: ReadonlyMap<string, string>
  /** Frozen computed values keyed by row id; required for formula to text. */
  computed?: ReadonlyMap<string, CellValue>
}

export interface ConversionSample {
  rowId: string
  before: CellValue
  after: CellValue
}

export interface ConversionPlan {
  propertyId: string
  from: PropertyType
  to: PropertyType
  kind: ConversionKind | null
  refusal: ConversionRefusal | null
  requiresConfirmation: boolean
  /** Active rows, the count the user sees. */
  rowCount: number
  /** Rows whose stored value changes (all rows, including deleted ones, are converted). */
  changedRows: number
  /** Rows whose value could not be read; the value becomes empty and the cell gets a badge. */
  failedRowIds: string[]
  /** Distinct values beyond the option cap; their cells become empty. */
  overflowValues: string[]
  /** Relation targets with no title in the map; the row id stays as the label. */
  unresolvedTargets: number
  /** View filter clauses that would no longer validate after the change. */
  staleClauses: number
  samples: ConversionSample[]
}

export interface ConversionUndo {
  propertyId: string
  from: PropertyType
  to: PropertyType
  createdAt: number
  expiresAt: number
  previousProperty: DatabaseProperty
  convertedProperty: DatabaseProperty
  /** Per changed row: the value before (present or absent) and the value written. */
  rows: Record<string, { before: { present: boolean; value: CellValue }; after: CellValue }>
}

interface Converted {
  value: CellValue
  failed: boolean
  overflow?: string
  unresolved?: number
}

interface CellContext {
  ids: ReadonlyMap<string, string>
  related?: ReadonlyMap<string, string>
  computed?: ReadonlyMap<string, CellValue>
}

interface Computed {
  plan: ConversionPlan
  property: DatabaseProperty | null
  values: Map<string, CellValue> | null
}

const fail = (): Converted => ({ value: null, failed: true })

function isKind(c: ConversionKind | ConversionRefusal): c is ConversionKind {
  return c === 'direct' || c === 'parse' || c === 'lossy'
}

/** The matrix. Every pair not listed here is refused as not offered. */
function classify(from: PropertyType, to: PropertyType): ConversionKind | ConversionRefusal {
  if (from === to) return 'not_offered'
  // A database always has exactly one title property, so no conversion can add another.
  if (to === 'title') return 'title_exists'
  if (FORBIDDEN_TARGETS.includes(to)) return 'forbidden'
  if (from === 'select' && to === 'relation') return 'forbidden'
  switch (`${from}>${to}`) {
    case 'number>text':
    case 'select>multi_select':
      return 'direct'
    case 'text>number':
    case 'text>date':
    case 'text>select':
      return 'parse'
    case 'number>select':
    case 'date>text':
    case 'relation>text':
    case 'formula>text':
      return 'lossy'
    default:
      return 'not_offered'
  }
}

function normalizeDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')
}

/** Plain decimals, with optional comma grouping of exactly three digits. */
function parseNumber(raw: string): number | null {
  const s = normalizeDigits(raw.trim())
  const plain = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, '') : s
  if (!/^-?\d+(\.\d+)?$/.test(plain)) return null
  const n = Number(plain)
  return Number.isFinite(n) ? n : null
}

/** Strict calendar day, YYYY-MM-DD. Locale day orders are not parsed here (DBS-183 rule 5 open). */
function parseIsoDay(raw: string): DateValue | null {
  const s = normalizeDigits(raw.trim())
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const stamp = Date.parse(s + 'T00:00:00Z')
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== s) return null
  return { start: s, hasTime: false }
}

function isDateValue(v: CellValue): v is DateValue {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && 'start' in v
}

/** A computed value frozen into plain text. Empty results become empty cells. */
function frozenText(v: CellValue): CellValue {
  if (v === null) return null
  if (typeof v === 'string') return v === '' ? null : v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (Array.isArray(v)) return v.length ? v.join(', ') : null
  if (isDateValue(v)) return v.end ? `${v.start}/${v.end}` : v.start
  return null
}

function convertCell(
  from: PropertyType,
  to: PropertyType,
  source: CellValue,
  ctx: CellContext,
): Converted {
  if (source === null) return { value: null, failed: false }
  switch (`${from}>${to}`) {
    case 'number>text':
      return typeof source === 'number' ? { value: String(source), failed: false } : fail()
    case 'select>multi_select':
      return typeof source === 'string' ? { value: [source], failed: false } : fail()
    case 'text>number': {
      if (typeof source !== 'string') return fail()
      if (!source.trim()) return { value: null, failed: false }
      const n = parseNumber(source)
      return n === null ? fail() : { value: n, failed: false }
    }
    case 'text>date': {
      if (typeof source !== 'string') return fail()
      if (!source.trim()) return { value: null, failed: false }
      const d = parseIsoDay(source)
      return d === null ? fail() : { value: d, failed: false }
    }
    case 'text>select': {
      if (typeof source !== 'string') return fail()
      const label = source.trim()
      if (!label) return { value: null, failed: false }
      if (label.length > OPTION_LABEL_MAX) return fail()
      const id = ctx.ids.get(label)
      return id === undefined
        ? { value: null, failed: false, overflow: label }
        : { value: id, failed: false }
    }
    case 'number>select': {
      if (typeof source !== 'number') return fail()
      const label = String(source)
      const id = ctx.ids.get(label)
      return id === undefined
        ? { value: null, failed: false, overflow: label }
        : { value: id, failed: false }
    }
    case 'date>text':
      if (!isDateValue(source)) return fail()
      return { value: frozenText(source), failed: false }
    case 'relation>text': {
      if (!Array.isArray(source)) return fail()
      let unresolved = 0
      const labels = relationTargets(source).map((id) => {
        const title = ctx.related?.get(id)
        if (title === undefined) {
          unresolved++
          return id
        }
        return title
      })
      return {
        value: labels.length ? labels.join(', ') : null,
        failed: false,
        unresolved,
      }
    }
    case 'formula>text':
      return { value: frozenText(source), failed: false }
    default:
      return fail()
  }
}

/** Distinct labels in first-seen order, which become the option list for a select target. */
function distinctLabels(rows: DatabaseRow[], from: PropertyType, propertyId: string): string[] {
  const seen = new Set<string>()
  for (const row of rows) {
    const v = row.values[propertyId] as CellValue | undefined
    if (from === 'text' && typeof v === 'string') {
      const label = v.trim()
      if (label && label.length <= OPTION_LABEL_MAX) seen.add(label)
    } else if (from === 'number' && typeof v === 'number') {
      seen.add(String(v))
    }
  }
  return [...seen]
}

function buildOptions(labels: string[]): { options: SelectOption[]; ids: Map<string, string> } {
  const options: SelectOption[] = []
  const ids = new Map<string, string>()
  for (const label of labels.slice(0, DATABASE_LIMITS.options)) {
    const id = `o${options.length + 1}`
    options.push({
      id,
      label,
      color: OPTION_COLORS[options.length % OPTION_COLORS.length] as string,
    })
    ids.set(label, id)
  }
  return { options, ids }
}

function staleClauseCount(state: DatabaseState, candidate: DatabaseProperty): number {
  let stale = 0
  const walk = (f: Filter): void => {
    if ('op' in f) {
      f.items.forEach(walk)
      return
    }
    if (f.propertyId !== candidate.id) return
    try {
      validateClause(candidate, f)
    } catch {
      stale++
    }
  }
  for (const view of state.views) walk(view.config.filter)
  return stale
}

function emptyPlan(
  propertyId: string,
  from: PropertyType,
  to: PropertyType,
  rowCount: number,
  refusal: ConversionRefusal | null,
  kind: ConversionKind | null,
): ConversionPlan {
  return {
    propertyId,
    from,
    to,
    kind,
    refusal,
    requiresConfirmation: kind === 'lossy',
    rowCount,
    changedRows: 0,
    failedRowIds: [],
    overflowValues: [],
    unresolvedTargets: 0,
    staleClauses: 0,
    samples: [],
  }
}

function computeConversion(
  state: DatabaseState,
  propertyId: string,
  to: PropertyType,
  options: ConversionOptions,
): Computed {
  const prop = activeProperty(state, propertyId)
  const from = prop.type
  const rowCount = state.rows.filter((r) => r.deletedAt === null).length
  const refused = (refusal: ConversionRefusal): Computed => ({
    plan: emptyPlan(propertyId, from, to, rowCount, refusal, null),
    property: null,
    values: null,
  })

  const kind = classify(from, to)
  if (!isKind(kind)) return refused(kind)
  if (from === 'relation' && !options.related) return refused('needs_related_titles')
  if (from === 'formula' && !options.computed) return refused('computed_values_required')

  let config: PropertyConfig = {}
  let ids = new Map<string, string>()
  if (to === 'select') {
    const built = buildOptions(distinctLabels(state.rows, from, propertyId))
    config = { options: built.options }
    ids = built.ids
  } else if (to === 'multi_select') {
    config = { options: structuredClone(prop.config.options ?? []) }
  }
  validatePropertyConfig(to, config)

  const candidate: DatabaseProperty = { ...structuredClone(prop), type: to, config }
  const stale = staleClauseCount(state, candidate)
  const plan = emptyPlan(propertyId, from, to, rowCount, null, kind)
  plan.staleClauses = stale
  if (stale > 0)
    return { plan: { ...plan, refusal: 'stale_clauses' }, property: null, values: null }

  const ctx: CellContext = { ids, related: options.related, computed: options.computed }
  const values = new Map<string, CellValue>()
  const overflow = new Set<string>()
  let unresolved = 0
  for (const row of state.rows) {
    const stored = (
      Object.prototype.hasOwnProperty.call(row.values, propertyId) ? row.values[propertyId] : null
    ) as CellValue
    const source: CellValue = from === 'formula' ? (options.computed?.get(row.id) ?? null) : stored
    let result = convertCell(from, to, source, ctx)
    if (result.value !== null) {
      try {
        validateCell(candidate, result.value)
      } catch {
        result = fail()
      }
    }
    if (result.failed) {
      plan.failedRowIds.push(row.id)
      result = { ...result, value: null }
    }
    if (result.overflow !== undefined) overflow.add(result.overflow)
    unresolved += result.unresolved ?? 0
    values.set(row.id, result.value)
    if (JSON.stringify(stored) !== JSON.stringify(result.value)) {
      plan.changedRows++
      if (plan.samples.length < CONVERSION_SAMPLE_SIZE)
        plan.samples.push({ rowId: row.id, before: stored, after: result.value })
    }
  }
  plan.overflowValues = [...overflow]
  // A value with no option is emptied, so the loss needs the same confirmation as a lossy kind.
  if (overflow.size > 0) plan.requiresConfirmation = true
  plan.unresolvedTargets = unresolved
  return { plan, property: candidate, values }
}

/** Plans a conversion without changing anything. Refusals come back in `refusal`, not thrown. */
export function planConversion(
  state: DatabaseState,
  propertyId: string,
  to: PropertyType,
  options: ConversionOptions = {},
): ConversionPlan {
  return computeConversion(state, propertyId, to, options).plan
}

/**
 * Applies a conversion to a copy of the state. Throws a DatabaseError with the refusal code when
 * the plan refuses, or when a lossy conversion is not confirmed. The returned state passes
 * validateDatabase, and the undo entry restores the previous property and cell values.
 */
export function convertProperty(
  state: DatabaseState,
  propertyId: string,
  to: PropertyType,
  input: ConversionOptions & { now: number; confirmLoss?: boolean },
): { state: DatabaseState; undo: ConversionUndo; plan: ConversionPlan } {
  dbAssert(
    Number.isSafeInteger(input.now) && input.now >= 0,
    'invalid_time',
    'Conversion time must be a nonnegative safe integer',
  )
  const { plan, property, values } = computeConversion(state, propertyId, to, input)
  if (plan.refusal) throw new DatabaseError(plan.refusal, CONVERSION_REFUSAL_MESSAGES[plan.refusal])
  if (plan.requiresConfirmation && input.confirmLoss !== true)
    throw new DatabaseError(
      'confirmation_required',
      CONVERSION_REFUSAL_MESSAGES.confirmation_required,
    )
  dbAssert(property && values, 'invalid_state', 'Conversion plan has no target')

  const previousProperty = structuredClone(activeProperty(state, propertyId))
  const next = structuredClone(state)
  const index = next.properties.findIndex((p) => p.id === propertyId)
  next.properties[index] = structuredClone(property)

  const rows: ConversionUndo['rows'] = {}
  for (const row of next.rows) {
    const after = values.get(row.id)
    if (after === undefined) continue
    const present = Object.prototype.hasOwnProperty.call(row.values, propertyId)
    const before = (present ? row.values[propertyId] : null) as CellValue
    if (!present && after === null) continue
    if (present && JSON.stringify(before) === JSON.stringify(after)) continue
    rows[row.id] = { before: { present, value: before }, after }
    row.values[propertyId] = structuredClone(after)
  }
  validateDatabase(next)

  return {
    state: next,
    undo: {
      propertyId,
      from: previousProperty.type,
      to,
      createdAt: input.now,
      expiresAt: input.now + CONVERSION_UNDO_MS,
      previousProperty,
      convertedProperty: structuredClone(property),
      rows,
    },
    plan,
  }
}

/**
 * Restores the property and the changed cells from an undo entry. Refuses after 30 days, and when
 * the property or any changed cell was edited after the conversion, so a later edit is never
 * overwritten. Also refuses when a view filter written since then would not validate against the
 * restored type.
 */
export function undoConversion(
  state: DatabaseState,
  undo: ConversionUndo,
  now: number,
): DatabaseState {
  dbAssert(now <= undo.expiresAt, 'undo_expired', CONVERSION_REFUSAL_MESSAGES.undo_expired)
  const pid = undo.propertyId
  const current = state.properties.find((p) => p.id === pid && p.deletedAt === null)
  dbAssert(
    current && JSON.stringify(current) === JSON.stringify(undo.convertedProperty),
    'undo_conflict',
    CONVERSION_REFUSAL_MESSAGES.undo_conflict,
  )
  for (const [rowId, entry] of Object.entries(undo.rows)) {
    const row = state.rows.find((r) => r.id === rowId)
    const value =
      row !== undefined && Object.prototype.hasOwnProperty.call(row.values, pid)
        ? row.values[pid]
        : null
    dbAssert(
      row !== undefined && JSON.stringify(value ?? null) === JSON.stringify(entry.after),
      'undo_conflict',
      CONVERSION_REFUSAL_MESSAGES.undo_conflict,
    )
  }

  const next = structuredClone(state)
  const index = next.properties.findIndex((p) => p.id === pid)
  next.properties[index] = structuredClone(undo.previousProperty)
  dbAssert(
    staleClauseCount(next, undo.previousProperty) === 0,
    'undo_conflict',
    CONVERSION_REFUSAL_MESSAGES.undo_conflict,
  )
  for (const [rowId, entry] of Object.entries(undo.rows)) {
    const row = next.rows.find((r) => r.id === rowId)
    if (!row) continue
    if (entry.before.present) row.values[pid] = structuredClone(entry.before.value)
    else delete row.values[pid]
  }
  validateDatabase(next)
  return next
}
