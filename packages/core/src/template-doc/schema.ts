/**
 * Template document (VTB-100, VTB-110): the single JSON shape of a study
 * template. A draft, a release and an installed copy all use it.
 *
 * Pure data and hand-written validators. A template is untrusted input (it can
 * arrive from a share channel or a file), so every object is strict: unknown
 * keys are rejected, nothing here can hold code, and every limit has a name
 * that the validator reports. Graph rules the shape cannot express (cycles,
 * dangling children) live in `./validate`.
 */

/** Current document schema version. A renderer refuses a newer one (VTB-620). */
export const TEMPLATE_SCHEMA_VERSION = 1 as const

/** Hard limits (VTB-100 rule 6). Names are reported by the validator. */
export const TEMPLATE_LIMITS = {
  maxPages: 40,
  maxNodesPerPage: 5000,
  maxNodesPerDocument: 20000,
  maxJsonBytes: 2 * 1024 * 1024,
  maxDepth: 32,
  maxBreakpoints: 6,
  maxStyleRefsPerNode: 16,
  maxDeclarationsPerLayer: 200,
  maxTokenNameLength: 40,
  maxTitleLength: 120,
} as const

export type TemplateLimitName = keyof typeof TEMPLATE_LIMITS

/** A node id is 21 characters from [A-Za-z0-9_-] (VTB-100 rule 3). */
export const NODE_ID_PATTERN = /^[A-Za-z0-9_-]{21}$/
const NODE_ID_MESSAGE = 'node id must be 21 characters of A-Za-z0-9_-'
const RECORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/
const RECORD_ID_MESSAGE = 'id must be 1-40 characters of A-Za-z0-9_-'

/** Who owns a node on an installed copy (VTB-510 rule 1). */
export const NODE_LOCKS = ['locked', 'open', 'input'] as const
export type NodeLock = (typeof NODE_LOCKS)[number]

/** Style states a declaration may target (VTB-120 rule 4). */
export const STYLE_STATES = ['default', 'hover', 'focus', 'pressed', 'disabled'] as const
export type StyleState = (typeof STYLE_STATES)[number]

// ─── Validation plumbing ───────────────────────────────────────────────────

export type TemplatePath = (string | number)[]

/** One validation problem, shaped like a zod issue so callers keep rendering paths. */
export interface TemplateIssue {
  path: TemplatePath
  message: string
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const describe = (v: unknown): string => {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  if (typeof v === 'number' && !Number.isFinite(v)) return String(v)
  return typeof v
}

const expected = (kind: string, v: unknown): string =>
  `Invalid input: expected ${kind}, received ${describe(v)}`

const optionMessage = (options: readonly string[]): string =>
  `Invalid option: expected one of ${options.map((o) => `"${o}"`).join('|')}`

const NONOPTIONAL_MESSAGE = 'Invalid input: expected nonoptional, received undefined'

const unrecognized = (keys: readonly string[]): string =>
  keys.length === 1
    ? `Unrecognized key: "${keys[0]}"`
    : `Unrecognized keys: ${keys.map((k) => `"${k}"`).join(', ')}`

interface StringRules {
  min?: number
  max?: number
  regex?: RegExp
  /** Message reported when `regex` does not match. */
  regexMessage?: string
}

function readString(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
  rules: StringRules = {},
): string | undefined {
  if (typeof raw !== 'string') {
    issues.push({ path, message: expected('string', raw) })
    return undefined
  }
  if (rules.min !== undefined && raw.length < rules.min) {
    issues.push({ path, message: `Too small: expected string to have >=${rules.min} characters` })
    return undefined
  }
  if (rules.max !== undefined && raw.length > rules.max) {
    issues.push({ path, message: `Too big: expected string to have <=${rules.max} characters` })
    return undefined
  }
  if (rules.regex && !rules.regex.test(raw)) {
    issues.push({
      path,
      message: rules.regexMessage ?? `Invalid string: must match pattern ${rules.regex}`,
    })
    return undefined
  }
  return raw
}

interface NumberRules {
  int?: boolean
  min?: number
  max?: number
  /** Exclusive lower bound. */
  above?: number
}

function readNumber(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
  rules: NumberRules = {},
): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    issues.push({ path, message: expected('number', raw) })
    return undefined
  }
  if (rules.int && !Number.isInteger(raw)) {
    issues.push({ path, message: 'Invalid input: expected int, received number' })
    return undefined
  }
  if (rules.min !== undefined && raw < rules.min) {
    issues.push({ path, message: `Too small: expected number to be >=${rules.min}` })
    return undefined
  }
  if (rules.above !== undefined && raw <= rules.above) {
    issues.push({ path, message: `Too small: expected number to be >${rules.above}` })
    return undefined
  }
  if (rules.max !== undefined && raw > rules.max) {
    issues.push({ path, message: `Too big: expected number to be <=${rules.max}` })
    return undefined
  }
  return raw
}

