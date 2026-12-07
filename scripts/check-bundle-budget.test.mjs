import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_BUDGET_KB, overBudget, summarizeRouteSizes } from './check-bundle-budget.mjs'

const here = dirname(fileURLToPath(import.meta.url))

const sizes = { 'chunks/a.js': 1000, 'chunks/b.js': 500, 'chunks/big.js': 2_000_000 }

describe('summarizeRouteSizes', () => {
  it('sums a route once per distinct chunk', () => {
    const rows = summarizeRouteSizes(
      { pages: { '/a': ['chunks/a.js', 'chunks/a.js', 'chunks/b.js'] } },
      (f) => sizes[f] ?? null,
    )
    assert.deepEqual(rows, [{ route: '/a', bytes: 1500, chunks: 2, missing: 0 }])
  })

  it('counts a chunk it cannot read instead of guessing a size', () => {
    const rows = summarizeRouteSizes(
      { pages: { '/a': ['chunks/a.js', 'chunks/gone.js'] } },
      (f) => sizes[f] ?? null,
    )
    assert.equal(rows[0].missing, 1)
    assert.equal(rows[0].bytes, 1000)
  })

  it('orders the heaviest route first and tolerates an empty manifest', () => {
    const rows = summarizeRouteSizes(
      { pages: { '/light': ['chunks/a.js'], '/heavy': ['chunks/big.js'] } },
      (f) => sizes[f] ?? null,
    )
    assert.deepEqual(
      rows.map((r) => r.route),
      ['/heavy', '/light'],
    )
    assert.deepEqual(
      summarizeRouteSizes({}, () => 0),
      [],
    )
    assert.deepEqual(
      summarizeRouteSizes(null, () => 0),
      [],
    )
  })
})

describe('overBudget', () => {
  it('flags only routes past the budget and keeps the heaviest first', () => {
    const rows = summarizeRouteSizes(
      { pages: { '/ok': ['chunks/a.js'], '/over': ['chunks/big.js'] } },
      (f) => sizes[f] ?? null,
    )
    assert.deepEqual(
      overBudget(rows, 1200).map((r) => r.route),
      ['/over'],
    )
    assert.deepEqual(overBudget(rows, 3000), [])
  })

  it('has a default budget that a normal route fits under', () => {
    assert.ok(DEFAULT_BUDGET_KB > 500)
  })
})

describe('when the build produced no manifest', () => {
  it('exits 2, not 0: a skip is not a pass', () => {
    const empty = mkdtempSync(join(tmpdir(), 'bundle-budget-'))
    try {
      const run = spawnSync(process.execPath, [join(here, 'check-bundle-budget.mjs')], {
        cwd: empty,
        encoding: 'utf8',
      })
      assert.equal(run.status, 2, run.stdout + run.stderr)
      assert.match(run.stdout, /could not run/)
      assert.match(run.stdout, /app-build-manifest\.json/)
    } finally {
      rmSync(empty, { recursive: true, force: true })
    }
  })
})
