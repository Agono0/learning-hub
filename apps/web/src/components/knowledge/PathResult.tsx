'use client'

/**
 * The path finder result (spec 05.41 KNW-542): the chain as a readable list,
 * each step with its direction, the reason when there is no chain, and a
 * visible banner when the answer breaks a rule.
 *
 * The labels arrive as a prop rather than from a lane catalog so this component
 * can ship without touching `catalogs/lanes/index.ts`; the page that mounts it
 * passes the EN and AR strings from its own catalog.
 */
import React from 'react'
import {
  pathView,
  pathViewHasViolations,
  type PathRouteResult,
  type PathView,
  type PathViewRow,
} from '@learning-hub/core/knowledge-graph/path-view'

export interface PathResultLabels {
  tooFar: (atLeast: number, limit: number) => string
  notConnected: string
  samePage: string
  /** Prefix for a violation line, so a broken answer is never shown as a clean one. */
  violation: (problem: string) => string
  alternatives: string
}

export interface PathResultProps {
  result: PathRouteResult
  maxSteps: number
  labels: PathResultLabels
  /** Built here so the component and the tests read the same model. */
  view?: PathView
  onPickStep?: (row: PathViewRow) => void
}

function Rows({ rows, onPick }: { rows: PathViewRow[]; onPick?: (row: PathViewRow) => void }) {
  return (
    <ol className="flex flex-col gap-1" data-testid="path-rows">
      {rows.map((row) => (
        <li key={`${row.index}-${row.from}-${row.to}`}>
          <button
            type="button"
            className="text-start text-sm"
            data-testid="path-row"
            data-reversed={row.reversed ? '1' : '0'}
            data-type={row.type ?? ''}
            onClick={onPick ? () => onPick(row) : undefined}
          >
            {row.label}
          </button>
        </li>
      ))}
    </ol>
  )
}

export function PathResult({ result, maxSteps, labels, view, onPickStep }: PathResultProps) {
  const model = view ?? pathView(result, maxSteps)
  const broken = pathViewHasViolations(model)

  return (
    <section className="flex flex-col gap-2" data-testid="path-result" data-kind={model.kind}>
      {model.reason === 'too-far' && (
        <p data-testid="path-reason">
          {labels.tooFar(model.reasonValues.atLeast ?? 0, model.reasonValues.limit ?? maxSteps)}
        </p>
      )}
      {model.reason === 'not-connected' && <p data-testid="path-reason">{labels.notConnected}</p>}
      {model.reason === 'same-page' && <p data-testid="path-reason">{labels.samePage}</p>}

      {broken && (
        <ul className="flex flex-col gap-1" data-testid="path-violations" role="alert">
          {model.violations.map((violation, index) => (
            <li key={`${violation.problem}-${index}`} data-testid="path-violation">
              {labels.violation(violation.problem)}
            </li>
          ))}
        </ul>
      )}

      {model.rows.length > 0 && <Rows rows={model.rows} onPick={onPickStep} />}

      {model.alternatives.length > 0 && (
        <div className="flex flex-col gap-1" data-testid="path-alternatives">
          <h3 className="text-xs uppercase">{labels.alternatives}</h3>
          {model.alternatives.map((rows, index) => (
            <Rows key={index} rows={rows} onPick={onPickStep} />
          ))}
        </div>
      )}
    </section>
  )
}

/** Re-exported so a caller that already has the model does not rebuild it. */
export { pathView as buildView } from '@learning-hub/core/knowledge-graph/path-view'
