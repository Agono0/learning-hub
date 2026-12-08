/**
 * The rules behind check-suite-wiring.mjs, exercised on trees and configs this file builds.
 *
 * The two cases that matter most are the ones the check got wrong before it ran on the real tree:
 * a config's `coverage.include` is not a list of tests (reading it counted 6,184 files in
 * packages/core where 2,421 are tests), and a walk that enters node_modules counts files nobody
 * collects.
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  DEFAULT_INCLUDE,
  classify,
  discoverWorkspaces,
  findingLine,
  globToRegExp,
  includeGlobs,
  testFilesIn,
} from './check-suite-wiring.mjs'

const matches = (glob, rel) => globToRegExp(glob).test(rel)

test('a config include glob matches the files vitest would collect and nothing beside them', () => {
  assert.equal(matches('tests/**/*.test.ts', 'tests/a.test.ts'), true)
  assert.equal(matches('tests/**/*.test.ts', 'tests/x/y/z.test.ts'), true)
  assert.equal(matches('tests/**/*.test.ts', 'tests/a.spec.ts'), false)
  assert.equal(matches('tests/**/*.test.ts', 'src/a.test.ts'), false)
})

test("vitest's default include covers the forms a config with no include selects", () => {
  const [glob] = DEFAULT_INCLUDE
  for (const rel of ['a.test.ts', 'src/a.test.tsx', 'x/a.spec.mjs', 'deep/x/y.spec.cjs']) {
    assert.equal(matches(glob, rel), true, rel)
  }
  for (const rel of ['a.ts', 'a.test.css', 'a.spec']) assert.equal(matches(glob, rel), false, rel)
})

test("includeGlobs reads test.include and never a coverage block's include", () => {
  const config = `
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
    },
  },
})
`
  assert.deepEqual(includeGlobs(config), ['tests/**/*.test.ts'])
})

test("a config that names no include is counted by vitest's default, not by nothing", () => {
  assert.deepEqual(
    includeGlobs("export default defineConfig({ test: { environment: 'node' } })"),
    DEFAULT_INCLUDE,
  )
  assert.deepEqual(includeGlobs(''), DEFAULT_INCLUDE)
})

test('a workspace is wrapped only when its test script goes through the collection wrapper', () => {
  const wrapper = 'node ../../scripts/check-test-collection.mjs --config vitest.config.ts'
  assert.equal(classify({ files: 2, script: wrapper }), 'wrapped')
  assert.equal(
    classify({ files: 2, script: 'node ../../scripts/check-test-collection.mjs' }),
    'wrapped',
  )
  assert.equal(classify({ files: 2, script: 'vitest run' }), 'unwrapped')
  assert.equal(classify({ files: 2, script: null }), 'missing')
  assert.equal(classify({ files: 0, script: 'vitest run' }), 'no-tests')
})

test('a finding names the workspace, the script it found and the file count', () => {
  const line = findingLine({
    rel: 'apps/cli',
    name: '@learning-hub/cli',
    script: 'vitest run',
    files: 2,
  })
  assert.match(line, /apps\/cli/)
  assert.match(line, /@learning-hub\/cli/)
  assert.match(line, /2 test file/)
  assert.match(line, /`vitest run`/)
  assert.match(line, /check-test-collection\.mjs/)

  const missing = findingLine({ rel: 'apps/x', name: '@learning-hub/x', script: null, files: 7 })
  assert.match(missing, /no `test` script/)
  assert.match(missing, /7 test file/)
})

test("the walk counts the workspace's own files and enters no node_modules", () => {
  const root = mkdtempSync(join(tmpdir(), 'suite-wiring-'))
  try {
    const ws = join(root, 'apps', 'demo')
    mkdirSync(join(ws, 'tests', 'deep'), { recursive: true })
    mkdirSync(join(ws, 'node_modules', 'dep'), { recursive: true })
    writeFileSync(join(ws, 'tests', 'a.test.ts'), '')
    writeFileSync(join(ws, 'tests', 'deep', 'b.test.ts'), '')
    writeFileSync(join(ws, 'tests', 'c.spec.ts'), '')
    writeFileSync(join(ws, 'node_modules', 'dep', 'vendored.test.ts'), '')
    writeFileSync(
      join(ws, 'package.json'),
      JSON.stringify({ name: '@learning-hub/demo', scripts: { test: 'vitest run' } }),
    )

    const found = testFilesIn(ws, ['tests/**/*.test.ts'])
    assert.deepEqual(found.sort(), ['tests/a.test.ts', 'tests/deep/b.test.ts'])

    const workspaces = discoverWorkspaces(root)
    assert.equal(workspaces.length, 1)
    assert.equal(workspaces[0].rel, 'apps/demo')
    // No config in this workspace, so the count is vitest's default include, which takes the spec
    // file too. The include-glob count above is the narrower question.
    assert.equal(workspaces[0].files, 3)
    assert.equal(classify(workspaces[0]), 'unwrapped')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