function readBoolean(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): boolean | undefined {
  if (typeof raw !== 'boolean') {
    issues.push({ path, message: expected('boolean', raw) })
    return undefined
  }
  return raw
}

function readEnum<T extends string>(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
  options: readonly T[],
): T | undefined {
  if (typeof raw !== 'string' || !(options as readonly string[]).includes(raw)) {
    issues.push({ path, message: optionMessage(options) })
    return undefined
  }
  return raw as T
}

interface ArrayRules {
  min?: number
  max?: number
  /** Exact length, as `.length(n)` required. */
  exactly?: number
}

function readArray<T>(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
  rules: ArrayRules,
  readItem: (item: unknown, itemPath: TemplatePath, issues: TemplateIssue[]) => T | undefined,
): T[] | undefined {
  if (!Array.isArray(raw)) {
    issues.push({ path, message: expected('array', raw) })
    return undefined
  }
  if (rules.exactly !== undefined && raw.length !== rules.exactly) {
    const side = raw.length < rules.exactly ? 'Too small' : 'Too big'
    issues.push({
      path,
      message: `${side}: expected array to have exactly ${rules.exactly} items`,
    })
    return undefined
  }
  if (rules.min !== undefined && raw.length < rules.min) {
    issues.push({ path, message: `Too small: expected array to have >=${rules.min} items` })
    return undefined
  }
  if (rules.max !== undefined && raw.length > rules.max) {
    issues.push({ path, message: `Too big: expected array to have <=${rules.max} items` })
    return undefined
  }
  const before = issues.length
  const out: T[] = []
  raw.forEach((item, index) => {
    const value = readItem(item, [...path, index], issues)
    if (value !== undefined) out.push(value)
  })
  return issues.length === before ? out : undefined
}

function readRecord<T>(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
  readValue: (value: unknown, valuePath: TemplatePath, issues: TemplateIssue[]) => T | undefined,
): Record<string, T> | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('record', raw) })
    return undefined
  }
  const before = issues.length
  const out: Record<string, T> = {}
  for (const [key, value] of Object.entries(raw)) {
    const parsed = readValue(value, [...path, key], issues)
    if (parsed !== undefined) out[key] = parsed
  }
  return issues.length === before ? out : undefined
}

/** Objects here are all strict, so unknown keys are reported after the known fields. */
function readUnknownKeys(
  raw: Record<string, unknown>,
  path: TemplatePath,
  issues: TemplateIssue[],
  allowed: readonly string[],
): void {
  const extra = Object.keys(raw).filter((key) => !allowed.includes(key))
  if (extra.length > 0) issues.push({ path, message: unrecognized(extra) })
}

/**
 * A union reports one issue. Zod prefers a `too_small` branch failure, then a
 * branch failure deeper than the union itself; type and discriminator misses
 * fall back to the union's own `Invalid input`.
 */
/** Misses zod never promotes out of a union: a wrong type, a wrong option, a wrong branch. */
const isTypeMiss = (message: string): boolean =>
  message.startsWith('Invalid input: expected') ||
  message.startsWith('Invalid discriminator value') ||
  message.startsWith('Invalid option:')

function readUnion<T>(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
  branches: readonly ((
    value: unknown,
    valuePath: TemplatePath,
    issues: TemplateIssue[],
  ) => T | undefined)[],
): T | undefined {
  const misses: TemplateIssue[] = []
  for (const branch of branches) {
    const scratch: TemplateIssue[] = []
    const value = branch(raw, path, scratch)
    if (value !== undefined) return value
    misses.push(...scratch)
  }
  const candidates = misses.filter((issue) => !isTypeMiss(issue.message))
  const tooSmall = candidates.find((issue) => issue.message.startsWith('Too small:'))
  if (tooSmall) {
    issues.push({ path: tooSmall.path, message: tooSmall.message })
    return undefined
  }
  const deeper = candidates.find((issue) => issue.path.length > path.length)
  if (deeper) {
    issues.push({ path: deeper.path, message: deeper.message })
    return undefined
  }
  issues.push({ path, message: 'Invalid input' })
  return undefined
}

// ─── Style values ──────────────────────────────────────────────────────────

export type StyleValue =
  | { type: 'length'; unit: 'px' | 'rem' | 'em' | 'percent' | 'vw' | 'vh' | 'fr'; number: number }
  | { type: 'number'; number: number }
  | {
      type: 'color'
      space: 'srgb' | 'hsl'
      channels: number[]
      alpha: number
    }
  | { type: 'keyword'; name: string }
  | { type: 'token'; ref: string }
  | { type: 'font'; id: string }
  | { type: 'asset'; hash: string }
  | {
      type: 'gradient'
      angle: number
      stops: { color: { space: 'srgb' | 'hsl'; channels: number[] }; at: number }[]
    }
  | {
      type: 'shadow'
      x: number
      y: number
      blur: number
      spread: number
      color: { space: 'srgb' | 'hsl'; channels: number[] }
    }

