// The CI planner against its own invariants, over synthetic changed-file sets. It imports the real
// plan() and readWorkspaces(), not a copy, so a change to the planner is judged by this.
// Run: node --test scripts/check-plan-shape.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plan, readWorkspaces } from './ci-changes.mjs'

const workspaces = readWorkspaces()
const names = new Set(workspaces.map((w) => w.name))
const list = (value) => JSON.parse(value)
const allNames = (p) =>
  [p.typecheck_workspaces, p.unit_full, p.unit_changed, p.unit_all].flatMap(list)

test('readWorkspaces found the monorepo, so the checks below are not vacuous', () => {
  assert.ok(workspaces.length >= 5, `found ${workspaces.length} workspaces`)
  assert.ok(names.has('@learning-hub/web'))
  assert.ok(names.has('@learning-hub/db'))
})

test('a code diff is never called empty', () => {
  const p = plan(['apps/web/src/lib/auth.ts'], { workspaces })
  assert.equal(p.empty, 'false')
  assert.equal(p.code, 'true')
  assert.equal(p.changed_count, '1')
})

test('a diff with no files is empty and schedules nothing', () => {
  const p = plan([], { workspaces })
  assert.equal(p.empty, 'true')
  assert.equal(p.unit, 'false')
  assert.equal(p.render, 'false')
  assert.equal(p.ui_mode, 'none')
})

test('docs only is a real diff that runs no unit suite', () => {
  const p = plan(['docs/security/authorisation-map.md'], { workspaces })
  assert.equal(p.empty, 'false')
  assert.equal(p.docs_only, 'true')
  assert.equal(p.unit, 'false')
  assert.deepEqual(list(p.unit_full), [])
  assert.deepEqual(list(p.unit_changed), [])
})

test('every workspace a plan names exists', () => {
  for (const files of [
    ['apps/web/src/lib/auth.ts'],
    ['packages/db/src/index.ts'],
    ['packages/core/src/index.ts'],
    ['scripts/ci-changes.mjs'],
  ]) {
    for (const n of allNames(plan(files, { workspaces })))
      assert.ok(names.has(n), `${n} is not a workspace`)
  }
})

test('unit true names at least one workspace to run', () => {
  for (const files of [
    ['apps/web/src/lib/auth.ts'],
    ['packages/core/src/index.ts'],
    ['scripts/ci-changes.mjs'],
  ]) {
    const p = plan(files, { workspaces })
    if (p.unit === 'true') assert.ok(list(p.unit_full).length + list(p.unit_changed).length > 0)
  }
})

test('a full run covers exactly the workspaces that have a test script', () => {
  const p = plan(['package.json'], { workspaces })
  assert.equal(p.full, 'true')
  const runnable = workspaces.filter((w) => w.hasTest).map((w) => w.name)
  const ran = [...list(p.unit_full), ...list(p.unit_changed)]
  assert.deepEqual([...ran].sort(), [...runnable].sort())
})

test('a db change reaches db and the workspaces that depend on it', () => {
  const p = plan(['packages/db/src/index.ts'], { workspaces })
  const reached = new Set(allNames(p))
  assert.ok(reached.has('@learning-hub/db') || p.unit === 'false', 'db is not reached')
  const dependents = workspaces.filter((w) => w.deps.includes('@learning-hub/db') && w.hasTest)
  for (const w of dependents)
    assert.ok(reached.has(w.name), `${w.name} depends on db and was not reached`)
})

test('the same files plan the same way twice', () => {
  const files = ['apps/web/src/lib/auth.ts', 'packages/core/src/index.ts', 'docs/a.md']
  assert.deepEqual(plan(files, { workspaces }), plan([...files], { workspaces }))
  assert.deepEqual(plan(files, { workspaces }), plan([...files].reverse(), { workspaces }))
})
