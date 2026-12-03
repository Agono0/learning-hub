/**
 * Published hard limits for layouts and widgets (DSG-405).
 *
 * Limits are fixed and exported so the client can show a fast message and the server can enforce
 * the same numbers authoritatively. A rejection always names the limit, the current value and the
 * maximum, and a save route turns that into a 422 `{ limit, current, max }`.
 *
 * Raising a limit requires a schema version change, so old clients never silently drop data.
 */

export const LAYOUT_LIMITS = {
  placementsPerLayout: 300,
  layoutsPerAccount: 20,
  widgetConfigBytes: 64 * 1024,
  layoutDocBytes: 1024 * 1024,
  headerWidgetsPerPage: 40,
  widgetBlocksPerPage: 200,
  gridColumns: 12,
  gridRowsPerBreakpoint: 500,
  configNestingDepth: 8,
} as const

export type LimitName = keyof typeof LAYOUT_LIMITS

/** A passive warning appears at 90 percent of any limit, once per session (rule 6). */
export const LIMIT_WARNING_RATIO = 0.9

export interface LimitCheck {
  limit: LimitName
  current: number
  max: number
  ok: boolean
  /** True at or above the warning ratio and still under the maximum. */
  near: boolean
}

export function checkLimit(limit: LimitName, current: number): LimitCheck {
  const max = LAYOUT_LIMITS[limit]
  return {
    limit,
    current,
    max,
    ok: current <= max,
    near: current < max && current >= max * LIMIT_WARNING_RATIO,
  }
}

export interface LayoutUsage {
  placements?: number
  layouts?: number
  widgetConfigBytes?: number
  layoutDocBytes?: number
  headerWidgets?: number
  widgetBlocks?: number
  rowsPerBreakpoint?: number
  configNestingDepth?: number
}

const USAGE_LIMIT: Record<keyof LayoutUsage, LimitName> = {
  placements: 'placementsPerLayout',
  layouts: 'layoutsPerAccount',
  widgetConfigBytes: 'widgetConfigBytes',
  layoutDocBytes: 'layoutDocBytes',
  headerWidgets: 'headerWidgetsPerPage',
  widgetBlocks: 'widgetBlocksPerPage',
  rowsPerBreakpoint: 'gridRowsPerBreakpoint',
  configNestingDepth: 'configNestingDepth',
}

/** Every limit the caller reported usage for, checked in one pass. */
export function checkLayoutLimits(usage: LayoutUsage): LimitCheck[] {
  return (Object.keys(usage) as (keyof LayoutUsage)[])
    .filter((key) => typeof usage[key] === 'number')
    .map((key) => checkLimit(USAGE_LIMIT[key], usage[key] as number))
}

/** The checks that block a save (rule 1 to 4). */
export function limitViolations(checks: readonly LimitCheck[]): LimitCheck[] {
  return checks.filter((c) => !c.ok)
}

/** The checks that should raise the edit-bar warning chip (rule 6). */
export function limitWarnings(checks: readonly LimitCheck[]): LimitCheck[] {
  return checks.filter((c) => c.near)
}

/** The 422 body a save route returns; identity never appears in it. */
export interface LimitRejection {
  limit: LimitName
  current: number
  max: number
}

export function limitRejection(check: LimitCheck): LimitRejection {
  return { limit: check.limit, current: check.current, max: check.max }
}

/** Deepest nesting of a JSON value; an array counts as a level, a primitive does not. */
export function nestingDepth(value: unknown): number {
  if (Array.isArray(value)) return 1 + Math.max(0, ...value.map(nestingDepth))
  if (value && typeof value === 'object') {
    const children = Object.values(value as Record<string, unknown>).map(nestingDepth)
    return 1 + Math.max(0, ...children)
  }
  return 0
}

export interface DepthProblem {
  limit: LimitName
  current: number
  max: number
  /** Dotted path of the deepest object, so the message can point at it (rule 4). */
  path: string
}

function deepestPath(value: unknown, path = '$', depth = 1): { path: string; depth: number } {
  if (Array.isArray(value)) {
    return value.reduce(
      (best, item, index) => {
        const next = deepestPath(item, `${path}[${index}]`, depth + 1)
        return next.depth > best.depth ? next : best
      },
      { path, depth },
    )
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).reduce(
      (best, [key, child]) => {
        const next = deepestPath(child, `${path}.${key}`, depth + 1)
        return next.depth > best.depth ? next : best
      },
      { path, depth },
    )
  }
  return { path, depth }
}

/** Widget config nesting above the cap is rejected with the path of the offending object (rule 4). */
export function configDepthProblem(config: unknown): DepthProblem | null {
  const deepest = deepestPath(config)
  const current = deepest.depth
  const max = LAYOUT_LIMITS.configNestingDepth
  if (current <= max) return null
  return { limit: 'configNestingDepth', current, max, path: deepest.path }
}

/** Byte size of a JSON payload as it would be stored. */
export function jsonBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value) ?? '').length
}
