import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = join(dirname(fileURLToPath(import.meta.url)), 'tsc-native.mjs')

/** A stand-in compiler: the body decides how it exits. */
function stubCompiler(body) {
  const dir = mkdtempSync(join(tmpdir(), 'tsc-native-'))
  const file = join(dir, 'stub-tsc.mjs')
  writeFileSync(file, '#!/usr/bin/env node\n' + body, { mode: 0o755 })
  return file
}

function run(bin, args = ['-p', 'packages/core/tsconfig.json']) {
  return spawnSync(process.execPath, [script, ...args], {
    env: { ...process.env, TSC_NATIVE_FORCE_BIN: bin },
    encoding: 'utf8',
  })
}

test('a compiler killed by a signal is reported as not verified, not as a tsc result', () => {
  const res = run(stubCompiler("process.kill(process.pid, 'SIGKILL')\n"))
  assert.equal(res.status, 2, 'a killed compiler exits 2, the repo convention for could not run')
  assert.match(res.stderr, /killed by SIGKILL/)
  assert.match(res.stderr, /packages\/core\/tsconfig\.json/)
  assert.match(res.stderr, /nothing was verified/)
})

test('a type error is passed through unchanged, with the compiler named', () => {
  const res = run(stubCompiler('process.exit(1)\n'))
  assert.equal(res.status, 1, 'the compiler own status must survive the wrapper')
  assert.match(res.stderr, /exited 1/)
})

test('a clean run is quiet and exits 0', () => {
  const res = run(stubCompiler('process.exit(0)\n'))
  assert.equal(res.status, 0)
  assert.equal(res.stderr.trim(), '')
})

test('no compiler to run and a killed compiler share the code and differ in the message', () => {
  const missing = run(join(tmpdir(), 'tsc-native-does-not-exist'))
  assert.equal(missing.status, 2)
  assert.match(missing.stderr, /could not run/)
  assert.doesNotMatch(missing.stderr, /nothing was verified/)
  const killed = run(stubCompiler("process.kill(process.pid, 'SIGKILL')\n"))
  assert.equal(killed.status, 2)
  assert.doesNotMatch(killed.stderr, /could not run/)
})

/**
 * A fake checkout, so the resolution order can be exercised without the packages it looks for.
 * `TSC_NATIVE_REPO_ROOT` is test-only for exactly this: this box has neither typescript7 nor
 * node_modules/.bin/tsc, so without a fake layout the new candidate would never run anywhere (#5927).
 */
function fakeRepo({ entry7, jsBin }) {
  const root = mkdtempSync(join(tmpdir(), 'tsc-native-root-'))
  if (entry7) {
    mkdirSync(join(root, 'node_modules', 'typescript7', 'lib'), { recursive: true })
    writeFileSync(join(root, 'node_modules', 'typescript7', 'lib', 'tsc.js'), entry7)
  }
  if (jsBin) {
    mkdirSync(join(root, 'node_modules', '.bin'), { recursive: true })
    writeFileSync(join(root, 'node_modules', '.bin', 'tsc'), '#!/usr/bin/env node\n' + jsBin, {
      mode: 0o755,
    })
  }
  return root
}

function runIn(root, { allowJs = false } = {}) {
  const env = { ...process.env, TSC_NATIVE_REPO_ROOT: root }
  delete env.TSC_NATIVE_FORCE_BIN
  if (allowJs) env.TSC_NATIVE_ALLOW_JS = '1'
  else delete env.TSC_NATIVE_ALLOW_JS
  return spawnSync(process.execPath, [script, '-p', 'tsconfig.json'], { env, encoding: 'utf8' })
}

test('the compiler entry typescript7 ships is a native candidate, run through node', () => {
  const res = runIn(fakeRepo({ entry7: 'process.exit(0)\n' }))
  assert.equal(res.status, 0)
  assert.equal(res.stderr.trim(), '', 'a resolved compiler is not a fallback and says nothing')
})

test('with only the JavaScript compiler installed, nothing runs and the wrapper names what it did not use', () => {
  const res = runIn(fakeRepo({ jsBin: 'process.exit(0)\n' }))
  assert.equal(res.status, 2, 'no native compiler is could-not-run, not a typecheck result')
  assert.match(res.stderr, /only the JavaScript compiler is installed/)
  assert.match(res.stderr, /TSC_NATIVE_ALLOW_JS=1/)
  assert.doesNotMatch(res.stderr, /falling back/)
})

test('TSC_NATIVE_ALLOW_JS=1 uses the JavaScript compiler and says so', () => {
  const res = runIn(fakeRepo({ jsBin: 'process.exit(0)\n' }), { allowJs: true })
  assert.equal(res.status, 0)
  assert.match(res.stderr, /falling back to the javascript compiler/)
})
