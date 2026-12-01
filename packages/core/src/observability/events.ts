/**
 * Event contract (spec 22/21 REL-2301, REL-2302, REL-2306).
 *
 * One registry for every event a feature records. An event has a dotted name,
 * a timestamp added by the recorder, and a small fixed set of typed fields.
 * The registry is the allowlist: a payload with a field the definition does not
 * declare is refused, so a new field cannot reach storage without appearing in
 * the contract (and, in turn, in the notice REL-102 shows the user).
 *
 * What an event never carries (REL-2302): user content, credentials, and any
 * value that identifies a person. The forbidden-key list is checked at
 * definition time and again at validation time, because a definition is code
 * and a payload is runtime data.
 */

/** A dotted name: `domain.action`, two to four segments, lowercase. */
export const EVENT_NAME_PATTERN = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){1,3}$/

/** An event carries at most this many fields. Small by rule, not by habit. */
export const MAX_EVENT_FIELDS = 8

/** A string field is a token, not a sentence. Longer values are content. */
export const MAX_EVENT_STRING_LENGTH = 80

/**
 * A string field may take at most this many distinct values across the whole
 * install (REL-2306). A field that exceeds it is a free-text field wearing a
 * string's type, and it is reported rather than stored.
 */
export const MAX_DISTINCT_VALUES_PER_FIELD = 50

export type EventFieldType = 'string' | 'enum' | 'count' | 'duration_ms' | 'boolean'

export interface EventFieldSpec {
  readonly type: EventFieldType
  /** For `enum`: the closed set of values. Required, and never empty. */
  readonly values?: readonly string[]
  /** For `string`: the maximum length, at most MAX_EVENT_STRING_LENGTH. */
  readonly maxLength?: number
}

export interface EventDefinition {
  readonly name: string
  readonly fields: Readonly<Record<string, EventFieldSpec>>
  /** One sentence for a person reading the registry: what this event means. */
  readonly note: string
}

export type EventPayload = Readonly<Record<string, string | number | boolean>>

export type EventProblemCode =
  | 'unknown_field'
  | 'missing_field'
  | 'bad_type'
  | 'too_long'
  | 'not_in_enum'
  | 'not_finite'
  | 'negative'
  | 'forbidden_field'
  | 'too_many_fields'
  | 'too_many_values'

export interface EventProblem {
  field: string
  code: EventProblemCode
  detail?: string
}

export interface EventValidation {
  ok: boolean
  problems: EventProblem[]
}

/**
 * Field names that carry content, a credential or an identifier of a person.
 * Matched on the whole name, case-insensitively, so `userEmail` and `email`
 * are both refused.
 */
export const FORBIDDEN_EVENT_KEYS: readonly string[] = [
  'email',
  'useremail',
  'username',
  'name',
  'displayname',
  'title',
  'text',
  'content',
  'body',
  'note',
  'notes',
  'front',
  'back',
  'answer',
  'prompt',
  'query',
  'search',
  'message',
  'stack',
  'url',
  'uri',
  'path',
  'filename',
  'ip',
  'token',
  'password',
  'secret',
  'apikey',
  'authorization',
  'cookie',
  'phone',
  'address',
]

const FIELD_NAME_PATTERN = /^[a-z][a-z0-9_]{0,39}$/

const isForbiddenKey = (key: string): boolean => {
  const normalized = key.toLowerCase().replace(/[_-]/g, '')
  return FORBIDDEN_EVENT_KEYS.some(
    (forbidden) => normalized === forbidden || normalized.endsWith(forbidden),
  )
}

const isFieldName = (key: string): boolean => FIELD_NAME_PATTERN.test(key)

/**
 * Define one event. Throws on a malformed name, a forbidden or malformed field,
 * an enum without values, or a string longer than the contract allows: a bad
 * definition is a programming error and must fail at import time, not at the
 * first write in production.
 */
export function defineEvent(
  name: string,
  fields: Readonly<Record<string, EventFieldSpec>>,
  note: string,
): EventDefinition {
  if (!EVENT_NAME_PATTERN.test(name)) {
    throw new Error(`Event name "${name}" is not a dotted lowercase name like "review.graded"`)
  }
  if (!note || note.trim().length < 8) {
    throw new Error(`Event "${name}" needs a note that says what it means`)
  }
  const keys = Object.keys(fields)
  if (keys.length > MAX_EVENT_FIELDS) {
    throw new Error(
      `Event "${name}" declares ${keys.length} fields; the limit is ${MAX_EVENT_FIELDS}`,
    )
  }
  for (const key of keys) {
    if (!isFieldName(key))
      throw new Error(`Event "${name}" field "${key}" is not a snake_case token`)
    if (isForbiddenKey(key)) {
      throw new Error(`Event "${name}" field "${key}" carries content or identity and is forbidden`)
    }
    const spec = fields[key]
    if (!spec) throw new Error(`Event "${name}" field "${key}" has no spec`)
    if (spec.type === 'enum') {
      if (!spec.values || spec.values.length === 0) {
        throw new Error(`Event "${name}" field "${key}" is an enum and needs its values`)
      }
      if (spec.values.length > MAX_DISTINCT_VALUES_PER_FIELD) {
        throw new Error(
          `Event "${name}" field "${key}" has ${spec.values.length} values; the limit is ${MAX_DISTINCT_VALUES_PER_FIELD}`,
        )
      }
      for (const v of spec.values) {
        if (!isFieldName(v)) throw new Error(`Event "${name}" enum value "${v}" is not a token`)
      }
    }
    if (
      spec.type === 'string' &&
      (spec.maxLength ?? MAX_EVENT_STRING_LENGTH) > MAX_EVENT_STRING_LENGTH
    ) {
      throw new Error(
        `Event "${name}" field "${key}" may be at most ${MAX_EVENT_STRING_LENGTH} characters`,
      )
    }
  }
  return Object.freeze({
    name,
    fields: Object.freeze({ ...fields }),
    note,
  })
}

