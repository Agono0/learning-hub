// Run: node --test scripts/ci-changes.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UI_SHARDS, plan, releasePlan } from './ci-changes.mjs'

const W = [
  {
    name: '@learning-hub/core',
    dir: 'packages/core',
    deps: [],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
  {
    name: '@learning-hub/db',
    dir: 'packages/db',
    deps: ['@learning-hub/core'],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
  {
    name: '@learning-hub/ai-adapters',
    dir: 'packages/ai-adapters',
    deps: ['@learning-hub/core'],
    hasTest: false,
    hasTypecheck: true,
    vitest: false,
  },
  {
    name: '@learning-hub/web',
    dir: 'apps/web',
    deps: ['@learning-hub/ai-adapters', '@learning-hub/core', '@learning-hub/db'],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
  {
    name: '@learning-hub/cli',
    dir: 'apps/cli',
    deps: ['@learning-hub/core', '@learning-hub/db'],
    hasTest: false,
    hasTypecheck: true,
    vitest: false,
  },
  {
    name: '@learning-hub/extension',
    dir: 'apps/extension',
    deps: ['@learning-hub/core'],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
  {
    name: '@learning-hub/native',
    dir: 'apps/native',
    deps: [],
    hasTest: false,
    hasTypecheck: false,
    vitest: false,
  },
]
const run = (files, extra = {}) => plan(files, { workspaces: W, exists: () => true, ...extra })

test('docs only changes run nothing', () => {
  const r = run(['docs/product-spec/00-index.md', 'README.md'])
  assert.equal(r.docs_only, 'true')
  assert.equal(r.unit, 'false')
  assert.equal(r.e2e_mode, 'none')
  assert.equal(r.build, 'false')
  assert.equal(r.ui_mode, 'none')
})

test('no usable base or lockfile means full run', () => {
  for (const r of [
    run([], { full: true }),
    run(['package-lock.json']),
    run(['eslint.config.mjs']),
  ]) {
    assert.equal(r.full, 'true')
    assert.equal(r.e2e_mode, 'all')
    assert.equal(r.ui_mode, 'full')
    assert.equal(r.ui_total, String(UI_SHARDS))
  }
})

test('workflow and planner edits run everything', () => {
  assert.equal(run(['.github/workflows/ci.yml']).full, 'true')
  assert.equal(run(['scripts/ci-changes.mjs']).full, 'true')
})

test('native shell only: no web build, no browser suites, no e2e', () => {
  const r = run(['apps/native/src-tauri/src/focus.rs'])
  assert.equal(r.full, 'false')
  assert.equal(r.e2e_mode, 'none')
  assert.equal(r.build, 'false')
  assert.equal(r.ui_mode, 'none')
  assert.equal(r.native_bundle, 'true')
})

test('extension only: its own unit tests, nothing else', () => {
  const r = run(['apps/extension/src/capture.ts'])
  assert.deepEqual(JSON.parse(r.unit_changed), ['@learning-hub/extension'])
  // The full set a push to main runs: every workspace with a vitest suite, whatever changed.
  const unitAll = JSON.parse(r.unit_all)
  for (const w of JSON.parse(r.unit_full).concat(JSON.parse(r.unit_changed))) {
    assert.ok(unitAll.includes(w), `${w} is missing from unit_all`)
  }
  assert.equal(r.e2e_mode, 'none')
  assert.equal(r.ui_mode, 'none')
  assert.equal(r.check_api, 'false')
})

test('unit legs: one per workspace, a mode each, and no legs when there is nothing to test', () => {
  const r = run(['apps/extension/src/capture.ts'])
  const legs = JSON.parse(r.unit_legs)
  // Every workspace the job would have run is a leg, in the same order, and nothing else is: a
  // workspace missing here is a suite that silently never runs.
  assert.deepEqual(
    legs.map((l) => l.workspace),
    JSON.parse(r.unit_full).concat(JSON.parse(r.unit_changed)),
  )
  assert.deepEqual(legs, [
    { workspace: '@learning-hub/extension', mode: 'changed', wall_seconds: 300 },
  ])
  assert.equal(r.unit, 'true')

  // A push to main runs every suite whole, so no leg is on the changed selection.
  const full = run([], { full: true })
  const fullLegs = JSON.parse(full.unit_legs)
  assert.ok(fullLegs.length > 0, 'a full run must produce legs')
  assert.deepEqual(
    fullLegs.map((l) => l.mode),
    fullLegs.map(() => 'all'),
  )

  // Docs only: nothing to test, so no leg - and `unit` says so instead of leaving the job to build a
  // matrix from an empty list, which would run no job and read as a pass.
  const docs = run(['docs/product-spec/00-index.md'])
  assert.deepEqual(JSON.parse(docs.unit_legs), [])
  assert.equal(docs.unit, 'false')
})

test('core change reaches every dependent workspace', () => {
  const r = run(['packages/core/src/x.ts'])
  assert.deepEqual(JSON.parse(r.unit_changed).sort(), [
    '@learning-hub/core',
    '@learning-hub/db',
    '@learning-hub/extension',
    '@learning-hub/web',
  ])
  assert.equal(r.ui_mode, 'full')
  assert.equal(r.build, 'true')
})

test('web app code runs the web suites at full shard count', () => {
  const r = run(['apps/web/app/notes/page.tsx'])
  assert.equal(r.ui_mode, 'full')
  assert.equal(r.ui_total, String(UI_SHARDS))
  assert.equal(JSON.parse(r.ui_matrix).include.length, UI_SHARDS)
  assert.equal(r.check_api, 'true')
})

test('only new or changed browser specs run when nothing else changed', () => {
  const r = run(['apps/web/tests/ui/notes-guard.spec.ts'])
  assert.equal(r.ui_mode, 'specs')
  assert.equal(r.ui_specs, 'tests/ui/notes-guard.spec.ts')
  assert.equal(r.ui_total, '1')
  assert.equal(r.build, 'true')
})

test('a spec change next to app code falls back to the full suite', () => {
  const r = run(['apps/web/tests/ui/a.spec.ts', 'apps/web/app/page.tsx'])
  assert.equal(r.ui_mode, 'full')
})

test('a spec change next to a dependency change falls back to the full suite', () => {
  const r = run(['apps/web/tests/ui/a.spec.ts', 'packages/db/src/schema.ts'])
  assert.equal(r.ui_mode, 'full')
})

test('web unit tests only: unit suite yes, build and browser no', () => {
  const r = run(['apps/web/tests/notes-session.test.ts'])
  assert.deepEqual(JSON.parse(r.unit_changed), ['@learning-hub/web'])
  assert.equal(r.build, 'false')
  assert.equal(r.ui_mode, 'none')
  assert.equal(r.native_bundle, 'false')
})

test('a deleted spec runs nothing in the browser', () => {
  const r = run(['apps/web/tests/ui/gone.spec.ts'], { exists: () => false })
  assert.equal(r.ui_mode, 'none')
  assert.equal(r.build, 'false')
})

test('cli change runs the whole e2e suite (it is spawned, not imported)', () => {
  assert.equal(run(['apps/cli/src/index.ts']).e2e_mode, 'all')
})

test('e2e test edit runs e2e and its typecheck', () => {
  const r = run(['tests/e2e/tier1-features/notes.test.ts'])
  assert.equal(r.e2e_mode, 'changed')
  assert.equal(r.typecheck_e2e, 'true')
})

test('workflow files other than ci.yml run no tests', () => {
  const r = run(['.github/workflows/native.yml'])
  assert.equal(r.full, 'false')
  assert.equal(r.unit, 'false')
  assert.equal(r.e2e_mode, 'none')
  assert.equal(r.build, 'false')
})

test('RV-9 render sweep: app or src changes earn it, docs and packages do not', () => {
  assert.equal(run(['apps/web/app/notes/page.tsx']).render, 'true')
  assert.equal(run(['apps/web/src/ui/Menu.tsx']).render, 'true')
  assert.equal(run(['apps/web/tests/ui/notes-guard.spec.ts']).render, 'false')
  assert.equal(run(['packages/core/src/x.ts']).render, 'false')
  assert.equal(run(['docs/product-spec/00-index.md']).render, 'false')
  // The manifest itself is a record: refreshing it earns no render run.
  assert.equal(run(['docs/render-shots.json']).render, 'false')
  assert.equal(run([], { full: true }).render, 'true')
})

test('a11y behavior specs select dev without running them in production', () => {
  for (const name of ['controls', 'overlays']) {
    const r = run([`apps/web/tests/ui/accessibility-${name}.spec.ts`])
    assert.equal(r.a11y_dev, 'true')
    assert.equal(r.ui_mode, 'none')
    assert.equal(r.ui_specs, '')
  }
})
test('a11y lane follows UI code and excludes unrelated changes', () => {
  assert.equal(run(['apps/web/src/ui/Menu.tsx']).a11y_dev, 'true')
  assert.equal(run(['apps/web/src/lib/menu-navigation.ts']).a11y_dev, 'true')
  assert.equal(run(['apps/web/app/api/notes/route.ts']).a11y_dev, 'false')
  assert.equal(run(['docs/accessibility.md']).a11y_dev, 'false')
  assert.equal(run(['packages/core/src/metrics.ts']).a11y_dev, 'false')
})
test('a11y lane is absent before fixture specs land and enabled on full integrated runs', () => {
  assert.equal(run([], { full: true, exists: () => false }).a11y_dev, 'false')
  assert.equal(run([], { full: true }).a11y_dev, 'true')
})
test('mixed dev and production specs preserve the production selection', () => {
  const r = run([
    'apps/web/tests/ui/accessibility-controls.spec.ts',
    'apps/web/tests/ui/review.spec.ts',
  ])
  assert.equal(r.a11y_dev, 'true')
  assert.equal(r.ui_specs, 'tests/ui/review.spec.ts')
  assert.equal(r.ui_mode, 'specs')
})

test('an empty diff is an empty plan, and a full run is never empty', () => {
  const empty = plan([], {})
  assert.equal(empty.empty, 'true')
  assert.equal(empty.changed_count, '0')
  assert.equal(empty.code, 'false')

  const full = plan([], { full: true })
  assert.equal(full.empty, 'false', 'a full run verifies everything, so it is not an empty plan')

  const docs = plan(['docs/README.md'], {})
  assert.equal(docs.empty, 'false', 'a docs-only diff is a real diff, not an empty plan')
  assert.equal(docs.docs_only, 'true')
})

test('web is sharded, and its shards cover the suite exactly once', () => {
  // One workspace per runner was not enough for web: its own leg was still running when the unit
  // job's 30-minute wall stopped it, so the legs are split by shard. Three shards, `n/m` in the
  // form vitest takes, and no other workspace sharded until it needs it.
  const pr = JSON.parse(run(['apps/web/src/app/page.tsx']).unit_legs)
  const web = pr.filter((l) => l.workspace === '@learning-hub/web')
  assert.deepEqual(
    web.map((l) => `${l.mode} ${l.shard}`),
    ['changed 1/3', 'changed 2/3', 'changed 3/3'],
  )
  assert.ok(
    pr.every((l) => l.workspace === '@learning-hub/web' || l.shard === undefined),
    'only the sharded workspace carries a shard',
  )

  // A push to main runs the same three shards, whole.
  const main = JSON.parse(run([], { full: true }).unit_legs)
  const webMain = main.filter((l) => l.workspace === '@learning-hub/web')
  assert.deepEqual(
    webMain.map((l) => `${l.mode} ${l.shard}`),
    ['all 1/3', 'all 2/3', 'all 3/3'],
  )
})

test('every unit leg carries a wall taken from its own measurement', () => {
  // A wall set with room to spare hides the size of the suite instead of reporting it, so the wall
  // is twice the measured step of that leg, and never below five minutes for a leg that finishes in
  // seconds. Run 47539887661 measured them; web's slowest shard was 483s.
  const legs = JSON.parse(run([], { full: true }).unit_legs)
  for (const leg of legs) {
    assert.ok(leg.wall_seconds >= 300, `${leg.workspace} has no usable wall`)
    assert.ok(leg.wall_seconds < 1800, `${leg.workspace}'s wall reaches the job's backstop`)
  }
  const web = legs.find((l) => l.workspace === '@learning-hub/web')
  assert.equal(
    web.wall_seconds,
    1020,
    'web: twice its slowest measured shard, rounded up to a minute',
  )
  const core = legs.find((l) => l.workspace === '@learning-hub/core')
  assert.equal(core.wall_seconds, 1140)
})
// release-ci.yml's job gates. One line per job, from the same classification, so a release run
// skips only what the changed paths cannot reach.
const release = (files, extra = {}) =>
  releasePlan(files, { workspaces: W, exists: () => true, ...extra })
const RELEASE_JOBS = [
  'static',
  'lint',
  'checks',
  'unit',
  'dom',
  'e2e',
  'build',
  'export',
  'render',
  'ui',
  'ui_dev_share',
  'prod_checks',
  'route_sweep',
  'ui_dev_a11y',
]

test('release plan: docs only runs no job at all', () => {
  const r = release(['docs/ci-notes.md'])
  assert.equal(r.scope, 'affected')
  for (const job of RELEASE_JOBS) assert.equal(r[job], 'false', job)
})

test('release plan: a lockfile, the workflow, the planner or no base runs every job', () => {
  for (const [files, extra] of [
    [['bun.lock'], {}],
    [['.github/workflows/release-ci.yml'], {}],
    [['scripts/ci-changes.mjs'], {}],
    [[], { full: true }],
  ]) {
    const r = release(files, extra)
    assert.equal(r.scope, 'full', files.join(',') || 'no base')
    for (const job of RELEASE_JOBS) assert.equal(r[job], 'true', `${job} for ${files.join(',')}`)
  }
})

test('release plan: native shell only builds the export, never the browser suites', () => {
  const r = release(['apps/native/src-tauri/src/focus.rs'])
  assert.equal(r.export, 'true')
  for (const job of ['ui', 'build', 'render', 'route_sweep', 'dom', 'e2e', 'prod_checks']) {
    assert.equal(r[job], 'false', job)
  }
})

test('release plan: web UI code runs every job that looks at the web app', () => {
  const r = release(['apps/web/src/ui/Menu.tsx'])
  for (const job of RELEASE_JOBS) assert.equal(r[job], 'true', job)
})

test('release plan: one changed spec runs one shard and skips the dev-only lanes', () => {
  const r = release(['apps/web/tests/ui/notes-guard.spec.ts'])
  assert.equal(r.ui, 'true')
  assert.equal(r.ui_mode, 'specs')
  assert.equal(r.build, 'true')
  for (const job of ['ui_dev_share', 'prod_checks', 'render', 'route_sweep', 'ui_dev_a11y']) {
    assert.equal(r[job], 'false', job)
  }
})

test('release plan: a cli change runs the e2e suite, not the browser suites', () => {
  const r = release(['apps/cli/src/index.ts'])
  assert.equal(r.e2e, 'true')
  for (const job of ['ui', 'build', 'render', 'prod_checks']) assert.equal(r[job], 'false', job)
})

test('release plan: export-only turns off every job but the export guard', () => {
  // What a push to main asks for (release-ci.yml, `on.push` -> the plan job's --export-only). The
  // trigger's `paths:` filter already said the change can reach the static export, so the export
  // job is the only one worth a runner. A second 'true' here means a main push quietly became a
  // release run again.
  const r = release(['apps/web/src/ui/Menu.tsx'], { exportOnly: true })
  assert.equal(r.export, 'true')
  assert.equal(r.scope, 'export-only')
  assert.equal(r.ui_mode, 'none')
  for (const job of RELEASE_JOBS.filter((j) => j !== 'export')) assert.equal(r[job], 'false', job)
})

test('release plan: export-only does not depend on what changed', () => {
  for (const files of [[], ['docs/readme.md'], ['apps/web/src/ui/Menu.tsx']]) {
    assert.equal(release(files, { exportOnly: true }).export, 'true')
  }
})

// The five small workspaces finish in 31 seconds between them (run 47539887661: cli 7s, extension
// 2s, mcp 11s, server 5s, worker 6s) and each still held a runner for its whole job. One leg runs
// the five in turn and gives four runners back to the pool. Every member still reports its own
// result: the leg fails at the end naming every member that failed.
const SMALL = [
  {
    name: '@learning-hub/cli',
    dir: 'apps/cli',
    deps: [],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
  {
    name: '@learning-hub/extension',
    dir: 'apps/extension',
    deps: [],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
  {
    name: '@learning-hub/mcp',
    dir: 'apps/mcp',
    deps: [],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
  {
    name: '@learning-hub/server',
    dir: 'apps/server',
    deps: [],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
  {
    name: '@learning-hub/worker',
    dir: 'apps/worker',
    deps: [],
    hasTest: true,
    hasTypecheck: true,
    vitest: true,
  },
]

test('the small workspaces share one leg, and every member is still reported', () => {
  const r = plan([], { workspaces: SMALL, exists: () => true, full: true })
  const legs = JSON.parse(r.unit_legs)
  assert.equal(legs.length, 1, 'five small workspaces, one leg')
  const leg = legs[0]
  assert.deepEqual(
    leg.members,
    SMALL.map((w) => w.name),
    'every member is in the leg',
  )
  assert.equal(leg.mode, 'all')
  assert.equal(leg.wall_seconds, 300, 'twice the measured 31s, at the five-minute floor')
  // A workspace in two legs is work paid for twice.
  for (const member of leg.members) {
    assert.equal(
      legs.filter((l) => l.workspace === member).length,
      0,
      `${member} has a leg of its own as well as the group`,
    )
  }
})

test('a change to one member keeps that member its own leg, not a group of one', () => {
  const r = plan(['apps/mcp/src/tool.ts'], { workspaces: SMALL, exists: () => true })
  const legs = JSON.parse(r.unit_legs)
  assert.deepEqual(
    legs.map((l) => l.workspace),
    ['@learning-hub/mcp'],
  )
  assert.equal(legs[0].members, undefined)
})

test('grouping keeps a big workspace out of the small leg', () => {
  // web is the workspace that needed sharding; it must never be folded in with the seconds-long ones.
  const legs = JSON.parse(run([], { full: true }).unit_legs)
  const grouped = legs.find((l) => l.members)
  assert.equal(grouped, undefined, 'no group in the fixture: only extension has tests there')
  const web = legs.filter((l) => l.workspace === '@learning-hub/web')
  assert.ok(web.length > 1, 'web is still sharded')
  assert.ok(
    web.every((l) => l.shard),
    'each web leg carries its shard',
  )
})
test('a fixture change selects the tests that read it, which the import graph never would', () => {
  const r = run(['packages/db/tests/fixtures/schema-ddl.snapshot.sql'])
  assert.deepEqual(JSON.parse(r.unit_fixture_tests), [
    '@learning-hub/db\ttests/schema-ddl-snapshot.test.ts',
  ])
  // The workspace still runs its changed selection as before; the reader is added, not substituted.
  // The changed set also carries every workspace that depends on db, so it is a superset of it.
  assert.ok(JSON.parse(r.unit_changed).includes('@learning-hub/db'))
  assert.equal(r.full, 'false')
})

test('a web fixture change names every test that reads it', () => {
  const r = run(['apps/web/tests/fixtures/undeclared-routes.json'])
  assert.deepEqual(JSON.parse(r.unit_fixture_tests), [
    '@learning-hub/web\ttests/route-access.test.ts',
    '@learning-hub/web\ttests/tokens-removed.test.ts',
  ])
})

test('an unlisted fixture runs its whole workspace instead of passing unmeasured', () => {
  const r = run(['apps/web/tests/fixtures/brand-new-baseline.json'])
  assert.deepEqual(JSON.parse(r.unit_fixture_tests), [])
  assert.ok(JSON.parse(r.unit_full).includes('@learning-hub/web'))
  assert.equal(r.unit, 'true')
})

test('no fixture changed means no fixture readers and no extra full set', () => {
  const r = run(['apps/web/src/app/page.tsx'])
  assert.deepEqual(JSON.parse(r.unit_fixture_tests), [])
  assert.deepEqual(JSON.parse(r.unit_full), [])
})
