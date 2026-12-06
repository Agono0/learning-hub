/**
 * Path-aware CI planner. Run via `npm run ci:changes`.
 *
 * Reads the list of files a push or pull request changed and decides which CI
 * jobs have to run, so a change only pays for the checks that can be affected
 * by it. The workflow (.github/workflows/ci.yml) only consumes the outputs;
 * every decision lives here so it can be unit-tested (scripts/ci-changes.test.mjs).
 *
 * Usage:
 *   node scripts/ci-changes.mjs --base <sha> [--head <ref>] [--github-output]
 *   node scripts/ci-changes.mjs --base <sha> --list lint|format|specs
 *   node scripts/ci-changes.mjs --full            (no usable base: run everything)
 *   node scripts/ci-changes.mjs --release --export-only   (a push to main: the export job alone)
 *
 * Safety rules (a wrong "skip" is worse than a slow run):
 *   - an unknown top-level file, a lockfile, a root config, or this planner and
 *     the workflow itself => run EVERYTHING ("full")
 *   - a workspace pulls in every workspace that depends on it (from package.json)
 *   - a missing or unusable base => full
 *   - spec names that go into a shell command are validated; anything odd => full
 */
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

/** Shard count used for a full Playwright run (ports 3100 + n - 1). */
export const UI_SHARDS = 4

/**
 * Shards per workspace for the unit job. A workspace not listed here runs as a single leg.
 *
 * @learning-hub/web is listed because it outgrew a runner: 1,538 test files, and on a runner of
 * its own it was still going when the unit job's 30-minute wall stopped it on 2026-12-05, so every
 * unit job that night ended `cancelled` and no baseline existed to judge a pull request against.
 */
export const UNIT_SHARDS = { '@learning-hub/web': 3 }

/**
 * How long each unit leg's test step took, in seconds, measured in run 47539887661 on 2026-12-05,
 * the first sharded run: ten legs, and every one of them finished. A leg's wall is twice its own
 * measurement, rounded up to the next minute. A leg that doubles its cost is a regression worth
 * failing on, and a wall with more room than that hides the size of the suite instead of reporting
 * it. The job's 30-minute timeout stays above every one of these as a backstop, because a job
 * stopped by its own wall concludes `cancelled`, which says nothing about whether the tests passed:
 * that is how eight unit jobs in a row produced no verdict.
 */
export const UNIT_WALL_BASIS_SECONDS = {
  '@learning-hub/web': 483, // the slowest of the three shards, 8m03s
  '@learning-hub/core': 564, // 9m24s
  '@learning-hub/db': 637, // 10m37s
  '@learning-hub/cli': 7,
  '@learning-hub/extension': 2,
  '@learning-hub/mcp': 11,
  '@learning-hub/server': 5,
  '@learning-hub/worker': 6,
}

/**
 * The wall a leg runs under: twice its measured step, never below five minutes. A workspace with no
 * measurement gets the job's backstop minus a minute, which marks a leg nothing has ever timed.
 */
export function unitWallSeconds(workspace) {
  const measured = UNIT_WALL_BASIS_SECONDS[workspace]
  if (!measured) return 1740
  return Math.max(300, Math.ceil((measured * 2) / 60) * 60)
}

/**
 * Workspaces that share one leg because a runner each costs more than their suites do.
 *
 * Measured in run 47539887661: cli 7s, extension 2s, mcp 11s, server 5s, worker 6s of test step,
 * and each still held a runner for 23-38s once checkout, install and db:push are counted. Five
 * runners per pull request bought 31 seconds of work between them. One leg runs the same five in
 * 31 seconds and gives four runners back to the pool, which is what the merge queue is short of.
 *
 * A workspace belongs here when its own measured step is seconds long, not when the list looks
 * tidy: the group's wall is the sum of those measurements, set the same way a shard's is.
 */
export const UNIT_GROUPED = {
  'small workspaces': [
    '@learning-hub/cli',
    '@learning-hub/extension',
    '@learning-hub/mcp',
    '@learning-hub/server',
    '@learning-hub/worker',
  ],
}

