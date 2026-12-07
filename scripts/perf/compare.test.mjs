import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { compareRows, formatComparison, summarise } from './compare.mjs'

// The helpers behind a summary row (median, spread, flaky) are not exported: a smaller surface is the
// point of the unused-exports gate, so they are read through `summarise`, which is how the harness uses
// them. `row(values)` summarises one name over `values`, one run per value.
const row = (values) => summarise(values.map((value) => ({ x: value })))[0]

// PRF-011 rule 3: the comparison uses the median of the runs, so the median itself has to be right for
// an even count as well as an odd one. Averages of the two middle values, no interpolation.
test('median takes the middle reading, and the mean of the two middle readings when the count is even', () => {
  assert.equal(row([3, 1, 2]).median, 2)
  assert.equal(row([4, 1, 3, 2]).median, 2.5)
  assert.equal(row([7]).median, 7)
  assert.equal(
    summarise([{ x: 'not a number' }])[0].median,
    null,
    'no numeric reading has no median',
  )
})

test('spread is the range as a share of the median, and a single reading has none', () => {
  // Two readings: the median is their mean, so 10 out of a 105 median is 9.52 percent.
  assert.equal(row([100, 110]).spreadPct, 9.52)
  assert.equal(row([90, 110]).spreadPct, 20)
  assert.equal(row([100]).spreadPct, 0)
})

// PRF-011 rule 4: flaky is "variance above 15 percent". The boundary matters - a row sitting exactly on
// 15 percent is the noisiest row that is still allowed to fail the build, and above it is not.
test('a row is flaky only when its runs spread by more than 15 percent', () => {
  assert.equal(row([100, 100]).flaky, false)
  assert.equal(row([92.5, 107.5]).flaky, false, 'exactly 15 percent is not flaky')
  assert.equal(row([92, 108]).flaky, true, '16 percent is flaky')
  assert.equal(row([100]).flaky, false)
})

test('the default allowance for a steady row is the flaky threshold, 15 percent', () => {
  const base = [{ name: 'x', runs: 5, median: 100, spreadPct: 1, flaky: false }]
  const at = (median) => compareRows(base, [{ ...base[0], median }])[0].verdict
  assert.equal(at(115), 'ok')
  assert.equal(at(116), 'regressed')
})

test('a row whose median is zero is not called flaky forever', () => {
  assert.equal(row([0, 0]).spreadPct, 0)
  assert.equal(row([0, 0]).flaky, false)
})

test('summarise reduces runs to one row per name, skipping a run that did not report the row', () => {
  const summary = summarise([
    { durationMs: 100, pages: 215 },
    { durationMs: 120, pages: 215 },
    { durationMs: 110 },
  ])
  const duration = summary.find((row) => row.name === 'durationMs')
  const pages = summary.find((row) => row.name === 'pages')
  assert.equal(duration.runs, 3)
  assert.equal(duration.median, 110)
  assert.equal(pages.runs, 2, 'the run without a pages row is not counted as a zero')
  assert.equal(pages.median, 215)
  assert.equal(pages.flaky, false)
})

test('a wobbling row is marked flaky in the summary and a steady one is not', () => {
  const summary = summarise([
    { steady: 100, wobbly: 80 },
    { steady: 101, wobbly: 120 },
    { steady: 99, wobbly: 100 },
  ])
  assert.equal(summary.find((row) => row.name === 'steady').flaky, false)
  assert.equal(summary.find((row) => row.name === 'wobbly').flaky, true)
})

// PRF-011 rule 4 again, at the level that matters: a flaky row is printed and never failed, so a
// regression on the same row is reported as flaky rather than as a failure.
test('a flaky row never regresses, even when its median rose', () => {
  const base = [{ name: 'durationMs', runs: 5, median: 100, spreadPct: 2, flaky: false }]
  const current = [{ name: 'durationMs', runs: 5, median: 200, spreadPct: 40, flaky: true }]
  const [row] = compareRows(base, current)
  assert.equal(row.verdict, 'flaky')
  assert.equal(row.deltaPct, 100)
})

test('a steady row above the allowed delta regresses, and one inside it does not', () => {
  const base = [{ name: 'durationMs', runs: 5, median: 100, spreadPct: 1, flaky: false }]
  const over = compareRows(
    base,
    [{ name: 'durationMs', runs: 5, median: 106, spreadPct: 1, flaky: false }],
    {
      maxDeltaPct: 5,
    },
  )
  const under = compareRows(
    base,
    [{ name: 'durationMs', runs: 5, median: 104, spreadPct: 1, flaky: false }],
    {
      maxDeltaPct: 5,
    },
  )
  assert.equal(over[0].verdict, 'regressed')
  assert.equal(over[0].deltaPct, 6)
  assert.equal(under[0].verdict, 'ok')
  assert.equal(under[0].deltaPct, 4)
})

