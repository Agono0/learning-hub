import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

/**
 * A script test runs under one runner, or the same file means two different things (#6094).
 *
 * `scripts/check-arabic-quality.test.mjs` is in the `check:tooling` list, which runs it under plain
 * `node --test`, and it also had its own `check:arabic:test` entry point under `tsx --test`. The two
 * disagree about whether a specifier resolves: a cross-package import written `.js` for a `.ts` file
 * is rewritten by `tsx` and is ERR_MODULE_NOT_FOUND under node. So a file could pass the script that
 * names it and fail the gate that runs it, or the reverse, and "the suite passes" depended on which
 * one a person happened to run.
 *
 * This holds the two entry points to the same runner for the same file. It reads the scripts rather
 * than a list, so a new `*:test` entry point is covered the day it is written.
 */
const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const { scripts } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))

/** The runner a command starts with, as `node` or `tsx`: `npx tsx --test` is tsx. */
function runnerOf(command) {
  const words = command.trim().split(/\s+/)
  const first = words[0] === 'npx' ? words[1] : words[0]
  return first === 'tsx' || first === 'node' ? first : null
}

/** The test files a command names. */
function filesOf(command) {
  return command
    .trim()
    .split(/\s+/)
    .filter((word) => /\.test\.mjs$/.test(word))
}

const tooling = scripts['check:tooling'] ?? ''
const toolingRunner = runnerOf(tooling)
const toolingFiles = new Set(filesOf(tooling))

test('the check:tooling list runs under one runner, so there is something to match', () => {
  assert.equal(toolingRunner, 'node')
  assert.ok(toolingFiles.size > 20, 'check:tooling names the script tests it runs')
})

test('a *:test script for a file check:tooling runs uses the same runner', () => {
  const disagreeing = []
  for (const [name, command] of Object.entries(scripts)) {
    if (name === 'check:tooling' || !name.endsWith(':test')) continue
    const runner = runnerOf(command)
    for (const file of filesOf(command)) {
      if (!toolingFiles.has(file)) continue
      if (runner !== toolingRunner) {
        disagreeing.push(
          `${name} runs ${file} under ${runner ?? 'no runner'}, check:tooling under ${toolingRunner}`,
        )
      }
    }
  }
  assert.deepEqual(
    disagreeing,
    [],
    'one file, two runners: a specifier that only one resolves passes review',
  )
})

test('the rule is not vacuous: at least one *:test script names a file check:tooling runs', () => {
  const covered = Object.entries(scripts)
    .filter(([name]) => name !== 'check:tooling' && name.endsWith(':test'))
    .flatMap(([, command]) => filesOf(command))
    .filter((file) => toolingFiles.has(file))
  assert.ok(
    covered.length > 0,
    'no *:test script names a file check:tooling runs, so this test proves nothing',
  )
})