/**
 * The legs one workspace contributes: one per shard, or a single unsharded leg.
 * `shard` is vitest's own `n/m` form, so the leg passes it through unchanged.
 */
function legsFor(workspace, mode) {
  const shards = UNIT_SHARDS[workspace] ?? 1
  const wall_seconds = unitWallSeconds(workspace)
  if (shards <= 1) return [{ workspace, mode, wall_seconds }]
  return Array.from({ length: shards }, (_, i) => ({
    workspace,
    mode,
    shard: `${i + 1}/${shards}`,
    wall_seconds,
  }))
}

/**
 * The legs a set of workspaces needs, with the grouped ones collapsed into a single leg that runs
 * each member in turn. Every member still reports its own result: the leg fails at the end with the
 * list of members that failed, so one red cannot hide another, which is the whole reason a leg per
 * workspace existed.
 */
function legsForAll(workspaces, mode) {
  const legs = []
  const claimed = new Set()
  for (const [label, members] of Object.entries(UNIT_GROUPED)) {
    const present = members.filter((w) => workspaces.includes(w))
    if (present.length === 0) continue
    present.forEach((w) => claimed.add(w))
    if (present.length === 1) {
      legs.push(...legsFor(present[0], mode))
      continue
    }
    const measured = present.reduce((sum, w) => sum + (UNIT_WALL_BASIS_SECONDS[w] ?? 0), 0)
    legs.push({
      workspace: label,
      members: present,
      mode,
      wall_seconds: Math.max(300, Math.ceil((measured * 2) / 60) * 60),
    })
  }
  for (const workspace of workspaces)
    if (!claimed.has(workspace)) legs.push(...legsFor(workspace, mode))
  return legs
}

const UI_BASE_PORT = 3100

const DOC_RE = /^docs\/|\.md$/i
export const A11Y_DEV_SPECS = [
  'tests/ui/accessibility-controls.spec.ts',
  'tests/ui/accessibility-overlays.spec.ts',
]
const SAFE_SPEC_RE = /^tests\/ui\/[A-Za-z0-9._-]+\.spec\.ts$/

/**
 * Fixtures a test reads by path instead of importing.
 *
 * `--changed` selects test files by import graph, so a change to one of these files selects no
 * test at all and the workspace reports pass having run none of its guards. On 2026-12-05 a PR
 * whose whole subject was `packages/db/tests/fixtures/schema-ddl.snapshot.sql` planned
 * `@learning-hub/db` and passed while `schema-ddl-snapshot.test.ts` never ran.
 *
 * Each entry names the fixture and the tests that read it, so a fixture change runs its readers
 * explicitly. A file under a `tests/fixtures/` directory with no entry here is not guessed at:
 * its workspace runs its whole suite instead, because a wrong skip is worse than a slow run.
 */
export const FIXTURE_READERS = [
  {
    fixture: 'packages/db/tests/fixtures/schema-ddl.snapshot.sql',
    tests: [{ workspace: '@learning-hub/db', test: 'tests/schema-ddl-snapshot.test.ts' }],
  },
  {
    fixture: 'apps/web/tests/fixtures/route-wiring-baseline.json',
    tests: [{ workspace: '@learning-hub/web', test: 'tests/route-wiring.test.ts' }],
  },
  {
    fixture: 'apps/web/tests/fixtures/routes-without-principal.json',
    tests: [
      { workspace: '@learning-hub/web', test: 'tests/every-route-requires-a-principal.test.ts' },
    ],
  },
  {
    fixture: 'apps/web/tests/fixtures/undeclared-routes.json',
    tests: [
      { workspace: '@learning-hub/web', test: 'tests/route-access.test.ts' },
      { workspace: '@learning-hub/web', test: 'tests/tokens-removed.test.ts' },
    ],
  },
  {
    fixture: 'apps/web/tests/fixtures/unguarded-handlers.json',
    tests: [{ workspace: '@learning-hub/web', test: 'tests/route-principal-posture.test.ts' }],
  },
]

/** A path under any `tests/fixtures/` directory, whatever workspace it belongs to. */
const FIXTURE_PATH_RE = /\/tests\/fixtures\//