// The default allowance is the flaky threshold, not zero: a steady row that moves 8 percent between two
// runs on a shared box is noise, and a gate that fails on noise is a gate people skip.
test('by default a steady row may move up to 15 percent and no further', () => {
  const base = [{ name: 'durationMs', runs: 5, median: 100, spreadPct: 1, flaky: false }]
  const near = compareRows(base, [
    { name: 'durationMs', runs: 5, median: 108, spreadPct: 1, flaky: false },
  ])
  const past = compareRows(base, [
    { name: 'durationMs', runs: 5, median: 116, spreadPct: 1, flaky: false },
  ])
  assert.equal(near[0].verdict, 'ok')
  assert.equal(near[0].deltaPct, 8)
  assert.equal(past[0].verdict, 'regressed')
})

test('a fall is not a regression, and a row that is new or gone is named rather than passed', () => {
  const base = [
    { name: 'durationMs', runs: 5, median: 100, spreadPct: 1, flaky: false },
    { name: 'gone', runs: 5, median: 5, spreadPct: 1, flaky: false },
  ]
  const rows = compareRows(base, [
    { name: 'durationMs', runs: 5, median: 50, spreadPct: 1, flaky: false },
    { name: 'arrived', runs: 5, median: 5, spreadPct: 1, flaky: false },
  ])
  const byName = new Map(rows.map((row) => [row.name, row]))
  assert.equal(byName.get('durationMs').verdict, 'ok')
  assert.equal(byName.get('durationMs').deltaPct, -50)
  assert.equal(byName.get('arrived').verdict, 'new')
  assert.equal(byName.get('gone').verdict, 'missing')
})

test('the confidence note says what it counted and which row wobbled most', () => {
  const rows = compareRows(
    [{ name: 'durationMs', runs: 5, median: 100, spreadPct: 1, flaky: false }],
    [
      { name: 'durationMs', runs: 5, median: 100, spreadPct: 1, flaky: false },
      { name: 'wobbly', runs: 5, median: 10, spreadPct: 30, flaky: true },
    ],
  )
  const note = formatComparison(rows)
  assert.match(note, /median of the runs/)
  assert.match(note, /widest spread 30% on wobbly/)
  assert.match(note, /1 flaky row not failed/)
})

test('the printed comparison names the verdict and the delta for every row', () => {
  const printed = formatComparison(
    compareRows(
      [{ name: 'durationMs', runs: 5, median: 100, spreadPct: 1, flaky: false }],
      [{ name: 'durationMs', runs: 5, median: 110, spreadPct: 1, flaky: false }],
      { maxDeltaPct: 5 },
    ),
    { baseLabel: 'aaaaaaa', currentLabel: 'bbbbbbb' },
  )
  assert.match(printed, /aaaaaaa -> bbbbbbb/)
  assert.match(printed, /regressed durationMs: 100 -> 110 \(\+10%\)/)
  assert.match(printed, /confidence:/)
})

// The command this PR publishes is part of the deliverable, so it gets run rather than reasoned about: a
// comparison that exits 0 on a regression is the one failure nobody would notice from the unit tests.
test('the published command exits 1 on a regression, 0 when the rows hold, 2 with no arguments', () => {
  const dir = mkdtempSync(join(tmpdir(), 'perf-compare-'))
  const base = join(dir, 'base.json')
  const current = join(dir, 'current.json')
  const artifact = (commit, median) =>
    JSON.stringify({
      commit,
      summary: [{ name: 'durationMs', runs: 5, median, spreadPct: 1, flaky: false }],
    })
  writeFileSync(base, artifact('aaaaaaa', 100))

  writeFileSync(current, artifact('bbbbbbb', 120))
  const regressed = spawnSync(process.execPath, ['scripts/perf/compare.mjs', base, current], {
    encoding: 'utf8',
  })
  assert.equal(regressed.status, 1)
  assert.match(regressed.stdout, /FAIL 1 row above \+15%/)

  writeFileSync(current, artifact('bbbbbbb', 105))
  const ok = spawnSync(process.execPath, ['scripts/perf/compare.mjs', base, current], {
    encoding: 'utf8',
  })
  assert.equal(ok.status, 0)
  assert.doesNotMatch(ok.stdout, /FAIL/)

  const missing = spawnSync(process.execPath, ['scripts/perf/compare.mjs'], { encoding: 'utf8' })
  assert.equal(missing.status, 2)
})
