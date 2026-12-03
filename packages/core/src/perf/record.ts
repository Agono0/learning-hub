/**
 * The performance record: one file per release, in `docs/perf/` (spec 16.40, SPD-008 rules 1 to 6).
 *
 * The rules this module enforces, and why each one is enforced here rather than left to whoever writes
 * the file:
 *
 * 1. **Only measured numbers.** A row either carries a measurement with a device and a method, or it
 *    says "not measured". There is no third state, and a measurement without a device or a method is
 *    rejected: a number nobody can reproduce is not evidence.
 * 2. **Unmeasured is stated, never implied.** A record with no measurements says so in its first line,
 *    so nobody reads an empty table as a clean run.
 * 3. **Every row is compared with its budget.** A measured row prints the budget and the verdict, so a
 *    reader does not have to hold the budget table in their head to see a failure.
 * 4. **Failures are flagged at the top.** The over-budget rows are listed before the table, because the
 *    one thing a record must not do is bury a regression in row 40.
 */
import {
  BUDGET_TABLE,
  budgetFor,
  evaluate,
  formatKb,
  type Measurement,
  type SurfaceId,
} from './budgets'
import { classifyRoute } from './routes'

export interface RecordEntry {
  /** Route the row is about, such as `/review`. */
  readonly path: string
  /** The surface, or omitted to classify the path with the budget table. */
  readonly surface?: SurfaceId
  /** The measurement, or null for a row that was not measured this release. */
  readonly measurement?: Measurement | null
  /** Why a row is unmeasured, or anything a reader needs beside the number. */
  readonly note?: string
}

export interface RecordInput {
  /** Release or date the record belongs to, such as `2026-12-03` or `v0.1.0-nightly.20261203`. */
  readonly release: string
  readonly generatedAt: string
  readonly entries: readonly RecordEntry[]
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

/**
 * Render the record. Throws when a row claims a measurement without a device or a method: a number
 * with no provenance is exactly the thing SPD-008 rule 1 forbids, and a thrown error is better than a
 * quietly incomplete table.
 */
export function renderRecord(input: RecordInput): string {
  const rows = input.entries.map((entry) => {
    const surface = entry.surface ?? classifyRoute(entry.path).surface
    const measurement = entry.measurement ?? null
    if (measurement) {
      if (!measurement.device.trim() || !measurement.method.trim())
        throw new Error(
          `perf: the record row for "${entry.path}" has a number with no device or no method`,
        )
    }
    const verdict = evaluate(surface, measurement, new Date(input.generatedAt))
    return { entry, surface, measurement, verdict }
  })

  const measured = rows.filter((row) => row.verdict.status === 'under' || row.verdict.status === 'over')
  const over = measured.filter((row) => row.verdict.status === 'over')
  const devices = [...new Set(measured.map((row) => row.measurement!.device))].sort()

  const lines: string[] = []
  lines.push(`# Performance record: ${input.release}`)
  lines.push('')
  lines.push(
    `Generated ${input.generatedAt} from the budget table v${BUDGET_TABLE.version} (${BUDGET_TABLE.entries}).`,
  )
  lines.push('')
  if (measured.length === 0) {
    lines.push(
      '**Nothing in this record is measured.** Every row below says "not measured", which means exactly that: no run has produced a number for it yet. An unmeasured row is not a pass.',
    )
    lines.push('')
  } else {
    lines.push(
      `${measured.length} of ${rows.length} rows are measured${devices.length ? `, on ${devices.join('; ')}` : ''}. ${over.length === 0 ? 'None is over budget.' : `${over.length} over budget.`}`,
    )
    lines.push('')
    if (over.length) {
      lines.push('## Over budget')
      lines.push('')
      for (const row of over) {
        lines.push(
          `- \`${row.entry.path}\` (${row.surface}): ${row.verdict.detail}`,
        )
      }
      lines.push('')
    }
  }

  lines.push('## Rows')
  lines.push('')
  lines.push('| route | surface | measured | budget | verdict | device | note |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- |')
  for (const row of rows) {
    const measuredCell = row.measurement ? formatKb(row.measurement.initialJsKb) : 'not measured'
    const verdictCell =
      row.verdict.status === 'under'
        ? 'under'
        : row.verdict.status === 'over'
          ? '**over**'
          : row.verdict.status
    lines.push(
      `| \`${escapeCell(row.entry.path)}\` | ${row.surface} | ${measuredCell} | ${formatKb(budgetFor(row.surface).initialJsKb)} | ${verdictCell} | ${row.measurement ? escapeCell(row.measurement.device) : '—'} | ${row.entry.note ? escapeCell(row.entry.note) : ''} |`,
    )
  }
  lines.push('')
  lines.push('## Method')
  lines.push('')
  const methods = [...new Set(measured.map((row) => row.measurement!.method))].sort()
  if (methods.length === 0) {
    lines.push('No method to record: nothing was measured.')
  } else {
    for (const method of methods) lines.push(`- ${method}`)
  }
  lines.push('')
  return lines.join('\n')
}

/**
 * A record built from the scan: one row per route the app actually has, all unmeasured, which is the
 * honest starting state for a budget that has never been run against a build.
 */
export function emptyRecord(release: string, generatedAt: string, routes: readonly string[]): string {
  return renderRecord({
    release,
    generatedAt,
    entries: routes.map((path) => ({
      path,
      measurement: null,
      note: 'no build measurement yet',
    })),
  })
}
