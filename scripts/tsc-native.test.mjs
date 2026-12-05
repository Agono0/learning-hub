import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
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
  assert.equal(res.status, 3, 'a killed compiler must not exit with tsc own 2')
  assert.match(res.stderr, /killed by SIGKILL/)
  assert.match(res.stderr, /packages\/core\/tsconfig\.json/)
  assert.match(res.stderr, /nothing was verified/)
})

test('a type error is passed through unchanged, with the compiler named', () => {
  const res = run(stubCompiler('process.exit(1)\n'))
  assert.equal(res.status, 1)
  assert.match(res.stderr, /exited 1/)
})

test('a clean run is quiet and exits 0', () => {
  const res = run(stubCompiler('process.exit(0)\n'))
  assert.equal(res.status, 0)
  assert.equal(res.stderr.trim(), '')
})