const registry = new Map<string, EventDefinition>()

/**
 * Register a definition. Registering the same name twice with a different
 * shape is an error: two features must not disagree about one event's meaning.
 * Registering an identical definition again is a no-op, so a module can be
 * imported from two entry points.
 */
export function registerEvent(definition: EventDefinition): EventDefinition {
  const existing = registry.get(definition.name)
  if (existing) {
    const sameFields = JSON.stringify(existing.fields) === JSON.stringify(definition.fields)
    if (!sameFields) {
      throw new Error(`Event "${definition.name}" is already registered with a different shape`)
    }
    return existing
  }
  registry.set(definition.name, definition)
  return definition
}

/** Every registered definition, ordered by name, for docs and checks. */
export function registeredEvents(): EventDefinition[] {
  return [...registry.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** Look one definition up, or undefined when nothing registered it. */
export function eventDefinition(name: string): EventDefinition | undefined {
  return registry.get(name)
}

/** Drop the registry. Tests only; production code never calls this. */
export function resetEventRegistry(): void {
  registry.clear()
}

function checkField(
  name: string,
  spec: EventFieldSpec,
  value: string | number | boolean | undefined,
): EventProblem[] {
  if (value === undefined) return [{ field: name, code: 'missing_field' }]
  switch (spec.type) {
    case 'string': {
      if (typeof value !== 'string') return [{ field: name, code: 'bad_type', detail: 'string' }]
      if (value.length > (spec.maxLength ?? MAX_EVENT_STRING_LENGTH)) {
        return [{ field: name, code: 'too_long' }]
      }
      return []
    }
    case 'enum': {
      if (typeof value !== 'string') return [{ field: name, code: 'bad_type', detail: 'string' }]
      if (!(spec.values ?? []).includes(value)) return [{ field: name, code: 'not_in_enum' }]
      return []
    }
    case 'boolean': {
      if (typeof value !== 'boolean') return [{ field: name, code: 'bad_type', detail: 'boolean' }]
      return []
    }
    case 'count':
    case 'duration_ms': {
      if (typeof value !== 'number') return [{ field: name, code: 'bad_type', detail: 'number' }]
      if (!Number.isFinite(value)) return [{ field: name, code: 'not_finite' }]
      if (value < 0) return [{ field: name, code: 'negative' }]
      return []
    }
  }
}

/**
 * Validate a payload against its definition. The recorder calls this before
 * writing; a refused payload is dropped and reported, never stored partially.
 */
export function validateEventPayload(
  definition: EventDefinition,
  payload: EventPayload,
): EventValidation {
  const problems: EventProblem[] = []
  const keys = Object.keys(payload)
  if (keys.length > MAX_EVENT_FIELDS) problems.push({ field: '*', code: 'too_many_fields' })
  for (const key of keys) {
    if (isForbiddenKey(key)) {
      problems.push({ field: key, code: 'forbidden_field' })
      continue
    }
    const spec = definition.fields[key]
    if (!spec) {
      problems.push({ field: key, code: 'unknown_field' })
      continue
    }
    problems.push(...checkField(key, spec, payload[key]))
  }
  for (const [key, spec] of Object.entries(definition.fields)) {
    if (!(key in payload)) problems.push(...checkField(key, spec, undefined))
  }
  return { ok: problems.length === 0, problems }
}

/**
 * Check a string field's observed values against the bounded-distinct-values
 * rule (REL-2306). A field over the cap is content, and the caller should turn
 * it into an enum or drop it.
 */
export function checkDistinctValues(field: string, values: readonly string[]): EventProblem[] {
  const distinct = new Set(values)
  if (distinct.size <= MAX_DISTINCT_VALUES_PER_FIELD) return []
  return [
    {
      field,
      code: 'too_many_values',
      detail: `${distinct.size} distinct values, limit ${MAX_DISTINCT_VALUES_PER_FIELD}`,
    },
  ]
}