const STYLE_VALUE_TYPES = [
  'length',
  'number',
  'color',
  'keyword',
  'token',
  'font',
  'asset',
  'gradient',
  'shadow',
] as const

const LENGTH_UNITS = ['px', 'rem', 'em', 'percent', 'vw', 'vh', 'fr'] as const
const COLOR_SPACES = ['srgb', 'hsl'] as const

type ColorChannels = { space: 'srgb' | 'hsl'; channels: number[] }

function readColorChannels(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): ColorChannels | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const space = readEnum(raw.space, [...path, 'space'], issues, COLOR_SPACES)
  const channels = readArray(
    raw.channels,
    [...path, 'channels'],
    issues,
    { exactly: 3 },
    (item, itemPath, list) => readNumber(item, itemPath, list),
  )
  readUnknownKeys(raw, path, issues, ['space', 'channels'])
  if (issues.length !== before || !space || !channels) return undefined
  return { space, channels }
}

const SHA256_PATTERN = /^[a-f0-9]{64}$/

/** One typed style value; the union picks its branch by `type`. */
function readStyleValue(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): StyleValue | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const type = raw.type
  if (typeof type !== 'string' || !(STYLE_VALUE_TYPES as readonly string[]).includes(type)) {
    issues.push({
      path: [...path, 'type'],
      message: `Invalid discriminator value. Expected ${STYLE_VALUE_TYPES.map((t) => `'${t}'`).join(' | ')}`,
    })
    return undefined
  }
  const before = issues.length
  let value: StyleValue | undefined
  switch (type) {
    case 'length': {
      const unit = readEnum(raw.unit, [...path, 'unit'], issues, LENGTH_UNITS)
      const number = readNumber(raw.number, [...path, 'number'], issues)
      readUnknownKeys(raw, path, issues, ['type', 'unit', 'number'])
      if (unit && number !== undefined) value = { type: 'length', unit, number }
      break
    }
    case 'number': {
      const number = readNumber(raw.number, [...path, 'number'], issues)
      readUnknownKeys(raw, path, issues, ['type', 'number'])
      if (number !== undefined) value = { type: 'number', number }
      break
    }
    case 'color': {
      const space = readEnum(raw.space, [...path, 'space'], issues, COLOR_SPACES)
      const channels = readArray(
        raw.channels,
        [...path, 'channels'],
        issues,
        { exactly: 3 },
        (item, itemPath, list) => readNumber(item, itemPath, list),
      )
      const alpha =
        raw.alpha === undefined
          ? 1
          : readNumber(raw.alpha, [...path, 'alpha'], issues, { min: 0, max: 1 })
      readUnknownKeys(raw, path, issues, ['type', 'space', 'channels', 'alpha'])
      if (space && channels && alpha !== undefined)
        value = { type: 'color', space, channels, alpha }
      break
    }
    case 'keyword': {
      const name = readString(raw.name, [...path, 'name'], issues, {
        regex: /^[a-z][a-z-]{0,30}$/,
      })
      readUnknownKeys(raw, path, issues, ['type', 'name'])
      if (name !== undefined) value = { type: 'keyword', name }
      break
    }
    case 'token': {
      const ref = readString(raw.ref, [...path, 'ref'], issues, { min: 1, max: 60 })
      readUnknownKeys(raw, path, issues, ['type', 'ref'])
      if (ref !== undefined) value = { type: 'token', ref }
      break
    }
    case 'font': {
      const id = readString(raw.id, [...path, 'id'], issues, {
        regex: /^[a-z][a-z0-9-]{0,40}$/,
      })
      readUnknownKeys(raw, path, issues, ['type', 'id'])
      if (id !== undefined) value = { type: 'font', id }
      break
    }
    case 'asset': {
      const hash = readString(raw.hash, [...path, 'hash'], issues, {
        regex: SHA256_PATTERN,
      })
      readUnknownKeys(raw, path, issues, ['type', 'hash'])
      if (hash !== undefined) value = { type: 'asset', hash }
      break
    }
    case 'gradient': {
      const angle = readNumber(raw.angle, [...path, 'angle'], issues)
      const stops = readArray(
        raw.stops,
        [...path, 'stops'],
        issues,
        { min: 2, max: 4 },
        (stop, stopPath, list) => {
          if (!isPlainObject(stop)) {
            list.push({ path: stopPath, message: expected('object', stop) })
            return undefined
          }
          const stopBefore = list.length
          const color = readColorChannels(stop.color, [...stopPath, 'color'], list)
          const at = readNumber(stop.at, [...stopPath, 'at'], list, { min: 0, max: 1 })
          readUnknownKeys(stop, stopPath, list, ['color', 'at'])
          if (list.length !== stopBefore || !color || at === undefined) return undefined
          return { color, at }
        },
      )
      readUnknownKeys(raw, path, issues, ['type', 'angle', 'stops'])
      if (angle !== undefined && stops) value = { type: 'gradient', angle, stops }
      break
    }
    case 'shadow': {
      const x = readNumber(raw.x, [...path, 'x'], issues)
      const y = readNumber(raw.y, [...path, 'y'], issues)
      const blur = readNumber(raw.blur, [...path, 'blur'], issues)
      const spread = readNumber(raw.spread, [...path, 'spread'], issues)
      const color = readColorChannels(raw.color, [...path, 'color'], issues)
      readUnknownKeys(raw, path, issues, ['type', 'x', 'y', 'blur', 'spread', 'color'])
      if (
        x !== undefined &&
        y !== undefined &&
        blur !== undefined &&
        spread !== undefined &&
        color
      ) {
        value = { type: 'shadow', x, y, blur, spread, color }
      }
      break
    }
  }
  return issues.length === before ? value : undefined
}

