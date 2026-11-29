/**
 * Typed properties for notes.
 *
 * A page already carries a free `properties` object. This module gives it
 * types, the way Obsidian properties work: each name has one type in a
 * workspace (text, number, checkbox, date, date and time, list, tags, link),
 * the panel edits values through that type, and the search can compare them
 * (`[rating>3]`, `[due<2026-12-01]`). The stored value stays plain JSON in
 * `page.properties`, so nothing about the page format changes and a property
 * with no declared type still shows, typed by what its value looks like.
 *
 * Everything here is pure and deterministic: no clock, no locale tables.
 */
import { isDailyDate } from '../pages/daily'

export const PROPERTY_TYPES = [
  'text',
  'number',
  'checkbox',
  'date',
  'datetime',
  'list',
  'tags',
  'link',
] as const
export type PropertyType = (typeof PROPERTY_TYPES)[number]

export function isPropertyType(value: unknown): value is PropertyType {
  return typeof value === 'string' && (PROPERTY_TYPES as readonly string[]).includes(value)
}

/** Longest property name we accept, and the longest text value. */
export const MAX_PROPERTY_NAME = 64
export const MAX_PROPERTY_TEXT = 10_000
/** List and tag values are capped so one note cannot grow without bound. */
export const MAX_LIST_ITEMS = 100
/** The most properties one note can hold through the panel. */
export const MAX_PROPERTIES_PER_NOTE = 100

/**
 * Names the app itself writes (daily notes, periodic notes, template roles).
 * The panel shows them read only so a click cannot break the note's identity.
 */
export const SYSTEM_PROPERTIES: readonly string[] = [
  'daily',
  'role',
  'period',
  'periodKey',
  'periodStart',
  'periodEnd',
]

/** Names that carry a fixed type whatever the workspace declares. */
export const BUILT_IN_TYPES: Readonly<Record<string, PropertyType>> = {
  tags: 'tags',
  aliases: 'list',
}

export function isSystemProperty(name: string): boolean {
  return SYSTEM_PROPERTIES.includes(name)
}

/** Property names match without case, so `Status` and `status` are one property. */
export function propertyKey(name: string): string {
  return name.normalize('NFC').trim().toLocaleLowerCase('en')
}

/** A reason a name or value was refused, stable for tests and for catalog keys. */
export type PropertyProblem =
  | 'name_empty'
  | 'name_long'
  | 'name_chars'
  | 'name_system'
  | 'bad_number'
  | 'bad_date'
  | 'bad_datetime'
  | 'bad_checkbox'
  | 'bad_link'
  | 'too_long'
  | 'too_many_items'
  | 'bad_list'

export type Checked<T> = { ok: true; value: T } | { ok: false; problem: PropertyProblem }

/** Cleans a property name for storage. Control characters and `[]:<>=!` are refused. */
export function cleanPropertyName(raw: string): Checked<string> {
  const trimmed = raw.normalize('NFC').trim()
  // Control characters are refused before spaces are collapsed (a newline is one).
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return { ok: false, problem: 'name_chars' }
  const name = trimmed.replace(/\s+/g, ' ')
  if (name.length === 0) return { ok: false, problem: 'name_empty' }
  if (name.length > MAX_PROPERTY_NAME) return { ok: false, problem: 'name_long' }
  if (/[[\]:<>=!"]/.test(name)) return { ok: false, problem: 'name_chars' }
  if (isSystemProperty(name)) return { ok: false, problem: 'name_system' }
  return { ok: true, value: name }
}

const DATETIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/

export function isDateTimeValue(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const m = DATETIME.exec(value)
  return m !== null && isDailyDate(m[1])
}

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i

/** Parses a number typed by a person. Arabic-Indic digits and a decimal comma are accepted. */
export function parseNumberInput(raw: string): number | null {
  const ascii = raw
    .trim()
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace('\u066b', '.')
    .replace(/,(?=\d{1,2}$)/, '.')
    .replace(/[_\s]/g, '')
  if (!NUMBER.test(ascii)) return null
  const n = Number(ascii)
  return Number.isFinite(n) ? n : null
}

/** Splits a typed list on commas and newlines, trims, drops empties and repeats. */
export function parseListInput(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(/[,\n،]/)) {
    const v = part.trim()
    if (v && !seen.has(v)) {
      seen.add(v)
      out.push(v)
    }
  }
  return out
}

const LINK = /^(https?:\/\/[^\s]+|mailto:[^\s]+|\[\[[^\]\n]+\]\])$/i

