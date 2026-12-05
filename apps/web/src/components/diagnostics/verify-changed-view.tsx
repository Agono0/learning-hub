/**
 * The verification table, as markup: props in, markup out, no query and no settings.
 *
 * The same component renders in both interface languages, so the Arabic screen is this layout with
 * `dir="rtl"` rather than a second one.
 *
 * The one thing this view must never do is make a run that did not finish look like a run that
 * passed. So the verdict is on the row as a `data-verdict` attribute and as a badge with its own
 * words, the page carries `data-verified` from the report's own `summary.verified`, and a report
 * with any unfinished row says so above the table in a sentence, not only in a colour.
 */
import React from 'react'

export interface VerifyRow {
  kind?: string
  file: string
  files?: string[]
  package: string
  partition: string
  exit: number | null
  peakRssMb: number
  wall?: number
  verdict: string
  note?: string
}

export interface VerifyUnion {
  partitionsSum: number
  distinct: number
  project: number
  missing: number
  duplicates: number
  maxPeakMb: number
  compiler: string
  heap: string
  boxRam: string
}

export interface VerifyData {
  schema?: string
  generatedAt: string
  base: string
  head: string
  changed: number
  rows: VerifyRow[]
  skipped: Array<{ file: string; why: string }>
  tests?: {
    rows: VerifyRow[]
    skipped: Array<{ file: string; why: string }>
    notRun: Array<{ workspace: string; why: string }>
  }
  union: VerifyUnion | null
  summary: {
    verdict: string
    verified: boolean
    passed: number
    failed: number
    unverified: number
    rows: number
  }
  limits?: string[]
}

export interface VerifyLabels {
  verified: string
  notVerified: string
  notVerifiedHint: string
  verdicts: Record<string, string>
  columns: { file: string; partition: string; exit: string; peak: string; verdict: string }
  peak: (megabytes: number) => string
  summary: string
  generated: string
  testsTitle: string
  testsNotRun: (workspace: string, why: string) => string
  union: string
  limitsTitle: string
  skippedTitle: string
  skippedRow: (file: string, why: string) => string
  emptyTitle: string
  emptyBody: string
}

/** A verdict in the reader's words; an unknown verdict is shown as it came, never as a pass. */
function verdictLabel(verdict: string, labels: VerifyLabels): string {
  return labels.verdicts[verdict] ?? verdict
}

function Row({ row, labels }: { row: VerifyRow; labels: VerifyLabels }) {
  const pass = row.verdict === 'pass'
  return (
    <tr
      data-verdict={row.verdict}
      className={pass ? 'border-t border-ac-border' : 'border-t border-ac-border bg-ac-warning/5'}
    >
      <td className="py-1.5 pe-3 font-mono text-xs text-ac-text [overflow-wrap:anywhere]" dir="ltr">
        {row.file}
      </td>
      <td
        className="py-1.5 pe-3 font-mono text-xs text-ac-muted [overflow-wrap:anywhere]"
        dir="ltr"
      >
        {row.partition}
      </td>
      <td className="py-1.5 pe-3 text-end font-mono text-xs text-ac-text">{row.exit ?? '-'}</td>
      <td className="py-1.5 pe-3 text-end font-mono text-xs text-ac-text">
        {row.peakRssMb ? labels.peak(row.peakRssMb) : '-'}
      </td>
      <td className="py-1.5 text-xs">
        <span
          className={
            pass
              ? 'rounded bg-ac-success/10 px-1.5 py-0.5 text-ac-success'
              : 'rounded bg-ac-warning/15 px-1.5 py-0.5 text-ac-warning'
          }
        >
          {verdictLabel(row.verdict, labels)}
        </span>
      </td>
    </tr>
  )
}

function Table({ rows, labels }: { rows: VerifyRow[]; labels: VerifyLabels }) {
  return (
    <table className="w-full table-fixed border-collapse text-start">
      {/* Fixed widths, because an auto layout gives the numeric columns their content width and
          shrinks the file column to its smallest word: with `overflow-wrap: anywhere` that is one
          character per line, which reads worse than a wrapped path. */}
      <colgroup>
        <col className="w-[40%]" />
        <col className="w-[24%]" />
        <col className="w-[8%]" />
        <col className="w-[14%]" />
        <col className="w-[14%]" />
      </colgroup>
      <thead>
        <tr className="text-xs text-ac-muted">
          <th className="py-1 pe-3 text-start font-medium">{labels.columns.file}</th>
          <th className="py-1 pe-3 text-start font-medium">{labels.columns.partition}</th>
          <th className="py-1 pe-3 text-end font-medium">{labels.columns.exit}</th>
          <th className="py-1 pe-3 text-end font-medium">{labels.columns.peak}</th>
          <th className="py-1 text-start font-medium">{labels.columns.verdict}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <Row key={`${row.partition}-${index}`} row={row} labels={labels} />
        ))}
      </tbody>
    </table>
  )
}

export function VerifyChangedView({
  data,
  labels,
  dir,
}: {
  data: VerifyData
  labels: VerifyLabels
  dir: 'ltr' | 'rtl'
}) {
  const verified = data.summary.verified
  const rows = data.rows ?? []
  const testRows = data.tests?.rows ?? []
  const notRun = data.tests?.notRun ?? []

  return (
    <section dir={dir} data-verified={verified ? 'true' : 'false'} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={
            verified
              ? 'rounded bg-ac-success/10 px-2 py-1 text-sm text-ac-success'
              : 'rounded bg-ac-warning/15 px-2 py-1 text-sm font-semibold text-ac-warning'
          }
        >
          {verified ? labels.verified : labels.notVerified}
        </span>
        <span className="text-sm text-ac-muted">{labels.summary}</span>
        <span className="text-xs text-ac-muted">{labels.generated}</span>
      </div>

      {verified ? null : (
        <p
          data-testid="not-verified"
          className="rounded border border-ac-warning/40 bg-ac-warning/5 p-3 text-sm text-ac-text"
        >
          {labels.notVerifiedHint}
        </p>
      )}

      {rows.length ? (
        <Table rows={rows} labels={labels} />
      ) : (
        <div className="rounded border border-ac-border p-4">
          <p className="text-sm font-medium text-ac-text">{labels.emptyTitle}</p>
          <p className="text-sm text-ac-muted">{labels.emptyBody}</p>
        </div>
      )}

      {testRows.length ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-ac-text">{labels.testsTitle}</h3>
          <Table rows={testRows} labels={labels} />
        </div>
      ) : null}

      {notRun.map((entry) => (
        <p key={entry.workspace} className="text-xs text-ac-warning">
          {labels.testsNotRun(entry.workspace, entry.why)}
        </p>
      ))}

      {data.union ? <p className="text-xs text-ac-muted">{labels.union}</p> : null}

      {data.limits?.length ? (
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-medium text-ac-text">{labels.limitsTitle}</h3>
          <ul className="list-inside list-disc ps-2 text-xs text-ac-muted [overflow-wrap:anywhere]">
            {data.limits.map((limit) => (
              <li key={limit} dir="ltr" className="text-start">
                {limit}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.skipped?.length ? (
        <details className="text-xs text-ac-muted">
          <summary className="cursor-pointer">
            {labels.skippedTitle} ({data.skipped.length})
          </summary>
          <ul className="mt-1 min-w-0 text-xs">
            {data.skipped.slice(0, 40).map((entry) => (
              <li key={entry.file} className="font-mono [overflow-wrap:anywhere]" dir="ltr">
                {labels.skippedRow(entry.file, entry.why)}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  )
}
