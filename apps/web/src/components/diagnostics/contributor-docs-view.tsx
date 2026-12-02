/**
 * The contributor guide against the owner gate, drawn from one measurement.
 *
 * Props in, markup out, like the spec-registry view: the Arabic render is the same component with
 * `dir="rtl"`. Commands are code and stay left-to-right; the words around them come from the catalog.
 */
import React from 'react'

export interface ContributorDocsData {
  readonly measuredAt: string
  readonly commit: string
  readonly listsAvailable: boolean
  readonly gate: { readonly allowed: readonly string[]; readonly forbidden: readonly string[]; readonly stated: boolean }
  readonly counts: {
    readonly gateStated: number
    readonly forbiddenTaught: number
    readonly allowedMissing: number
    readonly topLevelDocs: number
    readonly unreachableDocs: number
  }
  readonly problems: ReadonlyArray<{
    kind: string
    severity: 'block' | 'warn'
    path: string
    line: number
    detail: string
    params: Readonly<Record<string, string | number>>
  }>
}

export interface ContributorDocsLabels {
  readonly counts: string
  readonly measured: string
  readonly commit: string
  readonly gate: string
  readonly gateAllowed: string
  readonly gateForbidden: string
  readonly gateUnstated: string
  readonly problems: string
  readonly listsFromCheck: string
  readonly emptyTitle: string
  readonly emptyBody: string
  readonly detailFor: (problem: ContributorDocsData['problems'][number]) => string
}

export function ContributorDocsView({
  data,
  labels,
  dir,
}: {
  data: ContributorDocsData
  labels: ContributorDocsLabels
  dir: 'ltr' | 'rtl'
}): React.ReactElement {
  return (
    <div className="flex w-full flex-col gap-5" dir={dir}>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-secondary" dir="auto">
          {labels.counts}
        </p>
        <p className="flex flex-wrap gap-x-2 font-mono text-xs text-tertiary">
          <span>{labels.measured}</span>
          <span>·</span>
          <span>{labels.commit}</span>
        </p>
      </div>

      <section className="rounded-2xl border border-(--hub-line) p-4">
        <h2 className="text-sm font-medium text-strong" dir="auto">
          {labels.gate}
        </h2>
        {data.gate.stated ? null : (
          <p className="mt-1 text-xs text-(--hub-warn)" dir="auto">
            {labels.gateUnstated}
          </p>
        )}
        <p className="mt-3 text-xs font-medium text-strong" dir="auto">
          {labels.gateAllowed}
        </p>
        <div className="mt-1 flex flex-wrap gap-2">
          {data.gate.allowed.map((command) => (
            <code key={command} className="rounded-md border border-(--hub-line) px-1.5 py-0.5 font-mono text-xs text-strong" dir="ltr">
              {command}
            </code>
          ))}
        </div>
        <p className="mt-3 text-xs font-medium text-strong" dir="auto">
          {labels.gateForbidden}
        </p>
        <div className="mt-1 flex flex-wrap gap-2">
          {data.gate.forbidden.map((command) => (
            <code key={command} className="rounded-md border border-(--hub-line) px-1.5 py-0.5 font-mono text-xs text-tertiary" dir="ltr">
              {command}
            </code>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-(--hub-line) p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-strong" dir="auto">
            {labels.problems}
          </h2>
          {data.listsAvailable ? null : (
            <span className="text-xs text-tertiary" dir="auto">
              {labels.listsFromCheck}
            </span>
          )}
        </div>
        {data.problems.length === 0 ? (
          <div className="mt-3">
            <p className="text-sm font-medium text-strong" dir="auto">
              {labels.emptyTitle}
            </p>
            <p className="text-xs text-tertiary" dir="auto">
              {labels.emptyBody}
            </p>
          </div>
        ) : (
          <ul className="mt-2 flex flex-col divide-y divide-(--hub-line)">
            {data.problems.map((problem, index) => (
              <li key={`${problem.kind}:${problem.path}:${index}`} className="flex flex-col gap-1 px-2 py-2">
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span
                    className={
                      problem.severity === 'block'
                        ? 'rounded-md bg-(--hub-danger-soft) px-1.5 py-0.5 text-[11px] text-(--hub-danger)'
                        : 'rounded-md bg-(--hub-warn-soft) px-1.5 py-0.5 text-[11px] text-(--hub-warn)'
                    }
                  >
                    {problem.kind}
                  </span>
                  <span className="min-w-0 text-xs text-tertiary [overflow-wrap:anywhere]">
                    <bdi dir="ltr">
                      {problem.path}:{problem.line}
                    </bdi>
                  </span>
                </span>
                <span className="text-xs text-secondary" dir="auto">
                  {labels.detailFor(problem)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