/**
 * Turns what the panel (or an import) hands over into the stored value for a
 * type. Strings are parsed, values already of the right JSON type pass
 * through. A value that does not fit returns a problem instead of being
 * silently changed, so a typo never overwrites a good value.
 */
export function coercePropertyValue(type: PropertyType, input: unknown): Checked<unknown> {
  switch (type) {
    case 'text': {
      const s =
        typeof input === 'string'
          ? input
          : input === null || input === undefined
            ? ''
            : String(input)
      if (s.length > MAX_PROPERTY_TEXT) return { ok: false, problem: 'too_long' }
      return { ok: true, value: s }
    }
    case 'number': {
      if (typeof input === 'number') {
        return Number.isFinite(input)
          ? { ok: true, value: input }
          : { ok: false, problem: 'bad_number' }
      }
      if (typeof input === 'string') {
        const n = parseNumberInput(input)
        return n === null ? { ok: false, problem: 'bad_number' } : { ok: true, value: n }
      }
      return { ok: false, problem: 'bad_number' }
    }
    case 'checkbox': {
      if (typeof input === 'boolean') return { ok: true, value: input }
      if (typeof input === 'string') {
        const v = input.trim().toLocaleLowerCase('en')
        if (['true', 'yes', 'on', '1', 'checked'].includes(v)) return { ok: true, value: true }
        if (['false', 'no', 'off', '0', 'unchecked', ''].includes(v))
          return { ok: true, value: false }
      }
      return { ok: false, problem: 'bad_checkbox' }
    }
    case 'date': {
      if (typeof input === 'string' && isDailyDate(input.trim()))
        return { ok: true, value: input.trim() }
      return { ok: false, problem: 'bad_date' }
    }
    case 'datetime': {
      if (typeof input === 'string' && isDateTimeValue(input.trim()))
        return { ok: true, value: input.trim() }
      return { ok: false, problem: 'bad_datetime' }
    }
    case 'list':
    case 'tags': {
      let items: string[]
      if (Array.isArray(input)) {
        if (input.some((v) => typeof v !== 'string' && typeof v !== 'number'))
          return { ok: false, problem: 'bad_list' }
        items = input.map((v) => String(v).trim()).filter((v) => v.length > 0)
        items = [...new Set(items)]
      } else if (typeof input === 'string') items = parseListInput(input)
      else if (input === null || input === undefined) items = []
      else return { ok: false, problem: 'bad_list' }
      if (type === 'tags')
        items = items.map((v) => v.replace(/^#+/, '')).filter((v) => v.length > 0)
      if (items.length > MAX_LIST_ITEMS) return { ok: false, problem: 'too_many_items' }
      if (items.some((v) => v.length > MAX_PROPERTY_NAME * 2))
        return { ok: false, problem: 'too_long' }
      return { ok: true, value: items }
    }
    case 'link': {
      if (typeof input !== 'string') return { ok: false, problem: 'bad_link' }
      const v = input.trim()
      if (v === '') return { ok: true, value: '' }
      return LINK.test(v) ? { ok: true, value: v } : { ok: false, problem: 'bad_link' }
    }
  }
}

/** Guesses the type of a stored value when the workspace declares none. */
export function inferPropertyType(name: string, value: unknown): PropertyType {
  const builtIn = BUILT_IN_TYPES[name]
  if (builtIn) return builtIn
  if (typeof value === 'boolean') return 'checkbox'
  if (typeof value === 'number') return 'number'
  if (Array.isArray(value)) return 'list'
  if (typeof value === 'string') {
    if (isDailyDate(value)) return 'date'
    if (isDateTimeValue(value)) return 'datetime'
    if (LINK.test(value)) return 'link'
  }
  return 'text'
}

/** True when a stored value is a valid value of the type. */
export function valueFitsType(type: PropertyType, value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (type === 'text') return typeof value === 'string'
  const r = coercePropertyValue(type, value)
  // A string for a typed property only fits when it is already in stored form.
  if (!r.ok) return false
  if (type === 'list' || type === 'tags') return Array.isArray(value)
  return typeof value === typeof r.value
}

/** One declared property of a workspace. */
export interface PropertyDef {
  name: string
  type: PropertyType
}

/** The type used for a name: built in first, then the declaration, then inference. */
export function effectiveType(
  name: string,
  value: unknown,
  defs: readonly PropertyDef[] = [],
): PropertyType {
  const builtIn = BUILT_IN_TYPES[name]
  if (builtIn) return builtIn
  const key = propertyKey(name)
  const def = defs.find((d) => propertyKey(d.name) === key)
  return def ? def.type : inferPropertyType(name, value)
}

/** A row of the properties panel. */
export interface PropertyRow {
  name: string
  type: PropertyType
  value: unknown
  /** The workspace declared this name. */
  declared: boolean
  /** The app wrote this one, so it shows read only. */
  system: boolean
  /** The stored value does not fit the declared type (shown with a warning). */
  mismatch: boolean
}

/**
 * Rows for the panel, in a stable order: names that start the note's
 * identity first (tags, aliases), then the rest by name. Each row says which
 * type the value is edited as and whether the stored value fits it.
 */
export function describeProperties(
  properties: Record<string, unknown>,
  defs: readonly PropertyDef[] = [],
): PropertyRow[] {
  const rows: PropertyRow[] = []
  for (const [name, value] of Object.entries(properties)) {
    const key = propertyKey(name)
    const declared = defs.some((d) => propertyKey(d.name) === key) || name in BUILT_IN_TYPES
    const type = effectiveType(name, value, defs)
    rows.push({
      name,
      type,
      value,
      declared,
      system: isSystemProperty(name),
      mismatch: !valueFitsType(type, value),
    })
  }
  const rank = (n: string) => (n === 'tags' ? 0 : n === 'aliases' ? 1 : 2)
  rows.sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name))
  return rows
}

