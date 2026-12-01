/**
 * Graph filter model, groups and colors (spec 05.22 KNW-360 and KNW-361).
 *
 * A filter is a flat list of conditions on nodes; it decides which nodes and
 * edges are drawn. Fields: title, tag, space, kind, created, updated, link
 * count and property. Operators are fixed per field: text has contains and
 * equals, dates have before, after and within last, numbers have at least
 * and at most. Conditions combine with all or any, one choice per filter, no
 * nesting. A filter holds at most 12 conditions; an empty filter matches
 * everything within the graph's node cap.
 *
 * Groups color nodes by rules: a group is a rule (the same condition model)
 * plus one of ten named colors; the first matching group in the list wins,
 * at most ten groups, and the legend counts nodes per group. Color is never
 * the only cue: every color carries a letter code.
 *
 * Text conditions normalize Arabic the way search does (ARB-001), so a
 * filter on "تعليم" matches "التعليم".
 *
 * Pure: the clock is injected as `now` (ms), no storage, no locale.
 */
import { normalizeForSearch } from '../i18n/normalize'

export const FILTER_CONDITION_CAP = 12
export const GRAPH_GROUP_CAP = 10

export type FilterField =
  'title' | 'tag' | 'space' | 'kind' | 'created' | 'updated' | 'linkCount' | 'property'

export type TextOperator = 'contains' | 'equals'
export type DateOperator = 'before' | 'after' | 'withinLast'
export type NumberOperator = 'atLeast' | 'atMost'
export type FilterOperator = TextOperator | DateOperator | NumberOperator

export interface FilterCondition {
  field: FilterField
  operator: FilterOperator
  /**
   * Text: the needle. Dates: an ISO day or time for before/after, or a
   * duration like `24h`, `7d`, `30d`, `365d` for withinLast. Numbers: a
   * numeric string.
   */
  value: string
  /** Required when field is `property`: which page property is read. */
  propertyKey?: string
}

export interface GraphFilter {
  combine: 'all' | 'any'
  conditions: FilterCondition[]
}

/** The node facts conditions read. Built by the db layer, never by the client. */
export interface GraphNodeFacts {
  id: string
  title: string
  /** Links in plus links out, after collapsing. */
  degree: number
  tags: string[]
  /** ISO strings, or null when the page has no stored time. */
  createdAt: string | null
  updatedAt: string | null
  space?: string | null
  kind?: string | null
  properties?: Record<string, unknown>
}

export interface FilterError {
  /** Index of the offending condition, or -1 for the filter itself. */
  condition: number
  reason:
    | 'too-many-conditions'
    | 'bad-combine'
    | 'bad-field'
    | 'bad-operator'
    | 'empty-value'
    | 'bad-duration'
    | 'bad-date'
    | 'bad-number'
    | 'missing-property-key'
}

export type FilterValidation =
  { ok: true; filter: GraphFilter } | { ok: false; errors: FilterError[] }

const TEXT_FIELDS: readonly FilterField[] = ['title', 'tag', 'space', 'kind']
const DATE_FIELDS: readonly FilterField[] = ['created', 'updated']
const NUMBER_FIELDS: readonly FilterField[] = ['linkCount']
const ALL_FIELDS: readonly FilterField[] = [
  ...TEXT_FIELDS,
  ...DATE_FIELDS,
  ...NUMBER_FIELDS,
  'property',
]

const DURATION_RE = /^(\d+)([hd])$/

/** Parses `24h` or `7d` into milliseconds; null when the shape is wrong. */
export function parseDurationMs(value: string): number | null {
  const m = DURATION_RE.exec(value.trim())
  if (!m) return null
  const n = Number(m[1])
  if (!Number.isFinite(n) || n < 0) return null
  return m[2] === 'h' ? n * 3_600_000 : n * 86_400_000
}

function operatorValid(
  field: FilterField,
  operator: FilterOperator,
  propertyValue?: unknown,
): boolean {
  if (TEXT_FIELDS.includes(field)) return operator === 'contains' || operator === 'equals'
  if (DATE_FIELDS.includes(field))
    return operator === 'before' || operator === 'after' || operator === 'withinLast'
  if (NUMBER_FIELDS.includes(field)) return operator === 'atLeast' || operator === 'atMost'
  // property: operator follows the stored value's type.
  if (typeof propertyValue === 'number') return operator === 'atLeast' || operator === 'atMost'
  if (typeof propertyValue === 'string' && !Number.isNaN(Date.parse(propertyValue))) {
    return (
      operator === 'before' ||
      operator === 'after' ||
      operator === 'withinLast' ||
      operator === 'contains' ||
      operator === 'equals'
    )
  }
  return operator === 'contains' || operator === 'equals'
}