/** Workspaces whose changes cannot affect the web app or the API e2e suite. */
const ISOLATED = new Set(['@learning-hub/native', '@learning-hub/extension'])
/** Workspaces whose behaviour the e2e suite only reaches by spawning a process. */
const SPAWNED = new Set(['@learning-hub/cli', '@learning-hub/mcp', '@learning-hub/server'])

export function readWorkspaces(root = ROOT) {
  const out = []
  for (const group of ['packages', 'apps']) {
    const dir = join(root, group)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) {
      const file = join(dir, name, 'package.json')
      if (!existsSync(file)) continue
      const pkg = JSON.parse(readFileSync(file, 'utf8'))
      const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
      out.push({
        name: pkg.name,
        dir: `${group}/${name}`,
        deps: deps.filter((d) => d.startsWith('@learning-hub/')),
        hasTest: Boolean(pkg.scripts?.test),
        hasTypecheck: Boolean(pkg.scripts?.typecheck),
        vitest: /vitest/.test(pkg.scripts?.test ?? ''),
      })
    }
  }
  return out
}

function ownerOf(file, workspaces) {
  return workspaces.find((w) => file.startsWith(`${w.dir}/`))
}

function isFullTrigger(file) {
  if (file === '.github/workflows/ci.yml') return true
  if (file === 'scripts/ci-changes.mjs' || file === 'scripts/ci-changes.test.mjs') return true
  // Root-level files other than docs: lockfile, package.json, tsconfig, eslint,
  // prettier, vitest, commitlint, husky... anything unknown is treated as global.
  if (!file.includes('/') && !DOC_RE.test(file)) return true
  if (file.startsWith('.husky/')) return true
  if (file.startsWith('tests/') && !file.startsWith('tests/e2e/')) return true
  return false
}

/**
 * @param {string[]} files changed files, repo-relative, forward slashes
 * @param {{workspaces?: ReturnType<typeof readWorkspaces>, full?: boolean, exists?: (f: string) => boolean}} [opts]
 */