/**
 * Sets one property and returns the new properties object. The name keeps the
 * spelling of an existing property that differs only by case. Setting a value
 * of `undefined` removes the property. System names are never written here.
 */
export function setProperty(
  properties: Record<string, unknown>,
  rawName: string,
  type: PropertyType,
  input: unknown,
): Checked<Record<string, unknown>> {
  const name = cleanPropertyName(rawName)
  if (!name.ok) return name
  const key = propertyKey(name.value)
  const existing = Object.keys(properties).find((n) => propertyKey(n) === key)
  const target = existing ?? name.value
  if (isSystemProperty(target)) return { ok: false, problem: 'name_system' }
  const builtIn = BUILT_IN_TYPES[target]
  const value = coercePropertyValue(builtIn ?? type, input)
  if (!value.ok) return value
  if (!existing && Object.keys(properties).length >= MAX_PROPERTIES_PER_NOTE)
    return { ok: false, problem: 'too_many_items' }
  return { ok: true, value: { ...properties, [target]: value.value } }
}

/** Removes a property (case insensitive). System properties stay. */
export function removeProperty(
  properties: Record<string, unknown>,
  rawName: string,
): Record<string, unknown> {
  const key = propertyKey(rawName)
  const out: Record<string, unknown> = {}
  for (const [n, v] of Object.entries(properties)) {
    if (propertyKey(n) === key && !isSystemProperty(n)) continue
    out[n] = v
  }
  return out
}

