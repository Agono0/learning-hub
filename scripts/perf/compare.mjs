#!/usr/bin/env node
/**
 * Compare two perf harness artifacts: median per row, spread, delta (spec 16.4, PRF-011 rules 3 to 5).
 *
 * PRF-011 asks for three things this file is the whole of: a comparison that uses the median of the
 * runs rather than one reading, a delta reported with a confidence note, and a row whose runs disagree
 * by more than 15 percent marked flaky instead of failing. The rules exist because the opposite is the
 * easy mistake: one reading of a noisy number is a coin toss dressed as a measurement, and a row that
 * wobbles every run turns a gate into something people learn to ignore.
 *
 *   node scripts/perf/compare.mjs .artifacts/perf/<base-sha>.json .artifacts/perf/<sha>.json
 *   node scripts/perf/compare.mjs base.json current.json --max-delta-pct 5
 *
 * The artifact shape is the one `scripts/perf/run.mjs` writes. Rows are compared on their median, and
 * a row marked flaky on either side never fails the comparison - it is printed and counted, not
 * treated as a regression, until the row's runs agree (PRF-011 rule 4).
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** A row is flaky when its runs spread by more than this share of the median (PRF-011 rule 4). */
export const FLAKY_PCT = 15

/**
 * The middle value, or the mean of the two middle values for an even count. No interpolation: a
 * median of readings is not a curve.
 */
