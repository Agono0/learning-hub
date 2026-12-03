/**
 * Layout linting (DSG-905).
 *
 * Seven checks over a layout: overlapping placements, size below minimum, size above maximum, a
 * widget type the registry no longer has, a missing required binding, a widget pinned twice, and a
 * placement that is unreachable at a breakpoint because it is hidden there. Only two repairs are
 * automatic, moving an overlap to the first free slot and clamping a size; everything else needs a
 * decision. A widget type removed from the registry is kept as a placeholder, never dropped.
 */

import { repairPlacement, type SizeConstraint } from './constraints'
import { duplicatePinned, resolveHidden, type VisibilityState } from './widget-visibility'
import { BREAKPOINT_NAMES, breakpointFor, type BreakpointName } from './breakpoints'

export const LINT_CHECKS = [
  'overlap',
  'below-minimum',
  'above-maximum',
  'unknown-widget',
  'missing-binding',
  'duplicate-pinned',
  'unreachable',
] as const

export type LintCheck = (typeof LINT_CHECKS)[number]
export type LintSeverity = 'error' | 'warning'

/** Only these two are repaired without asking (rule 2). */
export const AUTO_REPAIRS: readonly LintCheck[] = ['overlap', 'below-minimum']

export interface LintPlacement {
  id: string
  /** Widget type; the registry key. */
  widgetType: string
  x: number
  y: number
  w: number
  h: number
  /** Breakpoint the placement belongs to; omitted means the default one. */
  breakpoint?: BreakpointName
}

export interface LintInput {
  placements: readonly LintPlacement[]
  /** Widget registry: type to size constraint. A type absent from here is unknown. */
  registry: Readonly<Record<string, SizeConstraint>>
  /** Widget types whose binding is required and missing. */
  missingBindings?: readonly string[]
  /** Pinned placement ids in order. */
  pinned?: readonly string[]
  visibility?: VisibilityState
}

export interface LintIssue {
  check: LintCheck
  placementId: string
  breakpoint: BreakpointName
  severity: LintSeverity
  /** One line fix, for the panel row (rule 4). */
  fix: string
  /** True when the repair is safe to run automatically. */
  autoRepairable: boolean
}

export interface LintReport {
  issues: LintIssue[]
  errors: number
  warnings: number
  /** A layout with errors cannot be exported; warnings do not block (rule 5, rule 7). */
  exportBlocked: boolean
  /** Placement ids kept as placeholders because their type left the registry (rule 3). */
  placeholders: string[]
}

function overlaps(a: LintPlacement, b: LintPlacement): boolean {
  if ((a.breakpoint ?? 'lg') !== (b.breakpoint ?? 'lg')) return false
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

export function lintLayout(input: LintInput): LintReport {
  const issues: LintIssue[] = []
  const placeholders: string[] = []
  const hidden = input.visibility ? resolveHidden(input.visibility) : new Set<string>()
  const pinned = input.pinned ?? []

  for (const placement of input.placements) {
    const bp = placement.breakpoint ?? 'lg'
    const constraint = input.registry[placement.widgetType]
    if (!constraint) {
      placeholders.push(placement.id)
      issues.push({
        check: 'unknown-widget',
        placementId: placement.id,
        breakpoint: bp,
        severity: 'error',
        fix: 'This widget type is no longer available; remove it or replace it.',
        autoRepairable: false,
      })
    } else {
      const repair = repairPlacement(constraint, {
        id: placement.id,
        w: placement.w,
        h: placement.h,
      })
      if (repair?.reason === 'below-minimum') {
        issues.push({
          check: 'below-minimum',
          placementId: placement.id,
          breakpoint: bp,
          severity: 'error',
          fix: `Grow to at least ${constraint.minW} by ${constraint.minH}.`,
          autoRepairable: true,
        })
      }
      if (repair?.reason === 'above-maximum') {
        issues.push({
          check: 'above-maximum',
          placementId: placement.id,
          breakpoint: bp,
          severity: 'error',
          fix: `Shrink to at most ${constraint.maxW} by ${constraint.maxH}.`,
          autoRepairable: false,
        })
      }
    }
    if ((input.missingBindings ?? []).includes(placement.widgetType)) {
      issues.push({
        check: 'missing-binding',
        placementId: placement.id,
        breakpoint: bp,
        severity: 'error',
        fix: 'Pick the database or view this widget reads.',
        autoRepairable: false,
      })
    }
    if (hidden.has(placement.id) && pinned.includes(placement.id)) {
      issues.push({
        check: 'unreachable',
        placementId: placement.id,
        breakpoint: bp,
        severity: 'warning',
        fix: 'This widget is pinned but hidden; unhide it or unpin it.',
        autoRepairable: false,
      })
    }
  }

  for (let i = 0; i < input.placements.length; i += 1) {
    for (let j = i + 1; j < input.placements.length; j += 1) {
      const a = input.placements[i]
      const b = input.placements[j]
      if (!overlaps(a, b)) continue
      issues.push({
        check: 'overlap',
        placementId: b.id,
        breakpoint: b.breakpoint ?? 'lg',
        severity: 'error',
        fix: `Move it to the first free slot; it overlaps ${a.id}.`,
        autoRepairable: true,
      })
    }
  }

  for (const id of duplicatePinned(pinned)) {
    issues.push({
      check: 'duplicate-pinned',
      placementId: id,
      breakpoint: 'lg',
      severity: 'error',
      fix: 'A widget can only hold one pinned position; keep the first.',
      autoRepairable: false,
    })
  }

  const errors = issues.filter((i) => i.severity === 'error').length
  return {
    issues,
    errors,
    warnings: issues.length - errors,
    exportBlocked: errors > 0,
    placeholders,
  }
}

/** Repair the two safe checks only, and report what was changed (rule 2). */
export function repairAll(input: LintInput): {
  placements: LintPlacement[]
  repaired: Array<{ id: string; check: LintCheck }>
} {
  const repaired: Array<{ id: string; check: LintCheck }> = []
  const placements = input.placements.map((placement) => ({ ...placement }))

  for (let index = 0; index < placements.length; index += 1) {
    const placement = placements[index]
    const constraint = input.registry[placement.widgetType]
    if (constraint) {
      const repair = repairPlacement(constraint, {
        id: placement.id,
        w: placement.w,
        h: placement.h,
      })
      if (repair?.reason === 'below-minimum') {
        placement.w = repair.to.w
        placement.h = repair.to.h
        repaired.push({ id: placement.id, check: 'below-minimum' })
      }
    }
    for (let other = 0; other < index; other += 1) {
      if (!overlaps(placements[other], placement)) continue
      placement.y = placements.slice(0, index).reduce((max, p) => Math.max(max, p.y + p.h), 0)
      repaired.push({ id: placement.id, check: 'overlap' })
      break
    }
  }

  return { placements, repaired }
}

/** The breakpoint names a lint panel can filter by, so every report names one. */
export function lintBreakpoints(): readonly BreakpointName[] {
  return BREAKPOINT_NAMES
}

/** Convenience for callers that only hold a width. */
export function lintBreakpointForWidth(width: number): BreakpointName {
  return breakpointFor(width)
}
