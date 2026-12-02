// Run: node --test scripts/check-workflow-routing.test.mjs
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { unresolvedIn, workflowNames } from './check-workflow-routing.mjs'

const names = ['ci.yml', 'native.yml', 'native-check.yml']

test('a reference to a workflow that exists resolves', () => {
  assert.deepEqual(unresolvedIn('native-check.yml owns Rust', names), [])
  assert.deepEqual(unresolvedIn('see `.github/workflows/ci.yml`', names), [])
})

test('a reference to a workflow that does not exist is reported, with its line', () => {
  const hits = unresolvedIn('one\ntwo\nnative shell only -> native-check.yml owns Rust', ['ci.yml'])
  assert.equal(hits.length, 1)
  assert.equal(hits[0].name, 'native-check.yml')
  assert.equal(hits[0].line, 3)
})

test('a line that says the workflow was removed may name it', () => {
  const line = 'native-check.yml stays parked and is not restored'
  assert.deepEqual(unresolvedIn(line, ['ci.yml']), [])
  assert.deepEqual(unresolvedIn('native-check.yml was removed in #1405', ['ci.yml']), [])
})

test('the report names every unresolved reference on a line, not just the first', () => {
  const hits = unresolvedIn('a.yml and b.yml both route here', ['ci.yml'])
  assert.deepEqual(
    hits.map((h) => h.name),
    ['a.yml', 'b.yml'],
  )
})

test('workflowNames lists what is in the directory', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wf-'))
  mkdirSync(join(dir, '.github', 'workflows'), { recursive: true })
  writeFileSync(join(dir, '.github', 'workflows', 'ci.yml'), 'name: CI\n')
  writeFileSync(join(dir, '.github', 'workflows', 'notes.md'), 'not a workflow\n')
  assert.deepEqual(workflowNames(join(dir, '.github', 'workflows')), ['ci.yml'])
})
