import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  BUILD,
  MEMBERS,
  NOT_IN_RUNNER,
  TOOLS,
  classify,
  firstLines,
  missingTools,
  renderTable,
} from './run-checks.mjs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

test('exit 0 passes, a nonzero exit is a finding', () => {
  assert.equal(classify({ exitCode: 0, output: '' }), 'pass')
  assert.equal(classify({ exitCode: 1, output: '3 findings' }), 'FAIL')
})

test('a step that dies before its own code runs is NO-START, not FAIL and not a skip', () => {
  assert.equal(
    classify({ exitCode: 1, output: 'Error [ERR_MODULE_NOT_FOUND]: Cannot find module x' }),
    'NO-START',
  )
  assert.equal(classify({ exitCode: 126, output: '' }), 'NO-START')
  assert.equal(classify({ spawnError: new Error('boom'), exitCode: null, output: '' }), 'NO-START')
  assert.equal(classify({ exitCode: 1, output: 'error: Script not found "x"' }), 'NO-START')
})

test('a timeout is a failure', () => {
  assert.equal(classify({ timedOut: true, exitCode: null, output: '' }), 'FAIL')
})

test('the table counts the three states apart', () => {
  const t = renderTable([
    { name: 'a', state: 'pass', exitCode: 0, ms: 1000 },
    { name: 'b', state: 'FAIL', exitCode: 1, ms: 1000 },
    { name: 'c', state: 'NO-START', exitCode: 1, ms: 1000 },
  ])
  assert.match(t, /3 steps: 1 pass, 1 FAIL, 1 NO-START/)
})

test('firstLines drops blank lines and the bun echo line', () => {
  assert.deepEqual(firstLines('$ node x\n\nfirst\nsecond', 5), ['first', 'second'])
})

test('check:members is the runner, so the chain cannot come back', () => {
  assert.equal(pkg.scripts['check:members'], 'node scripts/run-checks.mjs')
})

test('every runner step is a real npm script and none is listed twice', () => {
  const all = [...MEMBERS, ...BUILD]
  assert.equal(new Set(all).size, all.length)
  for (const s of all) assert.ok(pkg.scripts[s], `${s} is not an npm script`)
})

test('every check:/test: script is a runner step or has a stated reason not to be', () => {
  const inRunner = new Set([...MEMBERS, ...BUILD])
  for (const name of Object.keys(pkg.scripts)) {
    if (!/^(check|test)(:|$)/.test(name)) continue
    assert.ok(
      inRunner.has(name) || NOT_IN_RUNNER[name],
      `${name} is in neither the runner nor NOT_IN_RUNNER in scripts/run-checks.mjs`,
    )
  }
  for (const name of Object.keys(NOT_IN_RUNNER))
    assert.ok(pkg.scripts[name], `${name} no longer exists`)
})

test('a missing tool is NO-TOOL with its own state, not a generic fail', () => {
  assert.equal(classify({ exitCode: 127, output: '' }), 'NO-TOOL')
  assert.equal(classify({ exitCode: 1, output: 'sh: 1: bun: not found' }), 'NO-TOOL')
  const enoent = Object.assign(new Error('spawn bun ENOENT'), { code: 'ENOENT' })
  assert.equal(classify({ spawnError: enoent, exitCode: null, output: '' }), 'NO-TOOL')
})

test('the preflight names every missing tool at once', () => {
  const gone = new Set(['bun', 'vitest'])
  assert.deepEqual(
    missingTools(TOOLS, (t) => !gone.has(t.name ?? t.bin)),
    ['bun', 'vitest'],
  )
})
