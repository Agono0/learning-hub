/**
 * `LayoutDoc` (DSG-001): a surface as versioned JSON. Data only, never code, so it can be shared and imported
 * safely. Unknown widgets stay as placements (the renderer shows an `unsupported` card); unknown top-level
 * fields are kept in `extra` so a document from a newer version survives a save.
 */
export const LAYOUT_VERSION = 1 as const
export const GRID_COLUMNS = 12
export const MAX_PLACEMENTS = 300
export const MAX_CONFIG_BYTES = 64 * 1024
export const MAX_DOC_BYTES = 1024 * 1024
export const BREAKPOINTS = ['sm', 'md', 'lg'] as const
export type Breakpoint = (typeof BREAKPOINTS)[number]
export const BREAKPOINT_MIN: Record<Breakpoint, number> = { sm: 0, md: 720, lg: 1100 }
export const MAX_ROWS = 2000

export interface Box {
  x: number
  y: number
  w: number
  h: number
}
export interface Placement {
  id: string
  widget: string
  config: Record<string, unknown>
  pos: Partial<Record<Breakpoint, Box>>
  lock?: boolean
  hidden?: boolean
}
export interface LayoutDoc {
  v: typeof LAYOUT_VERSION
  id: string
  name: string
  surface: 'dashboard' | 'page'
  grid: { columns: number; rowHeight: number; gap: number }
  breakpoints: Record<Breakpoint, number>
  items: Placement[]
  themeRef?: string
  /** Fields this version does not know, preserved on save. */
  extra?: Record<string, unknown>
}

/** A field problem, in the shape the parse loop below flattens into a dotted path. */
interface FieldIssue {
  path: readonly PropertyKey[]
  message: string
}

type Checked<T> = { ok: true; data: T } | { ok: false; issues: FieldIssue[] }

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function integerIn(
  value: unknown,
  path: readonly PropertyKey[],
  min: number,
  max: number,
): FieldIssue[] {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return [{ path, message: 'Expected a number' }]
  }
  if (!Number.isInteger(value)) return [{ path, message: 'Expected an integer' }]
  if (value < min) return [{ path, message: `Number must be greater than or equal to ${min}` }]
  if (value > max) return [{ path, message: `Number must be less than or equal to ${max}` }]
  return []
}

function text(
  value: unknown,
  path: readonly PropertyKey[],
  min: number,
  max: number,
): FieldIssue[] {
  if (typeof value !== 'string') return [{ path, message: 'Expected a string' }]
  if (value.length < min) {
    return [{ path, message: `String must contain at least ${min} character(s)` }]
  }
  if (value.length > max) {
    return [{ path, message: `String must contain at most ${max} character(s)` }]
  }
  return []
}

const ID_PATTERN = /^[A-Za-z0-9_.:-]+$/

/** A placement id: 1-64 characters of letters, digits, `_`, `.`, `:` and `-`. */
function checkId(value: unknown, path: readonly PropertyKey[]): FieldIssue[] {
  const found = text(value, path, 1, 64)
  if (found.length > 0) return found
  return ID_PATTERN.test(value as string)
    ? []
    : [{ path, message: 'Invalid string: must match /^[A-Za-z0-9_.:-]+$/' }]
}

const BOX_KEYS = ['x', 'y', 'w', 'h'] as const

/** A box, strict: a field this version does not know is refused, not kept. */
function checkBox(raw: unknown, path: readonly PropertyKey[]): Checked<Box> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: FieldIssue[] = []
  issues.push(...integerIn(raw.x, [...path, 'x'], 0, GRID_COLUMNS - 1))
  issues.push(...integerIn(raw.y, [...path, 'y'], 0, MAX_ROWS))
  issues.push(...integerIn(raw.w, [...path, 'w'], 1, GRID_COLUMNS))
  issues.push(...integerIn(raw.h, [...path, 'h'], 1, 200))
  const unknown = Object.keys(raw).filter((key) => !(BOX_KEYS as readonly string[]).includes(key))
  if (unknown.length > 0) {
    issues.push({
      path,
      message: `Unrecognized key(s) in object: ${unknown.map((key) => `'${key}'`).join(', ')}`,
    })
  }
  if (issues.length > 0) return { ok: false, issues }
  return {
    ok: true,
    data: { x: raw.x as number, y: raw.y as number, w: raw.w as number, h: raw.h as number },
  }
}

const PLACEMENT_KEYS = ['id', 'widget', 'config', 'pos', 'lock', 'hidden'] as const

/**
 * A placement. Not strict: a field this version does not know is dropped here,
 * and the document keeps the whole item under `extra` at the top level.
 */