/** Validates an untrusted filter body. Every problem is listed, not just the first. */
export function validateFilter(raw: unknown): FilterValidation {
  const errors: FilterError[] = []
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, errors: [{ condition: -1, reason: 'bad-field' }] }
  }
  const body = raw as Record<string, unknown>
  const combine = body.combine ?? 'all'
  if (combine !== 'all' && combine !== 'any') errors.push({ condition: -1, reason: 'bad-combine' })
  const rawConditions = Array.isArray(body.conditions) ? body.conditions : []
  if (rawConditions.length > FILTER_CONDITION_CAP) {
    errors.push({ condition: -1, reason: 'too-many-conditions' })
  }
  const conditions: FilterCondition[] = []
  rawConditions.forEach((entry, index) => {
    const c = entry as Record<string, unknown>
    const field = c?.field as FilterField
    const operator = c?.operator as FilterOperator
    const value = typeof c?.value === 'string' ? c.value : ''
    if (!ALL_FIELDS.includes(field)) {
      errors.push({ condition: index, reason: 'bad-field' })
      return
    }
    if (
      field === 'property' &&
      (typeof c?.propertyKey !== 'string' || c.propertyKey.trim() === '')
    ) {
      errors.push({ condition: index, reason: 'missing-property-key' })
      return
    }
    if (value.trim() === '') {
      errors.push({ condition: index, reason: 'empty-value' })
      return
    }
    if (!operatorValid(field, operator)) {
      errors.push({ condition: index, reason: 'bad-operator' })
      return
    }
    if (
      (field === 'created' || field === 'updated') &&
      operator !== 'withinLast' &&
      Number.isNaN(Date.parse(value))
    ) {
      errors.push({ condition: index, reason: 'bad-date' })
      return
    }
    if (operator === 'withinLast' && parseDurationMs(value) === null) {
      errors.push({ condition: index, reason: 'bad-duration' })
      return
    }
    if (
      (operator === 'atLeast' || operator === 'atMost') &&
      field !== 'property' &&
      !Number.isFinite(Number(value))
    ) {
      errors.push({ condition: index, reason: 'bad-number' })
      return
    }
    conditions.push({
      field,
      operator,
      value: value.trim(),
      propertyKey: c?.propertyKey as string | undefined,
    })
  })
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, filter: { combine: combine as 'all' | 'any', conditions } }
}

function matchText(actual: string | null | undefined, cond: FilterCondition): boolean {
  if (actual === null || actual === undefined) return false
  const hay = normalizeForSearch(actual)
  const needle = normalizeForSearch(cond.value)
  return cond.operator === 'equals' ? hay === needle : hay.includes(needle)
}

function matchDate(actual: string | null, cond: FilterCondition, now: number): boolean {
  if (!actual) return false
  const t = Date.parse(actual)
  if (Number.isNaN(t)) return false
  if (cond.operator === 'withinLast') {
    const span = parseDurationMs(cond.value)
    return span !== null && now - t <= span && t <= now
  }
  const bound = Date.parse(cond.value)
  if (Number.isNaN(bound)) return false
  return cond.operator === 'before' ? t < bound : t > bound
}

function matchNumber(actual: number, cond: FilterCondition): boolean {
  const bound = Number(cond.value)
  if (!Number.isFinite(bound)) return false
  return cond.operator === 'atLeast' ? actual >= bound : actual <= bound
}

/** True when the node passes one condition. Missing facts never match. */
export function matchCondition(facts: GraphNodeFacts, cond: FilterCondition, now: number): boolean {
  switch (cond.field) {
    case 'title':
      return matchText(facts.title, cond)
    case 'tag':
      return cond.operator === 'equals'
        ? facts.tags.some((t) => matchText(t, { ...cond, operator: 'equals' }))
        : facts.tags.some((t) => matchText(t, cond))
    case 'space':
      return matchText(facts.space, cond)
    case 'kind':
      return matchText(facts.kind, cond)
    case 'created':
      return matchDate(facts.createdAt, cond, now)
    case 'updated':
      return matchDate(facts.updatedAt, cond, now)
    case 'linkCount':
      return matchNumber(facts.degree, cond)
    case 'property': {
      const props = facts.properties ?? {}
      const v = cond.propertyKey ? props[cond.propertyKey] : undefined
      if (v === null || v === undefined) return false
      if (typeof v === 'number') return matchNumber(v, cond)
      if (Array.isArray(v)) return v.some((item) => matchText(String(item), cond))
      const s = String(v)
      if (
        (cond.operator === 'before' ||
          cond.operator === 'after' ||
          cond.operator === 'withinLast') &&
        !Number.isNaN(Date.parse(s))
      ) {
        return matchDate(s, cond, now)
      }
      return matchText(s, cond)
    }
  }
}

/** Ids of the nodes that pass the filter. An empty filter passes every node (rule 5). */
export function applyFilter(
  nodes: readonly GraphNodeFacts[],
  filter: GraphFilter,
  now: number,
): Set<string> {
  if (filter.conditions.length === 0) return new Set(nodes.map((n) => n.id))
  const out = new Set<string>()
  for (const facts of nodes) {
    const results = filter.conditions.map((c) => matchCondition(facts, c, now))
    const pass = filter.combine === 'all' ? results.every(Boolean) : results.some(Boolean)
    if (pass) out.add(facts.id)
  }
  return out
}