export interface Declaration {
  property: string
  value: StyleValue | StyleValue[]
  /** Breakpoint id; absent means the base layer. */
  breakpoint?: string
  state: StyleState
}

function readDeclaration(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): Declaration | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const property = readString(raw.property, [...path, 'property'], issues, { min: 1, max: 40 })
  const value = readUnion<StyleValue | StyleValue[]>(raw.value, [...path, 'value'], issues, [
    (v, p, list) => readStyleValue(v, p, list),
    (v, p, list) => readArray(v, p, list, { min: 1, max: 3 }, readStyleValue),
  ])
  const breakpoint =
    raw.breakpoint === undefined
      ? undefined
      : readString(raw.breakpoint, [...path, 'breakpoint'], issues, {
          regex: RECORD_ID_PATTERN,
          regexMessage: RECORD_ID_MESSAGE,
        })
  const state =
    raw.state === undefined
      ? 'default'
      : readEnum(raw.state, [...path, 'state'], issues, STYLE_STATES)
  readUnknownKeys(raw, path, issues, ['property', 'value', 'breakpoint', 'state'])
  if (
    issues.length !== before ||
    property === undefined ||
    value === undefined ||
    state === undefined
  ) {
    return undefined
  }
  const declaration: Declaration = { property, value, state }
  if (breakpoint !== undefined) declaration.breakpoint = breakpoint
  return declaration
}

export interface StyleLayer {
  id: string
  type: 'local' | 'token' | 'kindDefault'
  /** Token display name (type token only). Unique, NFC, 1-40 characters. */
  name?: string
  /** Owner node (type local) or widget kind (type kindDefault). */
  nodeId?: string
  kind?: string
  declarations: Declaration[]
}

const STYLE_LAYER_TYPES = ['local', 'token', 'kindDefault'] as const

function readStyleLayer(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): StyleLayer | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readString(raw.id, [...path, 'id'], issues, {
    regex: RECORD_ID_PATTERN,
    regexMessage: RECORD_ID_MESSAGE,
  })
  const type = readEnum(raw.type, [...path, 'type'], issues, STYLE_LAYER_TYPES)
  const name =
    raw.name === undefined
      ? undefined
      : readString(raw.name, [...path, 'name'], issues, {
          min: 1,
          max: TEMPLATE_LIMITS.maxTokenNameLength,
        })
  const nodeId =
    raw.nodeId === undefined
      ? undefined
      : readString(raw.nodeId, [...path, 'nodeId'], issues, {
          regex: NODE_ID_PATTERN,
          regexMessage: NODE_ID_MESSAGE,
        })
  const kind =
    raw.kind === undefined
      ? undefined
      : readString(raw.kind, [...path, 'kind'], issues, { max: 60 })
  const declarations = readArray(
    raw.declarations,
    [...path, 'declarations'],
    issues,
    { max: TEMPLATE_LIMITS.maxDeclarationsPerLayer },
    readDeclaration,
  )
  readUnknownKeys(raw, path, issues, ['id', 'type', 'name', 'nodeId', 'kind', 'declarations'])
  if (issues.length !== before || id === undefined || type === undefined || !declarations) {
    return undefined
  }
  const layer: StyleLayer = { id, type, declarations }
  if (name !== undefined) layer.name = name
  if (nodeId !== undefined) layer.nodeId = nodeId
  if (kind !== undefined) layer.kind = kind
  return layer
}

export type BreakpointCondition =
  { type: 'none' } | { type: 'minWidth'; px: number } | { type: 'maxWidth'; px: number }

export interface Breakpoint {
  id: string
  label: string
  /** none = base layer. Min and max may not be mixed (VTB-130 rule 3). */
  condition: BreakpointCondition
}

const BREAKPOINT_CONDITION_TYPES = ['none', 'minWidth', 'maxWidth'] as const

