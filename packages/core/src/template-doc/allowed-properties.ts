/**
 * Closed list of style properties a template may set (VTB-121).
 *
 * Logical properties only, so a mirrored layout needs no per-template work.
 * `left`, `right`, `fixed`, `absolute` and remote `url()` are not here.
 * The table is data: each row names the value type, allowed keywords and the
 * numeric range, and `validateDeclaration` checks one declaration against it.
 */
import type { Declaration, StyleValue } from './schema'

type ValueType = StyleValue['type']

export interface PropertyRule {
  /** Value types the property accepts. A `token` reference is always allowed. */
  types: readonly ValueType[]
  keywords?: readonly string[]
  /** Numeric range in the value's own unit (px equivalent for lengths). */
  min?: number
  max?: number
  /** Whether a breakpoint-specific value is meaningful. */
  breakpointAware: boolean
  group: 'layout' | 'spacing' | 'type' | 'color' | 'effects'
}

const len = ['length'] as const
const kw = ['keyword'] as const
const col = ['color'] as const

const spacing = (min: number, max: number): PropertyRule => ({
  types: len,
  min,
  max,
  breakpointAware: true,
  group: 'spacing',
})

export const ALLOWED_PROPERTIES: Readonly<Record<string, PropertyRule>> = {
  // Layout
  display: {
    types: kw,
    keywords: ['block', 'flex', 'grid', 'none'],
    breakpointAware: true,
    group: 'layout',
  },
  position: {
    types: kw,
    keywords: ['static', 'relative', 'sticky'],
    breakpointAware: true,
    group: 'layout',
  },
  'flex-direction': {
    types: kw,
    keywords: ['row', 'row-reverse', 'column', 'column-reverse'],
    breakpointAware: true,
    group: 'layout',
  },
  'flex-wrap': { types: kw, keywords: ['nowrap', 'wrap'], breakpointAware: true, group: 'layout' },
  'flex-grow': { types: ['number'], min: 0, max: 100, breakpointAware: true, group: 'layout' },
  'flex-shrink': { types: ['number'], min: 0, max: 100, breakpointAware: true, group: 'layout' },
  'flex-basis': { types: len, min: 0, max: 10000, breakpointAware: true, group: 'layout' },
  'grid-template-columns': {
    types: ['number'],
    min: 1,
    max: 12,
    breakpointAware: true,
    group: 'layout',
  },
  gap: { types: len, min: 0, max: 400, breakpointAware: true, group: 'layout' },
  'row-gap': { types: len, min: 0, max: 400, breakpointAware: true, group: 'layout' },
  'column-gap': { types: len, min: 0, max: 400, breakpointAware: true, group: 'layout' },
  'align-items': {
    types: kw,
    keywords: ['start', 'end', 'center', 'stretch', 'baseline'],
    breakpointAware: true,
    group: 'layout',
  },
  'align-self': {
    types: kw,
    keywords: ['auto', 'start', 'end', 'center', 'stretch'],
    breakpointAware: true,
    group: 'layout',
  },
  'justify-content': {
    types: kw,
    keywords: ['start', 'end', 'center', 'space-between', 'space-around'],
    breakpointAware: true,
    group: 'layout',
  },
  'justify-items': {
    types: kw,
    keywords: ['start', 'end', 'center', 'stretch'],
    breakpointAware: true,
    group: 'layout',
  },
  overflow: {
    types: kw,
    keywords: ['visible', 'hidden', 'auto'],
    breakpointAware: true,
    group: 'layout',
  },
  'object-fit': {
    types: kw,
    keywords: ['contain', 'cover', 'fill'],
    breakpointAware: true,
    group: 'layout',
  },
  // Spacing, logical only
  'margin-inline-start': spacing(-400, 400),
  'margin-inline-end': spacing(-400, 400),
  'margin-block-start': spacing(-400, 400),
  'margin-block-end': spacing(-400, 400),
  'padding-inline-start': spacing(0, 400),
  'padding-inline-end': spacing(0, 400),
  'padding-block-start': spacing(0, 400),
  'padding-block-end': spacing(0, 400),
  'inline-size': spacing(0, 10000),
  'block-size': spacing(0, 10000),
  'min-inline-size': spacing(0, 10000),
  'max-inline-size': spacing(0, 10000),
  'min-block-size': spacing(0, 10000),
  'max-block-size': spacing(0, 10000),
  // Type
  'font-family': { types: ['font'], breakpointAware: false, group: 'type' },
  'font-size': { types: len, min: 8, max: 160, breakpointAware: true, group: 'type' },
  'font-weight': { types: ['number'], min: 100, max: 900, breakpointAware: false, group: 'type' },
  'line-height': { types: ['number'], min: 0.8, max: 3, breakpointAware: true, group: 'type' },
  'letter-spacing': { types: len, min: -5, max: 20, breakpointAware: true, group: 'type' },
  'text-align': {
    types: kw,
    keywords: ['start', 'end', 'center', 'justify'],
    breakpointAware: true,
    group: 'type',
  },
  // Color
  color: { types: col, breakpointAware: false, group: 'color' },
  'background-color': { types: col, breakpointAware: false, group: 'color' },
  'border-color': { types: col, breakpointAware: false, group: 'color' },
  'background-image': { types: ['gradient', 'asset'], breakpointAware: true, group: 'color' },
  // Effects
  opacity: { types: ['number'], min: 0, max: 1, breakpointAware: true, group: 'effects' },
  'border-radius': { types: len, min: 0, max: 999, breakpointAware: true, group: 'effects' },
  'border-width': { types: len, min: 0, max: 32, breakpointAware: true, group: 'effects' },
  'border-style': {
    types: kw,
    keywords: ['none', 'solid', 'dashed'],
    breakpointAware: false,
    group: 'effects',
  },
  'box-shadow': { types: ['shadow'], breakpointAware: true, group: 'effects' },
}