/** Renames a property, keeping its value. Refuses a name that already exists. */
export function renameProperty(
  properties: Record<string, unknown>,
  from: string,
  rawTo: string,
): Checked<Record<string, unknown>> {
  const to = cleanPropertyName(rawTo)
  if (!to.ok) return to
  const fromKey = propertyKey(from)
  const source = Object.keys(properties).find((n) => propertyKey(n) === fromKey)
  if (!source || isSystemProperty(source)) return { ok: false, problem: 'name_system' }
  const toKey = propertyKey(to.value)
  if (toKey !== fromKey && Object.keys(properties).some((n) => propertyKey(n) === toKey))
    return { ok: false, problem: 'name_chars' }
  const out: Record<string, unknown> = {}
  for (const [n, v] of Object.entries(properties)) out[n === source ? to.value : n] = v
  return { ok: true, value: out }
}

/** Short text for a value, used in lists, the search results and the panel summary. */
export function formatPropertyValue(type: PropertyType, value: unknown): string {
  if (value === null || value === undefined) return ''
  if (type === 'checkbox') return value === true ? 'true' : 'false'
  if (type === 'list' || type === 'tags') {
    return Array.isArray(value)
      ? value.map((v) => (type === 'tags' ? `#${v}` : String(v))).join(', ')
      : String(value)
  }
  if (type === 'datetime' && typeof value === 'string') return value.replace('T', ' ')
  return String(value)
}

// ---------------------------------------------------------------------------
// Property search
// ---------------------------------------------------------------------------

/** Comparison in a clause. `:` means contains for text and lists, equal otherwise. */
export const PROPERTY_OPERATORS = [':', '=', '!=', '>', '>=', '<', '<='] as const
export type PropertyOperator = (typeof PROPERTY_OPERATORS)[number]

/** One `[name op value]` clause. `value` is null for an existence check `[name]`. */
export interface PropertyClause {
  name: string
  op: PropertyOperator | 'exists'
  value: string | null
  /** A leading `-` negates the clause: `-[status:done]`. */
  negate: boolean
}

/** Parses the text between the brackets. Returns null when it is not a clause. */
export function parsePropertyClause(inner: string, negate = false): PropertyClause | null {
  const text = inner.trim()
  if (text.length === 0) return null
  const m = /^([^:=!<>]+?)\s*(!=|>=|<=|:|=|>|<)\s*([\s\S]*)$/.exec(text)
  if (!m) {
    const name = /[:=!<>[\]]/.test(text) ? null : cleanQueryName(text)
    return name ? { name, op: 'exists', value: null, negate } : null
  }
  const name = cleanQueryName(m[1])
  if (!name) return null
  let value = m[3].trim()
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1)
  return { name, op: m[2] as PropertyOperator, value, negate }
}

function cleanQueryName(raw: string): string | null {
  const n = raw.normalize('NFC').trim().replace(/\s+/g, ' ')
  return n.length > 0 && n.length <= MAX_PROPERTY_NAME ? n : null
}

function lookup(
  properties: Record<string, unknown>,
  name: string,
): { found: boolean; value: unknown; name: string } {
  const key = propertyKey(name)
  for (const [n, v] of Object.entries(properties))
    if (propertyKey(n) === key) return { found: true, value: v, name: n }
  return { found: false, value: undefined, name }
}

function isEmptyValue(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  )
}

