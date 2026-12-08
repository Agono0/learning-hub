/**
 * Required properties and per-property validation rules (DBS-464, DBS-466).
 *
 * Databases are drafts-first: the grid saves an incomplete row and marks it, while forms and the
 * API reject it. One evaluator serves every write path, so the split is a policy at the edge, not
 * a second set of checks. Rules never run on an empty cell: emptiness is what `required` reports.
 */
import {
  DATABASE_LIMITS,
  DatabaseError,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DateValue,
  type FilterGroup,
  type FilterOperator,
  type PropertyType,
  type ValidationRule,
  type ValidationRuleKind,
} from './types'
import { propertySpec } from './properties'
import { isEmptyValue, operatorsFor } from './operators'
import { uniqueConflict } from './uniqueness'

export interface RuleViolation {
  propertyId: string
  kind: ValidationRuleKind
  message: string
}

const DEFAULT_MESSAGES: Record<ValidationRuleKind, string> = {
  min_length: 'Too short',
  max_length: 'Too long',
  pattern: 'Does not match the required format',
  min: 'Below the minimum',
  max: 'Above the maximum',
  earliest: 'Before the earliest allowed date',
  latest: 'After the latest allowed date',
  domain: 'That domain is not allowed',
}

/** Rule kinds each property type accepts (DBS-466 rule 1). */
const KINDS_BY_TYPE: Partial<Record<PropertyType, readonly ValidationRuleKind[]>> = {
  title: ['min_length', 'max_length', 'pattern', 'domain'],
  text: ['min_length', 'max_length', 'pattern', 'domain'],
  number: ['min', 'max'],
  date: ['earliest', 'latest'],
}

/** The title is always required and a computed property never is (DBS-464 rules 1 and 5). */
export function isRequired(property: DatabaseProperty): boolean {
  if (property.type === 'title') return true
  if (propertySpec(property.type).computed) return false
  return property.config.required === true
}

/** Rejects a required flag on a computed property and rules a type does not take. */
export function validateRuleConfig(property: DatabaseProperty): void {
  if (property.type === 'title') return
  if (property.config.required === true && propertySpec(property.type).computed)
    throw new DatabaseError('invalid_config', 'Computed properties cannot be required')
  const rules = property.config.rules ?? []
  if (!rules.length) return
  if (rules.length > DATABASE_LIMITS.rulesPerProperty)
    throw new DatabaseError('invalid_config', 'Too many validation rules on one property')
  const allowed = KINDS_BY_TYPE[property.type] ?? []
  for (const rule of rules) {
    if (!allowed.includes(rule.kind))
      throw new DatabaseError(
        'invalid_config',
        `A ${property.type} property cannot use ${rule.kind}`,
      )
    if (rule.kind === 'pattern') {
      const pattern = String(rule.value)
      if (pattern.length > DATABASE_LIMITS.rulePatternChars)
        throw new DatabaseError('invalid_config', 'That pattern is too long to evaluate safely')
      try {
        new RegExp(pattern)
      } catch {
        throw new DatabaseError('invalid_config', 'That pattern is not a valid regular expression')
      }
    }
  }
}

/** The author's message for a rule, falling back to English, then to a built-in (DBS-466 rule 3). */
export function ruleMessage(rule: ValidationRule, locale = 'en'): string {
  const messages = rule.messages ?? {}
  return messages[locale] ?? messages.en ?? DEFAULT_MESSAGES[rule.kind]
}

function textOf(value: CellValue): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return ''
  return String(value)
}

function numberOf(value: CellValue): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

/** The ISO day a date cell starts on, or null when it holds no date. */
export function cellDay(value: CellValue): string | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const start = (value as DateValue).start
    return typeof start === 'string' && start ? start.slice(0, 10) : null
  }
  if (typeof value === 'string' && value.length >= 10) return value.slice(0, 10)
  return null
}

function hostOf(value: CellValue): string {
  const text = textOf(value).trim()
  if (!text) return ''
  try {
    return new URL(text.includes('://') ? text : `https://${text}`).hostname.toLowerCase()
  } catch {
    return ''
  }
}

/**
 * Runs a property's rules against one cell value. Returns every violation in rule order; an
 * empty cell yields none. A value longer than the input cap is refused rather than scanned.
 */
