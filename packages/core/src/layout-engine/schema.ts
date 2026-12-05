/**
 * `LayoutDoc` (DSG-001): a surface as versioned JSON. Data only, never code, so it can be shared and imported
 * safely. Unknown widgets stay as placements (the renderer shows an `unsupported` card); unknown top-level
 * fields are kept in `extra` so a document from a newer version survives a save.
 */
import { z } from 'zod'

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

const int = (min: number, max: number) => z.number().int().min(min).max(max)
const boxSchema = z.strictObject({
  x: int(0, GRID_COLUMNS - 1),
  y: int(0, MAX_ROWS),
  w: int(1, GRID_COLUMNS),
  h: int(1, 200),
})
const idSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_.:-]+$/)

const placementSchema = z.object({
  id: idSchema,
  widget: z.string().min(1).max(64),
  config: z.record(z.string(), z.unknown()).default({}),
  pos: z
    .object({ sm: boxSchema.optional(), md: boxSchema.optional(), lg: boxSchema.optional() })
    .default({}),
  lock: z.boolean().optional(),
  hidden: z.boolean().optional(),
})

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
    const p = placementSchema.safeParse(item)
    if (!p.success) {
      for (const is of p.error.issues)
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
  const id = typeof raw.id === 'string' && idSchema.safeParse(raw.id).success ? raw.id : ''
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