export function plan(files, opts = {}) {
  const workspaces = opts.workspaces ?? readWorkspaces()
  const exists = opts.exists ?? ((f) => existsSync(join(ROOT, f)))
  const changed = [...new Set(files.filter(Boolean))]
  const nonDocs = changed.filter((f) => !DOC_RE.test(f))

  const full = Boolean(opts.full) || nonDocs.some(isFullTrigger)
  const e2eTouched = nonDocs.some((f) => f.startsWith('tests/e2e/'))
  const e2eHelpersTouched = nonDocs.some(
    (f) => f.startsWith('tests/e2e/helpers/') || /tsconfig|config/.test(f.split('/').pop() ?? ''),
  )

  // Workspaces changed directly, then everything that depends on them.
  const closure = (seed) => {
    const set = new Set(seed)
    for (let grew = true; grew;) {
      grew = false
      for (const w of workspaces) {
        if (!set.has(w.name) && w.deps.some((d) => set.has(d))) {
          set.add(w.name)
          grew = true
        }
      }
    }
    return set
  }
  const direct = new Set()
  for (const f of nonDocs) {
    const w = ownerOf(f, workspaces)
    if (w) direct.add(w.name)
  }
  const affected = closure(direct)
  const all = workspaces.map((w) => w.name)
  const active = full ? new Set(all) : affected

  const code = full || nonDocs.length > 0
  // Only scripts, workflows and templates changed (no workspace code): static checks, no tests.
  const noCodeTests = !full && direct.size === 0 && !e2eTouched

  const typecheckWorkspaces = workspaces
    .filter((w) => w.hasTypecheck && active.has(w.name))
    .map((w) => w.name)
  const unitWorkspaces = workspaces.filter((w) => w.hasTest && active.has(w.name))
  // Fixtures are read by path, so the import graph cannot select their readers.
  const fixtureTests = []
  const unmappedFixtureWorkspaces = new Set()
  for (const file of nonDocs.filter((f) => FIXTURE_PATH_RE.test(f))) {
    const entry = FIXTURE_READERS.find((e) => e.fixture === file)
    if (!entry) {
      const w = ownerOf(file, workspaces)
      if (w) unmappedFixtureWorkspaces.add(w.name)
      continue
    }
    for (const t of entry.tests) fixtureTests.push(`${t.workspace}\t${t.test}`)
  }

  const unitFull = unitWorkspaces
    .filter((w) => full || !w.vitest || unmappedFixtureWorkspaces.has(w.name))
    .map((w) => w.name)
  const unitChanged = unitWorkspaces.filter((w) => !full && w.vitest).map((w) => w.name)
  // Every workspace that has a vitest suite, whatever changed. A push to main runs this set
  // instead of the changed-file selection: `--changed` picks test files by import graph, so a
  // test that scans the tree (the route baseline, the architecture guard) is never selected by
  // the change that breaks it. #1384 added a route at 03:37 and main stayed red until a batch
  // happened to touch apps/web.
  const unitAll = workspaces.filter((w) => w.hasTest && w.vitest).map((w) => w.name)
  // One leg per workspace, so no runner ever reports for another one. `mode` says how that leg runs:
  // a push to main runs the suite whole, a pull request runs the selection. The legs are the single
  // source of `unit`, so a plan cannot say there are tests to run and then produce no leg to run
  // them in - an empty matrix runs no job at all, and a job that never runs reads as a pass.
  // A workspace whose suite outgrows the job's wall is split into shards, each its own leg. One
  // workspace per runner was not enough for web, so the shard count lives beside the plan that
  // builds the legs rather than in the workflow, where a leg could not be tested.
  const unitLegs = [...legsForAll(unitFull, 'all'), ...legsForAll(unitChanged, 'changed')]

  // e2e (vitest, API/CLI/MCP tiers).
  let e2eMode = 'none'
  if (full || e2eHelpersTouched) e2eMode = 'all'
  else if ([...active].some((n) => SPAWNED.has(n))) e2eMode = 'all'
  else if (e2eTouched || [...active].some((n) => !ISOLATED.has(n))) e2eMode = 'changed'
  if (noCodeTests) e2eMode = 'none'

  // Web build and browser suites.
  const webName = '@learning-hub/web'
  const webAffected = active.has(webName)
  // A web change counts as "app code" unless it is a spec or a vitest unit test:
  // those never change what the browser suites render.
  const webSrcChanged =
    full ||
    nonDocs.some((f) => {
      if (!f.startsWith('apps/web/')) return false
      if (!f.startsWith('apps/web/tests/')) return true
      if (f.startsWith('apps/web/tests/ui/') || f.startsWith('apps/web/tests/smoke/')) {
        return !(f.endsWith('.spec.ts') && SAFE_SPEC_RE.test(f.slice('apps/web/'.length)))
      }
      return false
    })
  const others = new Set([...direct].filter((n) => n !== webName))
  const depChanged = closure(others).has(webName)
  const specsOnly = !full && !depChanged && webAffected && !webSrcChanged
  const specFiles = nonDocs.filter(
    (f) => f.startsWith('apps/web/tests/ui/') && f.endsWith('.spec.ts'),
  )
  const specs = specFiles
    .map((f) => f.slice('apps/web/'.length))
    .filter((f) => exists(`apps/web/${f}`))
  const specsSafe = specs.every((s) => SAFE_SPEC_RE.test(s))

  let uiMode = 'none'
  let uiSpecs = []
  if (webAffected) {
    if (specsOnly && specsSafe) {
      uiMode = specs.length > 0 ? 'specs' : 'none'
      uiSpecs = specs
    } else {
      uiMode = 'full'
    }
  }
  const a11yTouched = nonDocs.some(
    (f) =>
      A11Y_DEV_SPECS.includes(f.slice('apps/web/'.length)) ||
      /^apps\/web\/(src\/(ui|components|lib)\/|app\/dev\/accessibility-)/.test(f) ||
      f.startsWith('apps/web/playwright'),
  )
  const a11yDev = (full || a11yTouched) && A11Y_DEV_SPECS.some((s) => exists(`apps/web/${s}`))
  uiSpecs = uiSpecs.filter((s) => !A11Y_DEV_SPECS.includes(s))
  if (uiMode === 'specs' && uiSpecs.length === 0) uiMode = 'none'
  const shards = uiMode === 'full' ? UI_SHARDS : uiMode === 'specs' ? 1 : 0
  const matrix = {
    include: Array.from({ length: shards }, (_, i) => ({ shard: i + 1, port: UI_BASE_PORT + i })),
  }
  // The production build is only needed when a browser suite will consume it.
  const build = uiMode !== 'none'
  // Static export for the native shell: only when the web app or the shell inputs change.
  const nativeBundle =
    full || webSrcChanged || depChanged || [...direct].includes('@learning-hub/native')

  // RV-9: the render sweep earns a run when a page or the code under it moves
  // (apps/web/app or apps/web/src, per the task text). docs/render-shots.json
  // stays docs-only on purpose: a manifest refresh is a record, not a change.
  const render =
    full || nonDocs.some((f) => f.startsWith('apps/web/app/') || f.startsWith('apps/web/src/'))

  // `empty` means the plan verified nothing: no file changed, so every path-gated job skips. It is
  // distinct from docs_only, which is a real diff that only touches documentation. A full run is
  // never empty - it verifies everything by construction.
  const empty = !full && changed.length === 0
  return {
    a11y_dev: String(a11yDev),
    empty: String(empty),
    changed_count: String(changed.length),
    web_affected: String(webAffected),
    docs_only: String(!code),
    code: String(code),
    full: String(full),
    typecheck_workspaces: JSON.stringify(typecheckWorkspaces),
    typecheck_e2e: String(full || e2eMode !== 'none'),
    unit_full: JSON.stringify(unitFull),
    unit_changed: JSON.stringify(unitChanged),
    unit_all: JSON.stringify(unitAll),
    unit_legs: JSON.stringify(unitLegs),
    unit: String(unitLegs.length > 0),
    unit_fixture_tests: JSON.stringify([...new Set(fixtureTests)]),
    e2e_mode: e2eMode,
    check_api: String(full || webAffected),
    build: String(build),
    ui_mode: uiMode,
    ui_specs: uiSpecs.join(' '),
    ui_total: String(shards),
    ui_matrix: JSON.stringify(matrix),
    native_bundle: String(nativeBundle),
    render: String(render),
  }
}

