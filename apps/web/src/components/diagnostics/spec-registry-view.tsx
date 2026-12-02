/**
 * The spec registry, drawn from one measurement (spec 22.22 neighbour).
 *
 * Kept apart from the page so the same markup can be rendered without the app: a client page needs
 * the query cache, the transport and the shell, and a screenshot of a screen should not need any of
 * them. Everything here is props in, markup out, and the labels arrive already translated, so the
 * Arabic render is the same component with `dir="rtl"` rather than a second copy of the layout.
 */
import React from 'react'

import type { RegistryCounts, RegistryProblem } from '@learning-hub/core/observability/spec-registry'

export interface SpecRegistryData {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: RegistryCounts
  readonly listsAvailable: boolean
  readonly problems: readonly RegistryProblem[]
}

export interface SpecRegistryLabels {
  readonly counts: string
  readonly measured: string
  readonly at: string
  readonly shapes: string
  readonly shapeTemplate: string
  readonly shapeBullet: string
  readonly shapeUnknown: string
  readonly statuses: string
  readonly statusTicked: string
  readonly statusPartial: string
  readonly statusOpen: string
  readonly rules: string
  readonly severityBlock: string
  readonly severityWarn: string
  readonly problems: string
  readonly problemsHint: string
  readonly listsFromCheck: string
  readonly emptyTitle: string
  readonly emptyBody: string
  readonly openOnly: string
  /** The finding in the reader's language; ids and paths inside it stay as written. */
  readonly detailFor: (problem: RegistryProblem) => string
}

/** How many rows a panel shows before it says it is showing a slice. */
export const PROBLEM_ROW_LIMIT = 40

function number(value: number): string {
  return value.toLocaleString('en-US')
}

/** One rule's line: what it is called and how many findings it produced. */
function RuleRow({
  kind,
  count,
  severity,
  labels,
}: {
  kind: string
  count: number
  severity: 'block' | 'warn'
  labels: SpecRegistryLabels
}): React.ReactElement {
  return (
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 border-b border-(--hub-line) py-1.5 last:border-b-0">
      <code className="font-mono text-xs text-strong" dir="ltr">
        {kind}
      </code>
      <span className="text-xs text-tertiary">
        {severity === 'block' ? labels.severityBlock : labels.severityWarn}
      </span>
      <span className="ms-auto font-mono text-xs text-strong" dir="ltr">
        {number(count)}
      </span>
    </div>
  )
}

/**
 * One finding, as a row a reader can click through to the line it names.
 *
 * Three lines at every width, never one flowing run: the rule and the id it is about, then the file
 * and line, then the sentence. A wide container otherwise lays the sentence beside the path and the
 * four parts read as one string, which is the width a reviewer actually opens.
 */
function ProblemRow({
  problem,
  labels,
}: {
  problem: RegistryProblem
  labels: SpecRegistryLabels
}): React.ReactElement {
  return (
    <li className="flex flex-col gap-1 px-2 py-2">
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
        <span
          className={
            problem.severity === 'block'
              ? 'rounded-md bg-(--hub-danger-soft) px-1.5 py-0.5 text-[11px] text-(--hub-danger)'
              : 'rounded-md bg-(--hub-warn-soft) px-1.5 py-0.5 text-[11px] text-(--hub-warn)'
          }
        >
          {problem.severity === 'block' ? labels.severityBlock : labels.severityWarn}
        </span>
        <code className="font-mono text-xs text-strong" dir="ltr">
          {problem.kind}
        </code>
        {problem.id ? (
          <span className="font-mono text-xs font-medium text-strong" dir="ltr">
            {problem.id}
          </span>
        ) : null}
      </span>
      {/* `bdi` keeps the path left-to-right inside a right-to-left row without dragging the line
          to the other edge of the panel. */}
      <span className="min-w-0 text-xs text-tertiary [overflow-wrap:anywhere]">
        <bdi dir="ltr">
          {problem.path}:{problem.line}
        </bdi>
      </span>
      <span className="text-xs text-secondary" dir="auto">
        {labels.detailFor(problem)}
      </span>
    </li>
  )
}

