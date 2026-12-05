// Run: node --test scripts/ci-changes.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UI_SHARDS, plan } from './ci-changes.mjs'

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