export interface FilteredEdges<E extends { from: string; to: string }> {
  /** Edges whose both ends pass the filter (rule 7). */
  edges: E[]
  /** One stub per edge with exactly one end passing, when Show edges to hidden is on. */
  stubs: E[]
}

/** The edge rule: both ends must pass unless stubs are asked for (KNW-360 rule 7). */
export function filterEdges<E extends { from: string; to: string }>(
  edges: readonly E[],
  matched: ReadonlySet<string>,
  showEdgesToHidden = false,
): FilteredEdges<E> {
  const kept: E[] = []
  const stubs: E[] = []
  for (const e of edges) {
    const a = matched.has(e.from)
    const b = matched.has(e.to)
    if (a && b) kept.push(e)
    else if (showEdgesToHidden && (a || b)) stubs.push(e)
  }
  return { edges: kept, stubs }
}

/* -------------------------------------------------------------------------- */
/* Groups and colors (KNW-361)                                                 */
/* -------------------------------------------------------------------------- */

/**
 * The ten named group colors, each with a letter code so color is not the
 * only cue (KNW-361 rule 6). Hues are tokens, not hex: the UI maps them to
 * the theme's tag colors.
 */
export const GRAPH_GROUP_COLORS = [
  { name: 'red', code: 'R' },
  { name: 'orange', code: 'O' },
  { name: 'yellow', code: 'Y' },
  { name: 'green', code: 'G' },
  { name: 'teal', code: 'T' },
  { name: 'blue', code: 'B' },
  { name: 'purple', code: 'P' },
  { name: 'pink', code: 'K' },
  { name: 'brown', code: 'W' },
  { name: 'gray', code: 'N' },
] as const

export type GraphGroupColor = (typeof GRAPH_GROUP_COLORS)[number]['name']

export interface GraphGroup {
  name: string
  color: GraphGroupColor
  combine: 'all' | 'any'
  conditions: FilterCondition[]
}

export interface GroupAssignment {
  /** node id -> group name; the first matching group in list order wins. */
  groupByNode: Map<string, string>
  legend: { name: string; color: GraphGroupColor; code: string; count: number }[]
  /** Nodes that matched no group and draw in the neutral tone. */
  unmatched: number
}

export type GroupValidation =
  { ok: true; groups: GraphGroup[] } | { ok: false; errors: FilterError[] }

/** Validates the group list: at most ten groups, known colors, valid conditions. */
export function validateGroups(raw: unknown): GroupValidation {
  if (!Array.isArray(raw)) return { ok: true, groups: [] }
  const errors: FilterError[] = []
  if (raw.length > GRAPH_GROUP_CAP) errors.push({ condition: -1, reason: 'too-many-conditions' })
  const colors = new Set<string>(GRAPH_GROUP_COLORS.map((c) => c.name))
  const groups: GraphGroup[] = []
  raw.forEach((entry, index) => {
    const g = entry as Record<string, unknown>
    const color = g?.color as GraphGroupColor
    if (!colors.has(color)) {
      errors.push({ condition: index, reason: 'bad-field' })
      return
    }
    const v = validateFilter({ combine: g?.combine ?? 'all', conditions: g?.conditions ?? [] })
    if (!v.ok) {
      errors.push(...v.errors.map((e) => ({ ...e, condition: index })))
      return
    }
    groups.push({
      name:
        typeof g?.name === 'string' && g.name.trim() !== '' ? g.name.trim() : `Group ${index + 1}`,
      color,
      combine: v.filter.combine,
      conditions: v.filter.conditions,
    })
  })
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, groups }
}

/**
 * Assigns every node its group. First match in list order wins (rule 2);
 * nodes with no match stay neutral (rule 5). The legend counts nodes per
 * group (rule 4), including empty groups so the legend stays stable.
 */
export function assignGroups(
  nodes: readonly GraphNodeFacts[],
  groups: readonly GraphGroup[],
  now: number,
): GroupAssignment {
  const groupByNode = new Map<string, string>()
  const counts = new Map<string, number>(groups.map((g) => [g.name, 0]))
  let unmatched = 0
  for (const facts of nodes) {
    const hit = groups.find((g) => {
      if (g.conditions.length === 0) return false
      const results = g.conditions.map((c) => matchCondition(facts, c, now))
      return g.combine === 'all' ? results.every(Boolean) : results.some(Boolean)
    })
    if (hit) {
      groupByNode.set(facts.id, hit.name)
      counts.set(hit.name, (counts.get(hit.name) ?? 0) + 1)
    } else {
      unmatched++
    }
  }
  const legend = groups.map((g) => ({
    name: g.name,
    color: g.color,
    code: GRAPH_GROUP_COLORS.find((c) => c.name === g.color)?.code ?? '?',
    count: counts.get(g.name) ?? 0,
  }))
  return { groupByNode, legend, unmatched }
}
