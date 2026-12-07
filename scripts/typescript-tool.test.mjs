/**
 * The loader explains a checkout it cannot use, and the exit code says which kind of "cannot".
 *
 * Exit 2 is COULD-NOT-RUN, which `scripts/run-checks.mjs` reads as "nothing was checked". Exit 1 is
 * a finding about the branch. A `typescript` that resolves and has no compiler API used to take the
 * second path: the first gate to read `ts.ScriptTarget` threw a TypeError and the branch was
 * reported as broken (#5820).
 *
 * Both cases are driven in a child process, because the loader exits the process rather than
 * returning: the module is copied into a temporary tree whose `node_modules/typescript` is a stub,
 * so resolution finds the stub instead of the real compiler.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

function runWithStub(entry) {
  const dir = mkdtempSync(join(tmpdir(), 'ts-tool-'))
  try {
    mkdirSync(join(dir, 'lib'), { recursive: true })
    copyFileSync(join(here, 'lib', 'typescript-tool.mjs'), join(dir, 'lib', 'typescript-tool.mjs'))
    mkdirSync(join(dir, 'node_modules', 'typescript'), { recursive: true })
    writeFileSync(
      join(dir, 'node_modules', 'typescript', 'package.json'),
      JSON.stringify({ name: 'typescript', version: '0.0.0', main: 'index.js' }),
    )
    writeFileSync(join(dir, 'node_modules', 'typescript', 'index.js'), entry)
    writeFileSync(
      join(dir, 'run.mjs'),
      "import { loadTypeScript } from './lib/typescript-tool.mjs'\nawait loadTypeScript()\n",
    )
    return spawnSync(process.execPath, [join(dir, 'run.mjs')], { encoding: 'utf8' })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('a typescript with no compiler API exits 2 and says so', () => {
  const result = runWithStub('module.exports = {}\n')
  assert.equal(result.status, 2)
  assert.match(result.stderr, /resolved but does not expose the compiler API/)
  assert.equal(result.stdout, '')
})

test('a missing typescript still exits 2 with the install sentence', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ts-tool-'))
  try {
    mkdirSync(join(dir, 'lib'), { recursive: true })
    copyFileSync(join(here, 'lib', 'typescript-tool.mjs'), join(dir, 'lib', 'typescript-tool.mjs'))
    writeFileSync(
      join(dir, 'run.mjs'),
      "import { loadTypeScript } from './lib/typescript-tool.mjs'\nawait loadTypeScript()\n",
    )
    const result = spawnSync(process.execPath, [join(dir, 'run.mjs')], { encoding: 'utf8' })
    assert.equal(result.status, 2)
    assert.match(result.stderr, /typescript is not installed in this checkout/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