export function SpecRegistryView({
  data,
  labels,
  dir,
}: {
  data: SpecRegistryData
  labels: SpecRegistryLabels
  dir: 'ltr' | 'rtl'
}): React.ReactElement {
  const { counts } = data
  const blocks = data.problems.filter((problem) => problem.severity === 'block')
  const warns = data.problems.filter((problem) => problem.severity === 'warn')
  const byKind = new Map<string, { count: number; severity: 'block' | 'warn' }>()
  for (const problem of data.problems) {
    const seen = byKind.get(problem.kind)
    if (seen) seen.count += 1
    else byKind.set(problem.kind, { count: 1, severity: problem.severity })
  }
  const rules = [...byKind.entries()].sort((left, right) => right[1].count - left[1].count)
  const shown = [...blocks, ...warns].slice(0, PROBLEM_ROW_LIMIT)

  const shapes = [
    { key: 'template', label: labels.shapeTemplate, value: counts.templateEntries },
    { key: 'bullet', label: labels.shapeBullet, value: counts.bulletEntries },
    { key: 'unknown', label: labels.shapeUnknown, value: counts.unknownShapeEntries },
  ]
  const statuses = [
    { key: 'ticked', label: labels.statusTicked, value: counts.ticked },
    { key: 'partial', label: labels.statusPartial, value: counts.partial },
    { key: 'open', label: labels.statusOpen, value: counts.open },
  ]
  const totalShapes = shapes.reduce((total, shape) => total + shape.value, 0) || 1

  return (
    <div className="flex w-full flex-col gap-5" dir={dir}>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-secondary" dir="auto">
          {labels.counts}
        </p>
        <p className="font-mono text-xs text-tertiary" dir="ltr">
          {labels.measured} · {labels.at}
        </p>
      </div>

      <section className="rounded-2xl border border-(--hub-line) p-4">
        <h2 className="text-sm font-medium text-strong" dir="auto">
          {labels.shapes}
        </h2>
        <ul className="mt-3 flex flex-col gap-2">
          {shapes.map((shape) => (
            <li key={shape.key} className="flex min-w-0 items-center gap-3">
              <span className="w-40 shrink-0 text-xs text-secondary" dir="auto">
                {shape.label}
              </span>
              <span
                aria-hidden
                className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-(--hub-panel-2)"
              >
                <span
                  className="block h-full rounded-full bg-(--hub-accent)"
                  style={{ width: `${Math.round((shape.value / totalShapes) * 100)}%` }}
                />
              </span>
              <span className="w-14 shrink-0 text-end font-mono text-xs text-strong" dir="ltr">
                {number(shape.value)}
              </span>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-xs font-medium text-strong" dir="auto">
          {labels.statuses}
        </h3>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
          {statuses.map((status) => (
            <span key={status.key} className="flex items-baseline gap-1.5">
              <span dir="auto">{status.label}</span>
              <span className="font-mono text-strong" dir="ltr">
                {number(status.value)}
              </span>
            </span>
          ))}
        </p>
      </section>

      <section className="rounded-2xl border border-(--hub-line) p-4">
        <h2 className="text-sm font-medium text-strong" dir="auto">
          {labels.rules}
        </h2>
        <div className="mt-2 flex flex-col">
          {rules.length === 0 ? (
            <p className="text-xs text-tertiary" dir="auto">
              {labels.emptyBody}
            </p>
          ) : (
            rules.map(([kind, rule]) => (
              <RuleRow
                key={kind}
                kind={kind}
                count={rule.count}
                severity={rule.severity}
                labels={labels}
              />
            ))
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-(--hub-line) p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-strong" dir="auto">
            {labels.problems}
          </h2>
          <span className="text-xs text-tertiary" dir="auto">
            {data.listsAvailable ? labels.problemsHint : labels.listsFromCheck}
          </span>
        </div>
        {shown.length === 0 ? (
          <div className="mt-3">
            <p className="text-sm font-medium text-strong" dir="auto">
              {labels.emptyTitle}
            </p>
            <p className="text-xs text-tertiary" dir="auto">
              {labels.emptyBody}
            </p>
          </div>
        ) : (
          <>
            <ul className="mt-2 flex flex-col divide-y divide-(--hub-line)">
              {shown.map((problem, index) => (
                <ProblemRow
                  key={`${problem.kind}:${problem.path}:${problem.line}:${index}`}
                  problem={problem}
                  labels={labels}
                />
              ))}
            </ul>
            {shown.length < data.problems.length ? (
              <p className="mt-2 text-xs text-tertiary" dir="auto">
                {labels.openOnly
                  .replace('{shown}', number(shown.length))
                  .replace('{total}', number(data.problems.length))}
              </p>
            ) : null}
          </>
        )}
      </section>
    </div>
  )
}