function readBreakpointCondition(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): BreakpointCondition | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const type = raw.type
  if (
    typeof type !== 'string' ||
    !(BREAKPOINT_CONDITION_TYPES as readonly string[]).includes(type)
  ) {
    issues.push({
      path: [...path, 'type'],
      message: `Invalid discriminator value. Expected ${BREAKPOINT_CONDITION_TYPES.map(
        (t) => `'${t}'`,
      ).join(' | ')}`,
    })
    return undefined
  }
  const before = issues.length
  if (type === 'none') {
    readUnknownKeys(raw, path, issues, ['type'])
    return issues.length === before ? { type: 'none' } : undefined
  }
  const px = readNumber(raw.px, [...path, 'px'], issues, { int: true, min: 1, max: 10000 })
  readUnknownKeys(raw, path, issues, ['type', 'px'])
  if (issues.length !== before || px === undefined) return undefined
  return type === 'minWidth' ? { type: 'minWidth', px } : { type: 'maxWidth', px }
}

function readBreakpoint(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): Breakpoint | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readString(raw.id, [...path, 'id'], issues, {
    regex: RECORD_ID_PATTERN,
    regexMessage: RECORD_ID_MESSAGE,
  })
  const label = readString(raw.label, [...path, 'label'], issues, { min: 1, max: 40 })
  const condition = readBreakpointCondition(raw.condition, [...path, 'condition'], issues)
  readUnknownKeys(raw, path, issues, ['id', 'label', 'condition'])
  if (issues.length !== before || id === undefined || label === undefined || !condition) {
    return undefined
  }
  return { id, label, condition }
}

// ─── Nodes, pages, variables, assets ───────────────────────────────────────

const NODE_KIND_PATTERN = /^[a-z][A-Za-z0-9.-]{0,40}$/
const ACTION_EVENTS = ['tap', 'submit', 'open'] as const
const MOTION_PRESETS = ['fadeIn', 'slideInStart', 'countUp'] as const

export interface TemplateAction {
  event: 'tap' | 'submit' | 'open'
  action: string
  args: Record<string, unknown>
}

export interface TemplateMotion {
  preset: 'fadeIn' | 'slideInStart' | 'countUp'
  duration: number
}

export interface TemplateNode {
  id: string
  kind: string
  props: Record<string, unknown>
  children: string[]
  styleRefs: string[]
  label?: string
  lock: NodeLock
  hidden: Record<string, boolean>
  /** Tap/submit actions (VTB-320); a closed registry, checked by validateActions. */
  actions?: TemplateAction[]
  /** Motion preset and duration (VTB-330); absent means no motion. */
  motion?: TemplateMotion
}

function readNodeIdString(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): string | undefined {
  return readString(raw, path, issues, {
    regex: NODE_ID_PATTERN,
    regexMessage: NODE_ID_MESSAGE,
  })
}

function readRecordIdString(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): string | undefined {
  return readString(raw, path, issues, {
    regex: RECORD_ID_PATTERN,
    regexMessage: RECORD_ID_MESSAGE,
  })
}

function readAction(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): TemplateAction | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const event = readEnum(raw.event, [...path, 'event'], issues, ACTION_EVENTS)
  const action = readString(raw.action, [...path, 'action'], issues, { min: 1, max: 40 })
  const args =
    raw.args === undefined ? {} : readRecord(raw.args, [...path, 'args'], issues, (value) => value)
  readUnknownKeys(raw, path, issues, ['event', 'action', 'args'])
  if (issues.length !== before || !event || action === undefined || !args) return undefined
  return { event, action, args }
}

function readMotion(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): TemplateMotion | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const preset = readEnum(raw.preset, [...path, 'preset'], issues, MOTION_PRESETS)
  const duration =
    raw.duration === undefined
      ? 240
      : readNumber(raw.duration, [...path, 'duration'], issues, { int: true, min: 100, max: 800 })
  readUnknownKeys(raw, path, issues, ['preset', 'duration'])
  if (issues.length !== before || !preset || duration === undefined) return undefined
  return { preset, duration }
}

function readNode(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): TemplateNode | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readNodeIdString(raw.id, [...path, 'id'], issues)
  const kind = readString(raw.kind, [...path, 'kind'], issues, { regex: NODE_KIND_PATTERN })
  const props =
    raw.props === undefined
      ? {}
      : readRecord(raw.props, [...path, 'props'], issues, (value) => value)
  const children =
    raw.children === undefined
      ? []
      : readArray(raw.children, [...path, 'children'], issues, {}, readNodeIdString)
  const styleRefs =
    raw.styleRefs === undefined
      ? []
      : readArray(
          raw.styleRefs,
          [...path, 'styleRefs'],
          issues,
          {
            max: TEMPLATE_LIMITS.maxStyleRefsPerNode,
          },
          readRecordIdString,
        )
  const label =
    raw.label === undefined
      ? undefined
      : readString(raw.label, [...path, 'label'], issues, { max: 80 })
  const lock =
    raw.lock === undefined ? 'locked' : readEnum(raw.lock, [...path, 'lock'], issues, NODE_LOCKS)
  const hidden =
    raw.hidden === undefined
      ? {}
      : readRecord(raw.hidden, [...path, 'hidden'], issues, (value, valuePath, list) =>
          readBoolean(value, valuePath, list),
        )
  const actions =
    raw.actions === undefined
      ? undefined
      : readArray(raw.actions, [...path, 'actions'], issues, { max: 6 }, readAction)
  const motion =
    raw.motion === undefined ? undefined : readMotion(raw.motion, [...path, 'motion'], issues)
  readUnknownKeys(raw, path, issues, [
    'id',
    'kind',
    'props',
    'children',
    'styleRefs',
    'label',
    'lock',
    'hidden',
    'actions',
    'motion',
  ])
  if (
    issues.length !== before ||
    id === undefined ||
    kind === undefined ||
    !props ||
    !children ||
    !styleRefs ||
    lock === undefined ||
    !hidden ||
    (raw.actions !== undefined && !actions) ||
    (raw.motion !== undefined && !motion)
  ) {
    return undefined
  }
  const node: TemplateNode = { id, kind, props, children, styleRefs, lock, hidden }
  if (label !== undefined) node.label = label
  if (actions !== undefined) node.actions = actions
  if (motion !== undefined) node.motion = motion
  return node
}

