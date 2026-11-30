/**
 * Style tab model (VTB-241). A short list of the properties a creator edits most, each tied to the
 * closed property table. Edits go to the node's local layer at the active breakpoint through the
 * same validated commands as everything else.
 */
import {
  resolveNodeStyle,
  type Declaration,
  type StyleValue,
  type TemplateDocument,
} from '../template-doc'
import { CommandError, setDeclaration } from './commands'
import type { CommandResult } from './history'

export type StyleFieldKind = 'length' | 'number' | 'keyword' | 'color'

export interface StyleField {
  property: string
  kind: StyleFieldKind
  labelKey: string
  group: 'spacing' | 'type' | 'color' | 'effects' | 'layout'
  options?: readonly string[]
  min?: number
  max?: number
  step?: number
}

export const STYLE_FIELDS: readonly StyleField[] = [
  {
    property: 'padding-inline-start',
    kind: 'length',
    labelKey: 'template.style.paddingStart',
    group: 'spacing',
    min: 0,
    max: 400,
  },
  {
    property: 'padding-inline-end',
    kind: 'length',
    labelKey: 'template.style.paddingEnd',
    group: 'spacing',
    min: 0,
    max: 400,
  },
  {
    property: 'padding-block-start',
    kind: 'length',
    labelKey: 'template.style.paddingTop',
    group: 'spacing',
    min: 0,
    max: 400,
  },
  {
    property: 'padding-block-end',
    kind: 'length',
    labelKey: 'template.style.paddingBottom',
    group: 'spacing',
    min: 0,
    max: 400,
  },
  {
    property: 'gap',
    kind: 'length',
    labelKey: 'template.prop.gap',
    group: 'layout',
    min: 0,
    max: 400,
  },
  {
    property: 'font-size',
    kind: 'length',
    labelKey: 'template.style.fontSize',
    group: 'type',
    min: 8,
    max: 160,
  },
  {
    property: 'text-align',
    kind: 'keyword',
    labelKey: 'template.style.textAlign',
    group: 'type',
    options: ['start', 'center', 'end', 'justify'],
  },
  { property: 'color', kind: 'color', labelKey: 'template.style.textColor', group: 'color' },
  {
    property: 'background-color',
    kind: 'color',
    labelKey: 'template.style.background',
    group: 'color',
  },
  {
    property: 'border-radius',
    kind: 'length',
    labelKey: 'template.style.radius',
    group: 'effects',
    min: 0,
    max: 999,
  },
  {
    property: 'opacity',
    kind: 'number',
    labelKey: 'template.style.opacity',
    group: 'effects',
    min: 0,
    max: 1,
    step: 0.05,
  },
]

export function getStyleField(property: string): StyleField | undefined {
  return STYLE_FIELDS.find((f) => f.property === property)
}

/** `#rrggbb` to a typed color. Null when the text is not a 6 digit hex color. */
export function hexToColor(hex: string): StyleValue | null {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return {
    type: 'color',
    space: 'srgb',
    channels: [(n >> 16) & 255, (n >> 8) & 255, n & 255],
    alpha: 1,
  }
}

