/**
 * The result view model for the path finder (spec 05.41 KNW-542).
 *
 * The route `GET /api/pages/graph/path` already answers a chain, a "too far"
 * state or a not-connected state (KNW-541). This module turns that answer into
 * the rows a view renders and, more importantly, into the violations it must
 * show when the answer is not what the spec promises: a chain longer than the
 * cap, a step whose title is missing, a chain that repeats a note, an empty
 * chain. A view that can only render the good state has not been tested, so the
 * violations are part of the model rather than an afterthought in the component.
 *
 * Pure: no clock, storage or network. Titles are passed in.
 */

/** One step of the chain, as the route names it. */
export interface PathViewStep {
  from: string
  to: string
  fromTitle: string
  toTitle: string
  reversed: boolean
  type?: string | null
}

/** The route's answer, narrowed to what the view reads. */
export type PathRouteResult =
  | {
      kind: 'path'
      length: number
      steps: PathViewStep[]
      alternatives?: PathViewStep[][]
    }
  | { kind: 'too-far'; atLeast: number; limit: number; nearestCommonTitle?: string | null }
  | { kind: 'not-connected' }
  | { kind: 'same-page' }

/** Why the answer cannot be shown as a clean chain. */
export type PathViolation =
  | { problem: 'step-over-limit'; length: number; limit: number }
  | { problem: 'missing-title'; noteId: string; side: 'from' | 'to' }
  | { problem: 'repeated-note'; noteId: string }
  | { problem: 'empty-chain' }
  | { problem: 'length-mismatch'; declared: number; counted: number }

export interface PathViewRow {
  index: number
  from: string
  to: string
  fromTitle: string
  toTitle: string
  reversed: boolean
  type: string | null
  /** The line the view prints for this step, already assembled. */
  label: string
}

export interface PathView {
  kind: PathRouteResult['kind']
  rows: PathViewRow[]
  violations: PathViolation[]
  /** The sentence the view prints above the chain, or null when it shows rows. */
  reason: 'too-far' | 'not-connected' | 'same-page' | null
  /** Values the reason sentence needs, so the component does no arithmetic. */
  reasonValues: { atLeast?: number; limit?: number; nearestCommonTitle?: string | null }
  alternatives: PathViewRow[][]
}

const ARROW = ' \u2192 '

function rowsOf(steps: PathViewStep[]): PathViewRow[] {
  return steps.map((step, index) => ({
    index,
    from: step.from,
    to: step.to,
    fromTitle: step.fromTitle,
    toTitle: step.toTitle,
    reversed: step.reversed,
    type: step.type ?? null,
    label:
      (step.fromTitle || step.from) +
      (step.reversed ? ' \u2190 ' : ARROW) +
      (step.toTitle || step.to),
  }))
}

/**
 * KNW-542 rules 1 and 3: the chain is a readable list, and every step says
 * whether it was followed against the link's direction. Anything the spec does
 * not allow becomes a violation the view shows rather than a silent repair.
 */
export function pathView(result: PathRouteResult, maxSteps: number): PathView {
  if (result.kind !== 'path') {
    return {
      kind: result.kind,
      rows: [],
      violations: [],
      reason: result.kind,
      reasonValues:
        result.kind === 'too-far'
          ? {
              atLeast: result.atLeast,
              limit: result.limit,
              nearestCommonTitle: result.nearestCommonTitle ?? null,
            }
          : {},
      alternatives: [],
    }
  }

  const violations: PathViolation[] = []
  const rows = rowsOf(result.steps)

  if (rows.length === 0) violations.push({ problem: 'empty-chain' })
  if (result.length !== rows.length)
    violations.push({ problem: 'length-mismatch', declared: result.length, counted: rows.length })
  if (rows.length > maxSteps)
    violations.push({ problem: 'step-over-limit', length: rows.length, limit: maxSteps })

  for (const row of rows) {
    if (!row.fromTitle)
      violations.push({ problem: 'missing-title', noteId: row.from, side: 'from' })
    if (!row.toTitle) violations.push({ problem: 'missing-title', noteId: row.to, side: 'to' })
  }

  const seen = new Set<string>()
  for (const row of rows) {
    if (seen.has(row.to)) violations.push({ problem: 'repeated-note', noteId: row.to })
    seen.add(row.from)
    seen.add(row.to)
  }

  return {
    kind: 'path',
    rows,
    violations,
    reason: null,
    reasonValues: {},
    alternatives: (result.alternatives ?? []).map(rowsOf),
  }
}

/** True when the view has something to show besides the happy path. */
export function pathViewHasViolations(view: PathView): boolean {
  return view.violations.length > 0
}
