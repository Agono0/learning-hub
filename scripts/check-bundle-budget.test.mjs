import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_BUDGET_KB, overBudget, summarizeRouteSizes } from './check-bundle-budget.mjs'

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-bundle-budget.mjs')

/** Runs the real script in a scratch tree, the way CI runs it after a build. */
function runIn(root, args = []) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' })
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

function scratch() {
  return mkdtempSync(join(tmpdir(), 'lh-budget-'))
}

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

describe('with no build, "cannot measure" is not "measured zero"', () => {
  it('reports could-not-run, names the manifest, and never reads as a pass', () => {
    const root = scratch()
    const { status, out } = runIn(root)
    rmSync(root, { recursive: true })
    assert.equal(status, 2, out)
    assert.match(out, /could not run/)
    assert.match(out, /app-build-manifest\.json/)
  })

  it('refuses under --require-build, naming the path and the step that writes it', () => {
    const root = scratch()
    const { status, out } = runIn(root, ['--require-build'])
    rmSync(root, { recursive: true })
    assert.equal(status, 1, out)
    assert.match(out, /NOT MEASURED/)
    assert.match(out, /app-build-manifest\.json/)
    assert.match(out, /next build/)
  })
})

describe('with a build, the verdict says it measured', () => {
  it('reports the route count instead of a skip', () => {
    const root = scratch()
    const next = join(root, 'apps', 'web', '.next')
    mkdirSync(join(next, 'chunks'), { recursive: true })
    writeFileSync(join(next, 'chunks', 'a.js'), 'x'.repeat(100))
    writeFileSync(
      join(next, 'app-build-manifest.json'),
      JSON.stringify({ pages: { '/a': ['chunks/a.js'] } }),
    )
    const { status, out } = runIn(root, ['--require-build'])
    rmSync(root, { recursive: true })
    assert.equal(status, 0, out)
    assert.match(out, /measured 1 route/)
    assert.doesNotMatch(out, /NOT MEASURED/)
  })
})
