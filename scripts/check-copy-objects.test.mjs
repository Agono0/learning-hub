// Run: node --test scripts/check-copy-objects.test.mjs
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { evaluate, scan } from './check-copy-objects.mjs'

const GATE = join(dirname(fileURLToPath(import.meta.url)), 'check-copy-objects.mjs')

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'copy-objects-'))
  for (const [name, body] of Object.entries(files)) {
    const full = join(dir, name)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, body)
  }
  return dir
}

test('scan finds a COPY object declared in a component, with its line and name', () => {
  const dir = fixture({
    'Panel.tsx': "const OTHER = 1\nconst COPY = {\n  en: { a: 'A' },\n  ar: { a: 'ب' },\n}\n",
  })
  const found = scan(dir, dir)
  assert.equal(found.length, 1)
  assert.equal(found[0].key, 'Panel.tsx:COPY')
  assert.equal(found[0].line, 2)
})

test('scan finds the prefixed and suffixed names, and an exported one', () => {
  const dir = fixture({
    'A.tsx': 'export const COPY_EN = { en: {} }\nconst COPY_AR: Record<string, string> = {}\n',
    'B.tsx': 'const SET_COPY = { a: 1 }\n',
  })
  assert.deepEqual(
    scan(dir, dir).map((f) => f.key),
    ['A.tsx:COPY_AR', 'A.tsx:COPY_EN', 'B.tsx:SET_COPY'],
  )
})

test('scan leaves alone the shapes it says it does not see', () => {
  const dir = fixture({
    'lower.tsx': 'const copy = { en: {}, ar: {} }\n',
    'called.tsx': 'const COPY = makeCopy()\n',
    'strings.tsx': 'const STRINGS = { en: {}, ar: {} }\n',
    'data.ts': 'export const COPY = { en: {}, ar: {} }\n',
    'thing.test.tsx': 'const COPY = { en: {}, ar: {} }\n',
  })
  assert.deepEqual(scan(dir, dir), [])
})

test('evaluate reports a new object and a stale entry, and ignores the ones that match', () => {
  const findings = [
    { key: 'a.tsx:COPY' },
    { key: 'b.tsx:COPY' },
    { key: 'new.tsx:COPY' },
  ]
  const { added, stale } = evaluate(findings, ['a.tsx:COPY', 'b.tsx:COPY', 'gone.tsx:COPY'])
  assert.deepEqual(
    added.map((f) => f.key),
    ['new.tsx:COPY'],
  )
  assert.deepEqual(stale, ['gone.tsx:COPY'])
})

test('a second object of the same name in one file is covered only as many times as it is listed', () => {
  const findings = [{ key: 'a.tsx:COPY' }, { key: 'a.tsx:COPY' }]
  assert.deepEqual(evaluate(findings, ['a.tsx:COPY']).added.length, 1)
  assert.deepEqual(evaluate(findings, ['a.tsx:COPY', 'a.tsx:COPY']).added.length, 0)
})

test('the gate passes on the tree it ships with', () => {
  const run = spawnSync(process.execPath, [GATE], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  assert.match(run.stdout, /copy-objects: ok \(\d+ baselined, ceiling \d+, none new\)/)
})