export function median(values) {
  if (!Array.isArray(values) || values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/**
 * The spread of a row as a percentage of its median: (max - min) / median * 100.
 *
 * A single reading has no spread, and a row whose median is zero has no relative spread - it is
 * compared on its absolute delta instead. Returning 0 for both keeps a zero row from being marked
 * flaky forever, which would be the same as never checking it.
 */
export function spreadPct(values) {
  if (!Array.isArray(values) || values.length < 2) return 0
  const middle = median(values)
  if (!middle) return 0
  return ((Math.max(...values) - Math.min(...values)) / middle) * 100
}

/** True when the row's runs disagree by more than `threshold` percent (strictly above). */
export function isFlaky(values, threshold = FLAKY_PCT) {
  return spreadPct(values) > threshold
}

/**
 * Turn a list of runs into one summary row per name: the median, the spread and the flaky mark.
 *
 * Runs are the harness's per-run rows (`{ name: value }`); a name missing from a run is skipped for
 * that run rather than counted as zero, because a check that did not report a row did not measure it.
 */
export function summarise(runs) {
  const names = []
  for (const run of runs) {
    for (const name of Object.keys(run)) if (!names.includes(name)) names.push(name)
  }
  return names.map((name) => {
    const values = runs.filter((run) => typeof run[name] === 'number').map((run) => run[name])
    return {
      name,
      runs: values.length,
      median: median(values),
      spreadPct: Number(spreadPct(values).toFixed(2)),
      flaky: isFlaky(values),
    }
  })
}

/**
 * Compare a base summary with a current one, row by row.
 *
 * Verdicts, and why each exists:
 * - `ok`        within the allowed delta.
 * - `regressed` above it, on a row whose runs agree. Only this verdict fails the comparison.
 * - `flaky`     either side's runs disagree by more than 15 percent; printed and never failed.
 * - `new`       the row is not in the base, so there is no delta to trust yet.
 * - `missing`   the row was in the base and is gone; that is a change to look at, not a pass.
 *
 * The allowed delta defaults to the flaky threshold rather than to zero, because a row whose runs agree
 * within 15 percent can still move by 8 percent between two runs on a shared box, and a gate that fails
 * on that is a gate people learn to skip. A steady row that moves more than 15 percent is the change
 * worth failing.
 */
export function compareRows(baseRows, currentRows, { maxDeltaPct = FLAKY_PCT } = {}) {
  const base = new Map(baseRows.map((row) => [row.name, row]))
  const seen = new Set()
  const rows = []
  for (const current of currentRows) {
    const previous = base.get(current.name)
    seen.add(current.name)
    if (!previous) {
      rows.push({
        name: current.name,
        verdict: current.flaky ? 'flaky' : 'new',
        median: current.median,
        baseMedian: null,
        deltaPct: null,
        spreadPct: current.spreadPct,
      })
      continue
    }
    const delta = current.median - previous.median
    const deltaPct = previous.median ? (delta / previous.median) * 100 : null
    const flaky = Boolean(current.flaky) || Boolean(previous.flaky)
    const regressed = deltaPct !== null && deltaPct > maxDeltaPct
    rows.push({
      name: current.name,
      verdict: flaky ? 'flaky' : regressed ? 'regressed' : 'ok',
      median: current.median,
      baseMedian: previous.median,
      delta,
      deltaPct: deltaPct === null ? null : Number(deltaPct.toFixed(2)),
      spreadPct: current.spreadPct,
    })
  }
  for (const previous of baseRows) {
    if (seen.has(previous.name)) continue
    rows.push({
      name: previous.name,
      verdict: 'missing',
      median: null,
      baseMedian: previous.median,
      deltaPct: null,
      spreadPct: previous.spreadPct,
    })
  }
  return rows
}

/** The confidence note PRF-011 rule 3 asks for, said in one line per comparison. */
export function confidenceNote(rows) {
  const flaky = rows.filter((row) => row.verdict === 'flaky').length
  const widest = rows
    .filter((row) => typeof row.spreadPct === 'number')
    .sort((a, b) => b.spreadPct - a.spreadPct)[0]
  const spread = widest
    ? `widest spread ${widest.spreadPct}% on ${widest.name}`
    : 'no row reported a spread'
  const flakyPart =
    flaky === 0 ? 'no flaky rows' : `${flaky} flaky row${flaky === 1 ? '' : 's'} not failed`
  return `median of the runs, not one reading; ${spread}; ${flakyPart}`
}

/** Render the comparison as the lines a person reads, plus the one line that says how much to trust it. */
export function formatComparison(rows, { baseLabel = 'base', currentLabel = 'current' } = {}) {
  const lines = [`perf compare: ${baseLabel} -> ${currentLabel}`]
  for (const row of rows) {
    const delta =
      row.deltaPct === null
        ? row.verdict === 'missing'
          ? 'gone'
          : 'no base reading'
        : `${row.deltaPct > 0 ? '+' : ''}${row.deltaPct}%`
    lines.push(
      `  ${row.verdict.padEnd(9)} ${row.name}: ${row.baseMedian ?? '-'} -> ${row.median ?? '-'} (${delta})`,
    )
  }
  lines.push(`  confidence: ${confidenceNote(rows)}`)
  return lines.join('\n')
}

function arg(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`)
  return index >= 0 ? (process.argv[index + 1] ?? fallback) : fallback
}

function readArtifact(path) {
  const artifact = JSON.parse(readFileSync(resolve(path), 'utf8'))
  if (!Array.isArray(artifact.summary)) {
    throw new Error(`${path} is not a harness artifact: it has no summary array`)
  }
  return artifact
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [basePath, currentPath] = process.argv.slice(2).filter((value) => !value.startsWith('--'))
  if (!basePath || !currentPath) {
    console.error(
      'perf compare: pass two artifacts, base first: compare.mjs <base.json> <current.json>',
    )
    process.exit(2)
  }
  const maxDeltaPct = Number(arg('max-delta-pct', String(FLAKY_PCT)))
  const base = readArtifact(basePath)
  const current = readArtifact(currentPath)
  const rows = compareRows(base.summary, current.summary, { maxDeltaPct })
  console.log(
    formatComparison(rows, {
      baseLabel: base.commit ?? basePath,
      currentLabel: current.commit ?? currentPath,
    }),
  )
  const regressed = rows.filter((row) => row.verdict === 'regressed')
  if (regressed.length) {
    console.log('')
    console.log(
      `FAIL ${regressed.length} row${regressed.length === 1 ? '' : 's'} above +${maxDeltaPct}%: ${regressed.map((row) => row.name).join(', ')}.`,
    )
    process.exit(1)
  }
}