function checkPlacement(raw: unknown, path: readonly PropertyKey[]): Checked<Placement> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: FieldIssue[] = []
  issues.push(...checkId(raw.id, [...path, 'id']))
  issues.push(...text(raw.widget, [...path, 'widget'], 1, 64))
  let config: Record<string, unknown> = {}
  if (raw.config === undefined) {
    config = {}
  } else if (!isPlainObject(raw.config)) {
    issues.push({ path: [...path, 'config'], message: 'Expected an object' })
  } else {
    config = raw.config
  }
  const pos: Placement['pos'] = {}
  if (raw.pos === undefined) {
    // `pos` defaults to an empty map: a placement with no boxes is valid.
  } else if (!isPlainObject(raw.pos)) {
    issues.push({ path: [...path, 'pos'], message: 'Expected an object' })
  } else {
    for (const breakpoint of BREAKPOINTS) {
      const box = raw.pos[breakpoint]
      if (box === undefined) continue
      const checked = checkBox(box, [...path, 'pos', breakpoint])
      if (checked.ok) pos[breakpoint] = checked.data
      else issues.push(...checked.issues)
    }
  }
  if (raw.lock !== undefined && typeof raw.lock !== 'boolean') {
    issues.push({ path: [...path, 'lock'], message: 'Expected a boolean' })
  }
  if (raw.hidden !== undefined && typeof raw.hidden !== 'boolean') {
    issues.push({ path: [...path, 'hidden'], message: 'Expected a boolean' })
  }
  if (issues.length > 0) return { ok: false, issues }
  const data: Placement = { id: raw.id as string, widget: raw.widget as string, config, pos }
  if (raw.lock === true) data.lock = true
  if (raw.hidden === true) data.hidden = true
  return { ok: true, data }
}

const KNOWN = new Set([
  'v',
  'id',
  'name',
  'surface',
  'grid',
  'breakpoints',
  'items',
  'themeRef',
  'extra',
])

export type LayoutIssue = { path: string; message: string }
export type LayoutResult = { ok: true; doc: LayoutDoc } | { ok: false; issues: LayoutIssue[] }

function sizeOf(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength
}

/** Validate and normalize a document. Boxes are clamped into the grid; overlaps are NOT resolved here. */
export function parseLayoutDoc(input: unknown): LayoutResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, issues: [{ path: '', message: 'Layout must be an object.' }] }
  }
  const raw = input as Record<string, unknown>
  if (typeof raw.v === 'number' && raw.v > LAYOUT_VERSION) {
    // A newer document loads; fields we do not know are kept, the ones we do are validated.
  }
  if (sizeOf(raw) > MAX_DOC_BYTES)
    return { ok: false, issues: [{ path: '', message: 'Layout is larger than 1 MB.' }] }
  const items = Array.isArray(raw.items) ? raw.items : null
  if (!items) return { ok: false, issues: [{ path: 'items', message: 'items must be a list.' }] }
  if (items.length > MAX_PLACEMENTS) {
    return {
      ok: false,
      issues: [{ path: 'items', message: `At most ${MAX_PLACEMENTS} placements.` }],
    }
  }
  const issues: LayoutIssue[] = []
  const out: Placement[] = []
  const seen = new Set<string>()
  items.forEach((item, i) => {
    const p = checkPlacement(item, [])
    if (!p.ok) {
      for (const is of p.issues)
        issues.push({
          path: `items.${i}.${is.path.join('.')}`.replace(/\.$/, ''),
          message: is.message,
        })
      return
    }
    if (seen.has(p.data.id)) {
      issues.push({ path: `items.${i}.id`, message: `duplicate placement id "${p.data.id}"` })
      return
    }
    if (sizeOf(p.data.config) > MAX_CONFIG_BYTES) {
      issues.push({ path: `items.${i}.config`, message: 'config is larger than 64 KB' })
      return
    }
    seen.add(p.data.id)
    const pos: Placement['pos'] = {}
    for (const bp of BREAKPOINTS) {
      const b = p.data.pos[bp]
      if (b) pos[bp] = { ...b, x: Math.min(b.x, GRID_COLUMNS - b.w) }
    }
    out.push({
      id: p.data.id,
      widget: p.data.widget,
      config: p.data.config,
      pos,
      ...(p.data.lock ? { lock: true } : {}),
      ...(p.data.hidden ? { hidden: true } : {}),
    })
  })
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : ''
  const id = typeof raw.id === 'string' && checkId(raw.id, []).length === 0 ? raw.id : ''
  if (!id) issues.push({ path: 'id', message: 'id is required (letters, digits, - _ . :).' })
  if (!name) issues.push({ path: 'name', message: 'name is required.' })
  if (raw.surface !== 'dashboard' && raw.surface !== 'page')
    issues.push({ path: 'surface', message: 'surface must be dashboard or page.' })
  if (issues.length) return { ok: false, issues }
  const extra: Record<string, unknown> = {
    ...(typeof raw.extra === 'object' && raw.extra ? (raw.extra as Record<string, unknown>) : {}),
  }
  for (const [k, v] of Object.entries(raw)) if (!KNOWN.has(k)) extra[k] = v
  return {
    ok: true,
    doc: {
      v: LAYOUT_VERSION,
      id,
      name,
      surface: raw.surface as LayoutDoc['surface'],
      grid: { columns: GRID_COLUMNS, rowHeight: 24, gap: 12 },
      breakpoints: { ...BREAKPOINT_MIN },
      items: out,
      ...(typeof raw.themeRef === 'string' ? { themeRef: raw.themeRef.slice(0, 64) } : {}),
      ...(Object.keys(extra).length ? { extra } : {}),
    },
  }
}