function compare(type: PropertyType, stored: unknown, wanted: string): number | null {
  if (type === 'number') {
    const a = typeof stored === 'number' ? stored : parseNumberInput(String(stored))
    const b = parseNumberInput(wanted)
    return a === null || b === null ? null : Math.sign(a - b)
  }
  if (type === 'date' || type === 'datetime') {
    // ISO strings of one shape compare as text. A date against a date and time
    // compares by the date part, so `[due<2026-12-01]` works on both types.
    const a = String(stored)
    const b = wanted.trim()
    if (!isDailyDate(b.slice(0, 10))) return null
    const cut = b.length === 10 ? a.slice(0, 10) : a
    return cut < b ? -1 : cut > b ? 1 : 0
  }
  if (type === 'checkbox') return null
  const a = String(stored).normalize('NFC').toLocaleLowerCase('en')
  const b = wanted.normalize('NFC').toLocaleLowerCase('en')
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * Tests one clause against a note's properties. A clause on a missing
 * property is false (and a negated one is true), except `!=`, which also
 * matches a missing property, as "not equal to" reads in plain language.
 */
export function matchPropertyClause(
  properties: Record<string, unknown>,
  clause: PropertyClause,
  defs: readonly PropertyDef[] = [],
): boolean {
  const hit = lookup(properties, clause.name)
  let result: boolean
  if (clause.op === 'exists') result = hit.found && !isEmptyValue(hit.value)
  else if (!hit.found) result = clause.op === '!='
  else {
    const type = effectiveType(hit.name, hit.value, defs)
    const wanted = clause.value ?? ''
    const stored = hit.value
    if (clause.op === ':' || clause.op === '=' || clause.op === '!=') {
      let eq: boolean
      if (Array.isArray(stored)) {
        const w = wanted.replace(/^#+/, '').normalize('NFC').toLocaleLowerCase('en')
        const items = stored.map((v) => String(v).normalize('NFC').toLocaleLowerCase('en'))
        eq =
          clause.op === ':'
            ? items.some((v) => v === w || (type === 'tags' && v.startsWith(w + '/')))
            : items.includes(w)
      } else if (type === 'checkbox') {
        const c = coercePropertyValue('checkbox', wanted)
        eq = c.ok && c.value === stored
      } else if (clause.op === ':' && type === 'text') {
        eq = String(stored)
          .normalize('NFC')
          .toLocaleLowerCase('en')
          .includes(wanted.normalize('NFC').toLocaleLowerCase('en'))
      } else {
        eq = compare(type, stored, wanted) === 0
      }
      result = clause.op === '!=' ? !eq : eq
    } else {
      const c = compare(type, stored, wanted)
      if (c === null) result = false
      else if (clause.op === '>') result = c > 0
      else if (clause.op === '>=') result = c >= 0
      else if (clause.op === '<') result = c < 0
      else result = c <= 0
    }
  }
  return clause.negate ? !result : result
}

/** All clauses must match (AND), the way search terms combine everywhere else. */
export function matchPropertyClauses(
  properties: Record<string, unknown>,
  clauses: readonly PropertyClause[],
  defs: readonly PropertyDef[] = [],
): boolean {
  return clauses.every((c) => matchPropertyClause(properties, c, defs))
}

/**
 * Counts how many notes use each property name, with the types seen. Feeds
 * the property list in the panel ("add property" suggestions) and the search
 * helper. Case differences fold into the most common spelling.
 */
export interface PropertyUsage {
  name: string
  count: number
  types: PropertyType[]
}
export function propertyUsage(
  allProperties: readonly Record<string, unknown>[],
  defs: readonly PropertyDef[] = [],
): PropertyUsage[] {
  const by = new Map<
    string,
    { spellings: Map<string, number>; count: number; types: Set<PropertyType> }
  >()
  for (const props of allProperties) {
    for (const [name, value] of Object.entries(props)) {
      if (isSystemProperty(name)) continue
      const key = propertyKey(name)
      let e = by.get(key)
      if (!e) by.set(key, (e = { spellings: new Map(), count: 0, types: new Set() }))
      e.count += 1
      e.spellings.set(name, (e.spellings.get(name) ?? 0) + 1)
      e.types.add(effectiveType(name, value, defs))
    }
  }
  const out: PropertyUsage[] = []
  for (const e of by.values()) {
    const name = [...e.spellings.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0][0]
    out.push({ name, count: e.count, types: [...e.types].sort() })
  }
  return out.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}