export interface TemplatePage {
  id: string
  title: string
  root: string
}

function readPage(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): TemplatePage | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readRecordIdString(raw.id, [...path, 'id'], issues)
  const title = readString(raw.title, [...path, 'title'], issues, {
    min: 1,
    max: TEMPLATE_LIMITS.maxTitleLength,
  })
  const root = readNodeIdString(raw.root, [...path, 'root'], issues)
  readUnknownKeys(raw, path, issues, ['id', 'title', 'root'])
  if (issues.length !== before || id === undefined || title === undefined || root === undefined) {
    return undefined
  }
  return { id, title, root }
}

const VARIABLE_TYPES = ['text', 'number', 'boolean', 'date', 'list'] as const

export interface TemplateVariable {
  id: string
  name: string
  type: 'text' | 'number' | 'boolean' | 'date' | 'list'
  /** Node the variable is scoped to (and its descendants). */
  scope: string
  initial: string | number | boolean | unknown[] | null
  /** Earlier variable id whose learner value carries over (VTB-510 rule 7). */
  renamedFrom?: string
}

function readVariable(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): TemplateVariable | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readRecordIdString(raw.id, [...path, 'id'], issues)
  const name = readString(raw.name, [...path, 'name'], issues, { min: 1, max: 40 })
  const type = readEnum(raw.type, [...path, 'type'], issues, VARIABLE_TYPES)
  const scope = readNodeIdString(raw.scope, [...path, 'scope'], issues)
  const initial = readUnion<string | number | boolean | unknown[] | null>(
    raw.initial,
    [...path, 'initial'],
    issues,
    [
      (value, valuePath, list) => readString(value, valuePath, list),
      (value, valuePath, list) => readNumber(value, valuePath, list),
      (value, valuePath, list) => readBoolean(value, valuePath, list),
      (value, valuePath, list) => readArray(value, valuePath, list, {}, (item) => item),
      (value, valuePath, list) =>
        value === null
          ? null
          : (list.push({ path: valuePath, message: expected('null', value) }), undefined),
    ],
  )
  const renamedFrom =
    raw.renamedFrom === undefined
      ? undefined
      : readRecordIdString(raw.renamedFrom, [...path, 'renamedFrom'], issues)
  readUnknownKeys(raw, path, issues, ['id', 'name', 'type', 'scope', 'initial', 'renamedFrom'])
  if (
    issues.length !== before ||
    id === undefined ||
    name === undefined ||
    !type ||
    scope === undefined ||
    initial === undefined
  ) {
    return undefined
  }
  const variable: TemplateVariable = { id, name, type, scope, initial }
  if (renamedFrom !== undefined) variable.renamedFrom = renamedFrom
  return variable
}

const ASSET_MIMES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'audio/mpeg',
  'audio/ogg',
] as const

export interface TemplateAsset {
  hash: string
  mime: (typeof ASSET_MIMES)[number]
  bytes: number
  alt?: string
  decorative: boolean
}

function readAsset(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): TemplateAsset | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const hash = readString(raw.hash, [...path, 'hash'], issues, { regex: SHA256_PATTERN })
  const mime = readEnum(raw.mime, [...path, 'mime'], issues, ASSET_MIMES)
  const bytes = readNumber(raw.bytes, [...path, 'bytes'], issues, {
    int: true,
    min: 1,
    max: 8 * 1024 * 1024,
  })
  const alt =
    raw.alt === undefined ? undefined : readString(raw.alt, [...path, 'alt'], issues, { max: 300 })
  const decorative =
    raw.decorative === undefined
      ? false
      : readBoolean(raw.decorative, [...path, 'decorative'], issues)
  readUnknownKeys(raw, path, issues, ['hash', 'mime', 'bytes', 'alt', 'decorative'])
  if (
    issues.length !== before ||
    hash === undefined ||
    !mime ||
    bytes === undefined ||
    decorative === undefined
  ) {
    return undefined
  }
  const asset: TemplateAsset = { hash, mime, bytes, decorative }
  if (alt !== undefined) asset.alt = alt
  return asset
}

