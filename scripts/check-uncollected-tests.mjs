#!/usr/bin/env node
/**
 * check-uncollected-tests.mjs — a test file no vitest config collects is not a test, it is a file of
 * cases that nothing will ever run (#6770).
 *
 * Why this exists. Every vitest config here scopes collection with a `tests/**` include, and
 * `check-test-collection.mjs` compares a run's selected files against the files the config it ran
 * under selects. Both sides of that comparison come from the config, so a file the include does not
 * match is absent from both: it never enters the run, never enters the count, and the suite is green
 * while work it claims to cover never happened. `check-test-hygiene.mjs` cannot see it either — that
 * gate compares the suite's size on disk against a baseline, and a file that was never collected
 * still sits on disk.
 *
 * So this asks each package's own runner which files it selects and holds that answer against the
 * test files the tree holds. The globs are never copied here: the runner is the source of truth,
 * which is the only way a gate and a config cannot drift apart.
 *
 * Two things must not pass while finding nothing:
 *
 *   - a package that runs vitest but whose config could not be loaded here. That is a check that
 *     could not run, not a tree without the defect, so it is named and it fails. `apps/cli` is the
 *     live case: its config refuses to load below Node 24, which is this repo's engine, so a box
 *     below it is told so instead of being told the tree is clean.
 *   - a discovery that finds no package running vitest at all, which means this script looked in the
 *     wrong place rather than that nothing is wrong.
 *
 * Run: node scripts/check-uncollected-tests.mjs [repo-root] [--json]
 * Exit 0 when every vitest-owned test file is collected by its package's runner.
 * Exit 1 when one is not, naming the file, the package and the configs asked; when a package could
 * not be asked; or when the discovery returned nothing.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { classify, TEST_FILE, vitestPackages } from './lib/test-collection.mjs'

const args = process.argv.slice(2)
const JSON_OUT = args.includes('--json')
const ROOT = resolve(args.find((a) => !a.startsWith('--')) ?? process.cwd())
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  'coverage',
  '.turbo',
  'render-preview',
  '.vitest',
])

/** What one package's runner says it selects, or the reason it could not be asked. */
function collectedBy(pkg) {
  const runs = pkg.configs.length > 0 ? pkg.configs.map((c) => ['--config', c]) : [[]]
  const files = new Set()
  const asked = []
  for (const runArgs of runs) {
    const label = runArgs.length ? runArgs[1] : '(the runner default: no --config)'
    asked.push(label)
    const r = spawnSync('npx', ['vitest', 'list', '--filesOnly', ...runArgs], {
      cwd: pkg.dir,
      encoding: 'utf8',
      env: { ...process.env, CI: '1' },
      timeout: 240_000,
    })
    if (r.status !== 0) {
      const text = `${r.stderr ?? ''}\n${r.stdout ?? ''}`.replace(/\u001b\[[0-9;]*m/g, '')
      const stated =
        text
          .split('\n')
          .map((l) => l.trim())
          .find((l) => /^Error: /.test(l)) ??
        text
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(-1)[0] ??
        ''
      return { error: `${pkg.rel} could not be asked under ${label}: ${stated}` }
    }
    for (const line of (r.stdout ?? '').split('\n')) {
      const name = line.replace(/^\[[^\]]+\]\s*/, '').trim()
      if (name) files.add(resolve(pkg.dir, name))
    }
  }
  return { files, asked }
}

function walk(dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), out)
      continue
    }
    if (TEST_FILE.test(entry.name)) {
      const file = join(dir, entry.name)
      // Only the top of the file matters: what it imports decides which runner owns it.
      out.push({ file, head: readFileSync(file, 'utf8').slice(0, 4096) })
    }
  }
}

function main() {
  const packages = vitestPackages(ROOT)
  if (packages.length === 0) {
    console.error(
      'check-uncollected-tests: found no package that runs vitest — that is not a clean tree, it is a discovery that looked in the wrong place, so nothing was measured',
    )
    return 2
  }
  const collected = new Map()
  const unaskable = []
  for (const pkg of packages) {
    const got = collectedBy(pkg)
    if (got.error) unaskable.push(got.error)
    else collected.set(pkg.rel, got)
  }
  const files = []
  walk(ROOT, files)
  const result = classify({ root: ROOT, entries: files, packages, collected })

  if (result.uncollected.length > 0) {
    console.error(
      `check-uncollected-tests: ${result.uncollected.length} test file(s) no config collects:`,
    )
    for (const [rel, pkg, asked] of result.uncollected.sort((a, b) => a[0].localeCompare(b[0]))) {
      console.error(`  ${rel} — ${pkg} asked ${asked.join(', ')} and none of them selected it`)
    }
  }
  if (unaskable.length > 0) {
    console.error(
      `check-uncollected-tests: ${unaskable.length} package(s) could not be asked, so this run is not a pass:`,
    )
    for (const line of unaskable) console.error(`  ${line}`)
  }
  if (result.uncollected.length === 0 && unaskable.length === 0) {
    const selected = [...collected.values()].reduce((n, e) => n + e.files.size, 0)
    console.log(
      `check-uncollected-tests: ${result.checked} test files under ${packages.length} vitest packages, every one collected (${selected} selected in total, ${result.outOfScope.length} files belong to another runner)`,
    )
  }
  if (JSON_OUT) {
    console.log(
      JSON.stringify(
        {
          packages: packages.map((p) => p.rel),
          checked: result.checked,
          uncollected: result.uncollected,
          unaskable,
          outOfScope: result.outOfScope.length,
        },
        null,
        1,
      ),
    )
  }
  // A test file no config collects is a measured finding and outranks a package that could not be
  // asked; only a run where nothing could be asked measured nothing and exits 2 (#7560, #7998).
  if (result.uncollected.length > 0) return 1
  if (unaskable.length > 0) return 2
  return 0
}

process.exit(main())