export const ALLOWED_PROPERTY_NAMES = Object.keys(ALLOWED_PROPERTIES).sort()

/** Maximum entries for a multi-value property such as box-shadow. */
export const MAX_SHADOWS = 3

const PX_PER: Record<string, number> = { px: 1, rem: 16, em: 16 }

/** Levenshtein distance, small inputs only. */
function distance(a: string, b: string): number {
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return dp[b.length]
}

/** Nearest allowed property name, for the "did you mean" part of an error. */
export function nearestProperty(name: string): string {
  const physical: Record<string, string> = {
    left: 'margin-inline-start',
    right: 'margin-inline-end',
    top: 'margin-block-start',
    bottom: 'margin-block-end',
    width: 'inline-size',
    height: 'block-size',
    'margin-left': 'margin-inline-start',
    'margin-right': 'margin-inline-end',
    'padding-left': 'padding-inline-start',
    'padding-right': 'padding-inline-end',
  }
  if (physical[name]) return physical[name]
  let best = ALLOWED_PROPERTY_NAMES[0]
  let bestD = Infinity
  for (const p of ALLOWED_PROPERTY_NAMES) {
    const d = distance(name, p)
    if (d < bestD) {
      best = p
      bestD = d
    }
  }
  return best
}

/** px-equivalent of a length for range checks; percent, vw, vh and fr are unitless here. */
function rangeValue(v: Extract<StyleValue, { type: 'length' }>): number {
  return v.number * (PX_PER[v.unit] ?? 1)
}

function checkOne(prop: string, rule: PropertyRule, v: StyleValue): string | null {
  if (v.type === 'token') return null
  if (!rule.types.includes(v.type)) {
    return `${prop} does not accept a ${v.type} value (expects ${rule.types.join(' or ')})`
  }
  if (v.type === 'keyword' && rule.keywords && !rule.keywords.includes(v.name)) {
    return `${prop} does not allow "${v.name}" (allowed: ${rule.keywords.join(', ')})`
  }
  let n: number | null = null
  if (v.type === 'length') n = rangeValue(v)
  else if (v.type === 'number') n = v.number
  if (n !== null) {
    if (rule.min !== undefined && n < rule.min) return `${prop} is below its minimum ${rule.min}`
    if (rule.max !== undefined && n > rule.max) return `${prop} is above its maximum ${rule.max}`
  }
  if (v.type === 'shadow' && (v.blur < 0 || v.blur > 100)) {
    return `${prop} blur must be between 0 and 100`
  }
  return null
}

/** Check one declaration. Returns an error message or null. */
export function validateDeclaration(d: Declaration): string | null {
  const rule = ALLOWED_PROPERTIES[d.property]
  if (!rule) {
    return `property "${d.property}" is not allowed; nearest allowed: ${nearestProperty(d.property)}`
  }
  if (d.breakpoint && !rule.breakpointAware) {
    return `${d.property} cannot differ per breakpoint`
  }
  const values = Array.isArray(d.value) ? d.value : [d.value]
  if (Array.isArray(d.value) && d.property !== 'box-shadow') {
    return `${d.property} takes a single value`
  }
  if (values.length > MAX_SHADOWS) return `${d.property} takes at most ${MAX_SHADOWS} values`
  for (const v of values) {
    const e = checkOne(d.property, rule, v)
    if (e) return e
  }
  return null
}