export interface BindingRecord {
  id: string
  nodeId: string
  prop: string
  expr: unknown
  fallback: string | number | boolean | null
}

function readBindingRecord(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): BindingRecord | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readRecordIdString(raw.id, [...path, 'id'], issues)
  const nodeId = readNodeIdString(raw.nodeId, [...path, 'nodeId'], issues)
  const prop = readString(raw.prop, [...path, 'prop'], issues, { min: 1, max: 60 })
  // `z.unknown()` is not optional: the key has to be there, even holding undefined.
  const expr = raw.expr
  if (!('expr' in raw)) {
    issues.push({ path: [...path, 'expr'], message: NONOPTIONAL_MESSAGE })
  }
  const fallback =
    raw.fallback === undefined
      ? null
      : readUnion<string | number | boolean | null>(raw.fallback, [...path, 'fallback'], issues, [
          (value, valuePath, list) => readString(value, valuePath, list),
          (value, valuePath, list) => readNumber(value, valuePath, list),
          (value, valuePath, list) => readBoolean(value, valuePath, list),
          (value, valuePath, list) =>
            value === null
              ? null
              : (list.push({ path: valuePath, message: expected('null', value) }), undefined),
        ])
  readUnknownKeys(raw, path, issues, ['id', 'nodeId', 'prop', 'expr', 'fallback'])
  if (
    issues.length !== before ||
    id === undefined ||
    nodeId === undefined ||
    prop === undefined ||
    fallback === undefined
  ) {
    return undefined
  }
  return { id, nodeId, prop, expr, fallback }
}

export interface TemplateMeta {
  language: string
  languages: string[]
  minAppVersion?: string
  description?: string
}

const APP_VERSION_PATTERN = /^\d+\.\d+\.\d+$/

function readMeta(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): TemplateMeta | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const language =
    raw.language === undefined
      ? 'en'
      : readString(raw.language, [...path, 'language'], issues, { min: 2, max: 35 })
  const languages =
    raw.languages === undefined
      ? []
      : readArray(
          raw.languages,
          [...path, 'languages'],
          issues,
          { max: 20 },
          (item, itemPath, list) => readString(item, itemPath, list, { min: 2, max: 35 }),
        )
  const minAppVersion =
    raw.minAppVersion === undefined
      ? undefined
      : readString(raw.minAppVersion, [...path, 'minAppVersion'], issues, {
          regex: APP_VERSION_PATTERN,
        })
  const description =
    raw.description === undefined
      ? undefined
      : readString(raw.description, [...path, 'description'], issues, { max: 2000 })
  readUnknownKeys(raw, path, issues, ['language', 'languages', 'minAppVersion', 'description'])
  if (issues.length !== before || language === undefined || !languages) return undefined
  const meta: TemplateMeta = { language, languages }
  if (minAppVersion !== undefined) meta.minAppVersion = minAppVersion
  if (description !== undefined) meta.description = description
  return meta
}

export interface TemplatePart {
  id: string
  name: string
  root: string
  /** Slot name to its placeholder node inside the part subtree. */
  slots: Record<string, string>
  /** Node id to the prop keys an instance may override. */
  overridable: Record<string, string[]>
}

function readPart(
  raw: unknown,
  path: TemplatePath,
  issues: TemplateIssue[],
): TemplatePart | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readRecordIdString(raw.id, [...path, 'id'], issues)
  const name = readString(raw.name, [...path, 'name'], issues, { min: 1, max: 80 })
  const root = readNodeIdString(raw.root, [...path, 'root'], issues)
  const slots =
    raw.slots === undefined
      ? {}
      : readRecord(raw.slots, [...path, 'slots'], issues, readNodeIdString)
  const overridable =
    raw.overridable === undefined
      ? {}
      : readRecord(raw.overridable, [...path, 'overridable'], issues, (value, valuePath, list) =>
          readArray(value, valuePath, list, {}, (item, itemPath, inner) =>
            readString(item, itemPath, inner, { min: 1, max: 60 }),
          ),
        )
  readUnknownKeys(raw, path, issues, ['id', 'name', 'root', 'slots', 'overridable'])
  if (
    issues.length !== before ||
    id === undefined ||
    name === undefined ||
    root === undefined ||
    !slots ||
    !overridable
  ) {
    return undefined
  }
  return { id, name, root, slots, overridable }
}

// ─── The envelope ──────────────────────────────────────────────────────────

export interface TemplateDocument {
  schema: number
  templateId: string
  title: string
  pages: TemplatePage[]
  nodes: Record<string, TemplateNode>
  styleLayers: Record<string, StyleLayer>
  tokens: Record<string, string>
  breakpoints: Breakpoint[]
  variables: Record<string, TemplateVariable>
  bindings: Record<string, BindingRecord>
  parts: Record<string, TemplatePart>
  assets: Record<string, TemplateAsset>
  strings: Record<string, Record<string, string>>
  meta: TemplateMeta
}

