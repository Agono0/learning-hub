/**
 * Widget density variants (DSG-903).
 *
 * Comfortable is the default and shows title, value and one supporting line; compact drops the
 * supporting line; minimal keeps the value alone, with the title as a tooltip and as the accessible
 * name. Density is chosen per placement and defaults from the placement size. It changes rendering
 * only, never the data query.
 */

export const DENSITIES = ['comfortable', 'compact', 'minimal'] as const
export type Density = (typeof DENSITIES)[number]

export function isDensity(value: unknown): value is Density {
  return typeof value === 'string' && (DENSITIES as readonly string[]).includes(value)
}

/** Placement size in grid units. */
export interface DensitySize {
  w: number
  h: number
}

/** Default density from the placement size: big tiles keep their labels (rule 4). */
export function defaultDensityFor(size: DensitySize): Density {
  if (size.w >= 4 && size.h >= 3) return 'comfortable'
  if (size.w >= 2 && size.h >= 2) return 'compact'
  return 'minimal'
}

export interface DensityRender {
  showTitle: boolean
  showValue: boolean
  showSupportingLine: boolean
  /** True when the title moves to a tooltip and the accessible name (rule 3). */
  titleAsTooltip: boolean
  /** True when the widget must expose an accessible name even though the title is not painted. */
  requiresAccessibleName: boolean
}

/** What each variant paints. Only presentation: no query or data field is part of this shape. */
export function densityRender(density: Density): DensityRender {
  switch (density) {
    case 'comfortable':
      return {
        showTitle: true,
        showValue: true,
        showSupportingLine: true,
        titleAsTooltip: false,
        requiresAccessibleName: true,
      }
    case 'compact':
      return {
        showTitle: true,
        showValue: true,
        showSupportingLine: false,
        titleAsTooltip: false,
        requiresAccessibleName: true,
      }
    case 'minimal':
      return {
        showTitle: false,
        showValue: true,
        showSupportingLine: false,
        titleAsTooltip: true,
        requiresAccessibleName: true,
      }
  }
}

export interface DensitySupport {
  density: Density
  /** Set when the requested density is not available and the smallest readable one is used (rule 5). */
  explanation: 'smallest-readable' | null
}

/** A chart cannot go below compact: it keeps its smallest readable form and the panel says so. */
export function resolveDensity(
  requested: Density,
  kind: 'chart' | 'gauge' | 'text' | 'list' | 'progress' | 'timer' | 'unknown',
): DensitySupport {
  const floor: Density = kind === 'chart' || kind === 'gauge' ? 'compact' : 'minimal'
  const order: Density[] = ['minimal', 'compact', 'comfortable']
  if (order.indexOf(requested) < order.indexOf(floor)) {
    return { density: floor, explanation: 'smallest-readable' }
  }
  return { density: requested, explanation: null }
}

/** Arabic labels need a second line where one would truncate (Arabic and RTL note). */
export function labelLineCap(density: Density, locale: string): number {
  if (density === 'minimal') return 1
  return locale.toLowerCase().startsWith('ar') ? 2 : 1
}

/** Minimal density never hides a value that has no tooltip alternative (rule 7). */
export function minimalHidesValue(value: string, title: string): boolean {
  return value.trim() === '' && title.trim() === ''
}