/**
 * The release pipeline's job gates, from the same classification as the push/PR planner above.
 *
 * release-ci.yml runs every job it has on a tag; on a manual dispatch it asks this function which
 * jobs the branch's own diff can affect. The mapping is one line per job and is meant to be read
 * against the job list in release-ci.yml:
 *
 *   job           runs when
 *   static        any non-docs change (typecheck)
 *   lint          any non-docs change (eslint + prettier, cached by file content)
 *   checks        any non-docs change (the repo-check runner)
 *   unit          a workspace with a test script is affected, or full
 *   dom           the web app or a package it depends on is affected (happy-dom suite)
 *   e2e           the e2e tier is affected, or a spawned workspace (cli, mcp, server, worker) moved
 *   build         a browser suite will consume the production build
 *   export        the web app, its dependencies or the native shell moved
 *   render        apps/web/app or apps/web/src moved (the route sweep and pixel baselines)
 *   ui            the browser suite runs in full or one-spec mode
 *   ui_dev_share  a full browser run (the share wizard needs dev mode, not the production build)
 *   prod_checks   a full browser run (production visual pass + pinned-fetch smoke)
 *   route_sweep   the same paths as render
 *   ui_dev_a11y   a full run, or a change under the a11y fixtures / UI source they exercise
 *
 * The safe default is the same as the planner's: a lockfile, a root config, an unknown root file,
 * this script, release-ci.yml itself, or no usable base runs every job. A wrong skip is worse than
 * a slow run, and this function is the only place a release run decides to skip anything.
 *
 * @param {string[]} files changed files, repo-relative, forward slashes
 * @param {{workspaces?: ReturnType<typeof readWorkspaces>, full?: boolean, exists?: (f: string) => boolean}} [opts]
 */