/** Typed color to `#rrggbb` for a color input. HSL is converted. */
export function colorToHex(v: StyleValue | undefined): string | null {
  if (!v || v.type !== 'color') return null
  let [r, g, b] = v.channels
  if (v.space === 'hsl') {
    const h = (((r % 360) + 360) % 360) / 360
    const s = g / 100
    const l = b / 100
    const a = s * Math.min(l, 1 - l)
    const f = (n: number) => {
      const k = (n + h * 12) % 12
      return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    }
    ;[r, g, b] = [f(0) * 255, f(8) * 255, f(4) * 255]
  }
  const to = (x: number) =>
    Math.round(Math.min(255, Math.max(0, x)))
      .toString(16)
      .padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

/** Typed value from what a control produced. Null means the input is not usable yet. */
export function styleValueFromInput(field: StyleField, raw: string | number): StyleValue | null {
  switch (field.kind) {
    case 'length': {
      const n = typeof raw === 'number' ? raw : raw.trim() === '' ? Number.NaN : Number(raw)
      return Number.isFinite(n) ? { type: 'length', unit: 'px', number: n } : null
    }
    case 'number': {
      const n = typeof raw === 'number' ? raw : raw.trim() === '' ? Number.NaN : Number(raw)
      return Number.isFinite(n) ? { type: 'number', number: n } : null
    }
    case 'keyword':
      return typeof raw === 'string' && field.options?.includes(raw)
        ? { type: 'keyword', name: raw }
        : null
    case 'color':
      return typeof raw === 'string' ? hexToColor(raw) : null
  }
}

/** Breakpoint id to write to: the base layer has none. */
export function declarationBreakpoint(
  doc: TemplateDocument,
  breakpointId?: string,
): string | undefined {
  const bp = doc.breakpoints.find((b) => b.id === breakpointId)
  return !bp || bp.condition.type === 'none' ? undefined : bp.id
}

export interface FieldState {
  /** What a learner sees at this width, after every layer is merged. */
  effective: StyleValue | undefined
  /** `local`: this node sets it at this breakpoint. `inherited`: a base or layer value shows through. `none`: unset. */
  source: 'local' | 'inherited' | 'none'
}

export function readStyleField(
  doc: TemplateDocument,
  id: string,
  property: string,
  width: number,
  breakpointId?: string,
): FieldState {
  const merged = resolveNodeStyle(doc, id, { width })[property]
  const effective = Array.isArray(merged) ? merged[0] : merged
  const node = doc.nodes[id]
  const bp = declarationBreakpoint(doc, breakpointId)
  const local = node?.styleRefs
    .map((r) => doc.styleLayers[r])
    .find((l) => l?.type === 'local')
    ?.declarations.some(
      (d) => d.property === property && d.breakpoint === bp && (d.state ?? 'default') === 'default',
    )
  return { effective, source: local ? 'local' : effective ? 'inherited' : 'none' }
}

/** Set one field. Out of range values are clamped, never silently dropped (VTB-241 rule 4). */
export function setStyleField(
  doc: TemplateDocument,
  id: string,
  field: StyleField,
  raw: string | number,
  breakpointId?: string,
): CommandResult {
  let value = styleValueFromInput(field, raw)
  if (!value) throw new CommandError(`${field.property}: not a usable value`)
  if ((value.type === 'length' || value.type === 'number') && field.min !== undefined) {
    const n = value.type === 'length' ? value.number : value.number
    const c = Math.min(field.max ?? n, Math.max(field.min, n))
    value = value.type === 'length' ? { ...value, number: c } : { ...value, number: c }
  }
  const decl: Declaration = {
    property: field.property,
    value,
    state: 'default',
    ...(declarationBreakpoint(doc, breakpointId)
      ? { breakpoint: declarationBreakpoint(doc, breakpointId) }
      : {}),
  }
  return setDeclaration(doc, id, decl)
}

/** Remove this node's own value for a property at a breakpoint. */
export function clearStyleField(
  doc: TemplateDocument,
  id: string,
  property: string,
  breakpointId?: string,
): CommandResult {
  const node = doc.nodes[id]
  if (!node) throw new CommandError(`node ${id} not found`)
  const layer = node.styleRefs.map((r) => doc.styleLayers[r]).find((l) => l?.type === 'local')
  const bp = declarationBreakpoint(doc, breakpointId)
  const at = layer?.declarations.findIndex(
    (d) => d.property === property && d.breakpoint === bp && (d.state ?? 'default') === 'default',
  )
  if (!layer || at === undefined || at < 0) throw new CommandError(`${property} is not set here`)
  return {
    name: `Clear ${property}`,
    patch: [{ op: 'remove', path: ['styleLayers', layer.id, 'declarations', at] }],
  }
}