export function validateRules(
  property: DatabaseProperty,
  value: CellValue,
  locale = 'en',
): RuleViolation[] {
  const rules = property.config.rules ?? []
  if (!rules.length || isEmptyValue(property, value)) return []
  const text = textOf(value)
  if (text.length > DATABASE_LIMITS.ruleInputChars)
    throw new DatabaseError('rule_too_large', 'That value is too long to validate')
  const violations: RuleViolation[] = []
  const fail = (rule: ValidationRule) =>
    violations.push({
      propertyId: property.id,
      kind: rule.kind,
      message: ruleMessage(rule, locale),
    })
  for (const rule of rules) {
    switch (rule.kind) {
      case 'min_length':
        if (text.length < Number(rule.value)) fail(rule)
        break
      case 'max_length':
        if (text.length > Number(rule.value)) fail(rule)
        break
      case 'pattern':
        if (!new RegExp(String(rule.value)).test(text)) fail(rule)
        break
      case 'min': {
        const n = numberOf(value)
        if (n !== null && n < Number(rule.value)) fail(rule)
        break
      }
      case 'max': {
        const n = numberOf(value)
        if (n !== null && n > Number(rule.value)) fail(rule)
        break
      }
      case 'earliest': {
        const day = cellDay(value)
        if (day && day < String(rule.value).slice(0, 10)) fail(rule)
        break
      }
      case 'latest': {
        const day = cellDay(value)
        if (day && day > String(rule.value).slice(0, 10)) fail(rule)
        break
      }
      case 'domain': {
        const host = hostOf(value)
        const allowed = String(rule.value).toLowerCase().replace(/^\./, '')
        if (host && host !== allowed && !host.endsWith(`.${allowed}`)) fail(rule)
        break
      }
    }
  }
  return violations
}

/** Property ids a row leaves empty that the database requires, in property order. */
export function missingRequired(
  properties: readonly DatabaseProperty[],
  row: DatabaseRow,
): string[] {
  return properties
    .filter((p) => p.deletedAt === null && isRequired(p))
    .filter((p) => {
      const value = p.type === 'title' ? row.title : (row.values[p.id] ?? null)
      return isEmptyValue(p, value)
    })
    .map((p) => p.id)
}

/**
 * Which surface is writing a row (DBS-464 rule 1): the grid drafts, so it saves an incomplete row
 * and marks it, while forms and the API commit and reject it. One evaluator serves every path, so
 * the difference is a policy at the edge and never a second set of checks.
 */
export type WriteSurface = 'draft' | 'commit'

/**
 * Enforces `required` and the per-property rules for a commit surface and does nothing on a draft
 * one. The first offending property is the one reported, in property order, so the message a
 * caller sees is stable and names the field to fix.
 */
export function assertRowValid(
  properties: readonly DatabaseProperty[],
  row: DatabaseRow,
  surface: WriteSurface = 'draft',
  rows: readonly DatabaseRow[] = [],
): void {
  if (surface === 'draft') return
  const missing = missingRequired(properties, row)
  if (missing.length > 0) {
    const property = properties.find((p) => p.id === missing[0])
    throw new DatabaseError('required_missing', `"${property?.name ?? 'A property'}" is required`)
  }
  for (const property of properties) {
    if (property.deletedAt !== null) continue
    const value = property.type === 'title' ? row.title : (row.values[property.id] ?? null)
    const violations = validateRules(property, value)
    if (violations.length > 0) throw new DatabaseError('rule_violation', violations[0]!.message)
  }
  assertRowUnique(properties, rows, row)
}

/**
 * The uniqueness constraint alone (DBS-465 rule 3), for the surfaces that write rows without going
 * through {@link assertRowValid}: a batched grid commit writes many rows in one transaction and has
 * no draft-or-commit surface of its own, but a silent duplicate still corrupts identity, so it runs
 * this per touched row against the rows as they stand at the end of that transaction.
 */
export function assertRowUnique(
  properties: readonly DatabaseProperty[],
  rows: readonly DatabaseRow[],
  row: DatabaseRow,
): void {
  for (const property of properties) {
    if (property.deletedAt !== null || property.config.unique !== true) continue
    const conflict = uniqueConflict(
      properties,
      rows,
      property.id,
      row.values[property.id] ?? null,
      row.id,
    )
    if (conflict)
      throw new DatabaseError(
        'duplicate_value',
        `"${property.name}" already holds this value in row ${conflict.id}`,
      )
  }
}

/** True when a row has at least one empty required cell; the grid marks these (DBS-464 rule 2). */
export function isIncomplete(properties: readonly DatabaseProperty[], row: DatabaseRow): boolean {
  return missingRequired(properties, row).length > 0
}

function emptyOperator(property: DatabaseProperty): FilterOperator {
  return operatorsFor(property.type).find((id) => id.endsWith('.is_empty')) ?? 'formula.is_empty'
}

/**
 * The built-in "missing required values" preset (DBS-464 rule 3): every required property is
 * empty. Null when nothing is required, so the caller shows no chip instead of a filter that
 * would silently match everything.
 */
export function missingRequiredFilter(properties: readonly DatabaseProperty[]): FilterGroup | null {
  const required = properties.filter((p) => p.deletedAt === null && isRequired(p))
  if (!required.length) return null
  return {
    op: 'and',
    items: required.map((p) => ({ propertyId: p.id, operator: emptyOperator(p) })),
  }
}