export function releasePlan(files, opts = {}) {
  // This workflow and the setup action every job uses are part of the pipeline's own definition,
  // so a change to either one runs every job. (ci.yml keeps its own narrower rule for its own
  // file: see isFullTrigger.)
  const selfChanged = [...new Set(files)].some(
    (f) => f === '.github/workflows/release-ci.yml' || f.startsWith('.github/actions/'),
  )
  const base = plan(files, selfChanged ? { ...opts, full: true } : opts)
  const yes = (v) => String(v === true || v === 'true')
  const full = base.full === 'true'
  const uiFull = base.ui_mode === 'full'
  const out = {
    scope: full ? 'full' : 'affected',
    static: yes(base.code),
    lint: yes(base.code),
    checks: yes(base.code),
    unit: yes(base.unit),
    dom: yes(base.web_affected),
    e2e: yes(base.e2e_mode !== 'none'),
    build: yes(base.build),
    export: yes(base.native_bundle),
    render: yes(base.render),
    ui: yes(base.ui_mode !== 'none'),
    ui_dev_share: yes(uiFull),
    prod_checks: yes(uiFull),
    route_sweep: yes(base.render),
    ui_dev_a11y: yes(base.a11y_dev),
    ui_mode: base.ui_mode,
  }
  if (!opts.exportOnly) return out
  // A push to main exists for one reason: prove that the static export still builds from this tree
  // and still ships no raw translation keys. The trigger's `paths:` filter is the gate that says a
  // changed file can reach the export (release-ci.yml, `on.push.paths`), so `export` is the only
  // job that has to run; every other job here belongs to a release. If this ever returns a second
  // 'true', a main push has quietly turned back into a release run.
  const off = Object.fromEntries(Object.keys(out).map((k) => [k, 'false']))
  return { ...off, scope: 'export-only', export: 'true', ui_mode: 'none' }
}

const LINTABLE = /\.(?:[cm]?[jt]sx?)$/
const FORMATTABLE = /\.(?:[cm]?[jt]sx?|json|css|ya?ml|md|mdx|html)$/

function diffFiles(base, head) {
  const out = execFileSync(
    'git',
    ['diff', '--name-only', '--no-renames', '--diff-filter=ACMRTD', base, head],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
  return out.split('\n').filter(Boolean)
}

function parseArgs(argv) {
  const args = { head: 'HEAD' }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--base') args.base = argv[++i]
    else if (a === '--head') args.head = argv[++i]
    else if (a === '--list') args.list = argv[++i]
    else if (a === '--full') args.full = true
    else if (a === '--github-output') args.githubOutput = true
    else if (a === '--release') args.release = true
    else if (a === '--export-only') args.exportOnly = true
    else throw new Error(`unknown argument: ${a}`)
  }
  return args
}

function main() {
  const args = parseArgs(process.argv.slice(2))

  if (args.exportOnly) {
    // No diff and no base: `paths:` on the push trigger has already decided this run can reach the
    // export, so there is nothing to work out. Prints the same shape as a normal plan.
    const result = releasePlan([], { exportOnly: true })
    const lines = Object.entries(result).map(([k, v]) => `${k}=${v}`)
    for (const l of lines) console.log(l)
    if (args.githubOutput && process.env.GITHUB_OUTPUT) {
      appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`)
    }
    return
  }

  let files = []
  let full = Boolean(args.full)
  const base = args.base
  if (!full && (!base || /^0+$/.test(base))) full = true
  if (!full) {
    try {
      files = diffFiles(base, args.head)
    } catch {
      full = true
    }
  }

  if (args.list) {
    const live = files.filter((f) => existsSync(join(ROOT, f)))
    const pick =
      args.list === 'lint'
        ? live.filter((f) => LINTABLE.test(f))
        : args.list === 'format'
          ? live.filter((f) => FORMATTABLE.test(f))
          : []
    process.stdout.write(`${pick.join('\n')}${pick.length ? '\n' : ''}`)
    return
  }

  const result = args.release ? releasePlan(files, { full }) : plan(files, { full })
  const lines = Object.entries(result).map(([k, v]) => `${k}=${v}`)
  console.log(`files changed: ${files.length}${full ? ' (full run)' : ''}`)
  for (const l of lines) console.log(l)
  if (args.githubOutput && process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`)
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