const DOCUMENT_KEYS = [
  'schema',
  'templateId',
  'title',
  'pages',
  'nodes',
  'styleLayers',
  'tokens',
  'breakpoints',
  'variables',
  'bindings',
  'parts',
  'assets',
  'strings',
  'meta',
] as const

const DEFAULT_META: TemplateMeta = { language: 'en', languages: [] }

/** Validate a document value. Every object is strict, so unknown keys reject it. */
export function validateTemplateDocumentValue(
  raw: unknown,
): { data: TemplateDocument } | { issues: TemplateIssue[] } {
  const issues: TemplateIssue[] = []
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: expected('object', raw) }] }
  }
  const before = issues.length
  const schema = readNumber(raw.schema, ['schema'], issues, { int: true, min: 1 })
  const templateId = readRecordIdString(raw.templateId, ['templateId'], issues)
  const title = readString(raw.title, ['title'], issues, {
    min: 1,
    max: TEMPLATE_LIMITS.maxTitleLength,
  })
  const pages = readArray(
    raw.pages,
    ['pages'],
    issues,
    {
      min: 1,
      max: TEMPLATE_LIMITS.maxPages,
    },
    readPage,
  )
  const nodes = readRecord(raw.nodes, ['nodes'], issues, readNode)
  const styleLayers =
    raw.styleLayers === undefined
      ? {}
      : readRecord(raw.styleLayers, ['styleLayers'], issues, readStyleLayer)
  const tokens =
    raw.tokens === undefined
      ? {}
      : readRecord(raw.tokens, ['tokens'], issues, (value, valuePath, list) =>
          readString(value, valuePath, list),
        )
  const breakpoints = readArray(
    raw.breakpoints,
    ['breakpoints'],
    issues,
    {
      min: 1,
      max: TEMPLATE_LIMITS.maxBreakpoints,
    },
    readBreakpoint,
  )
  const variables =
    raw.variables === undefined
      ? {}
      : readRecord(raw.variables, ['variables'], issues, readVariable)
  const bindings =
    raw.bindings === undefined
      ? {}
      : readRecord(raw.bindings, ['bindings'], issues, readBindingRecord)
  const parts = raw.parts === undefined ? {} : readRecord(raw.parts, ['parts'], issues, readPart)
  const assets =
    raw.assets === undefined ? {} : readRecord(raw.assets, ['assets'], issues, readAsset)
  const strings =
    raw.strings === undefined
      ? {}
      : readRecord(raw.strings, ['strings'], issues, (value, valuePath, list) =>
          readRecord(value, valuePath, list, (inner, innerPath, innerList) =>
            readString(inner, innerPath, innerList),
          ),
        )
  const meta = raw.meta === undefined ? DEFAULT_META : readMeta(raw.meta, ['meta'], issues)
  readUnknownKeys(raw, [], issues, DOCUMENT_KEYS)
  if (issues.length !== before) return { issues }
  if (
    schema === undefined ||
    templateId === undefined ||
    title === undefined ||
    !pages ||
    !nodes ||
    !styleLayers ||
    !tokens ||
    !breakpoints ||
    !variables ||
    !bindings ||
    !parts ||
    !assets ||
    !strings ||
    !meta
  ) {
    return { issues }
  }
  return {
    data: {
      schema,
      templateId,
      title,
      pages,
      nodes,
      styleLayers,
      tokens,
      breakpoints,
      variables,
      bindings,
      parts,
      assets,
      strings,
      meta,
    },
  }
}

/** Parse untrusted JSON text or an object into a document, or return issues. */
export function parseTemplateDocument(
  input: unknown,
):
  { ok: true; doc: TemplateDocument } | { ok: false; issues: { path: string; message: string }[] } {
  let value = input
  if (typeof input === 'string') {
    if (new TextEncoder().encode(input).length > TEMPLATE_LIMITS.maxJsonBytes) {
      return { ok: false, issues: [{ path: '', message: 'maxJsonBytes: document is over 2 MB' }] }
    }
    try {
      value = JSON.parse(input)
    } catch {
      return { ok: false, issues: [{ path: '', message: 'not valid JSON' }] }
    }
  }
  const r = validateTemplateDocumentValue(value)
  if ('data' in r) return { ok: true, doc: r.data }
  return {
    ok: false,
    issues: r.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
  }
}

/** Stable serialization: keys sorted so equal documents give equal text. */
export function serializeTemplateDocument(doc: TemplateDocument): string {
  return JSON.stringify(sortKeys(doc))
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return Object.fromEntries(
      Object.keys(o)
        .sort()
        .map((k) => [k, sortKeys(o[k])]),
    )
  }
  return v
}

/** Random node id from a random source (VTB-100 rule 3). */
export function newNodeId(random: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'
  let s = ''
  for (let i = 0; i < 21; i++) s += alphabet[Math.floor(random() * alphabet.length)]
  return s
}
