// Run: node --test scripts/check-copy-modules.test.mjs
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { evaluate, scan } from './check-copy-modules.mjs'

const GATE = join(dirname(fileURLToPath(import.meta.url)), 'check-copy-modules.mjs')

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'copy-modules-'))
  for (const [name, body] of Object.entries(files)) {
    const full = join(dir, name)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, body)
  }
  return dir
}

test('scan finds a copy module, a strings module and a bare strings.ts, by path', () => {
  const dir = fixture({
    'panel-copy.ts': "export const COPY = { en: {}, ar: {} }\n",
    'panel-strings.ts': "export const STRINGS = { en: {}, ar: {} }\n",
    'studio/strings.ts': "export const studioEn: Record<string, string> = {}\n",
  })
  assert.deepEqual(
    scan(dir, dir).map((f) => f.key),
    ['panel-copy.ts', 'panel-strings.ts', 'studio/strings.ts'],
  )
})

test('scan leaves alone the shapes it says it does not see', () => {
  const dir = fixture({
    'Panel.tsx': "const COPY = { en: {}, ar: {} }\n",
    'copy.ts': 'export const COPY = { en: {}, ar: {} }\n',
    'labels.ts': 'export const LABELS = { en: {}, ar: {} }\n',
    'panel-copy.test.ts': "export const COPY = { en: {}, ar: {} }\n",
    'types-copy.d.ts': 'export declare const COPY: Record<string, string>\n',
    'src/ui/lane-catalogs/subsets/surface-copy.ts': 'registerLaneCatalogs({})\n',
  })
  assert.deepEqual(scan(dir, dir), [])
})

test('evaluate reports a new module and a stale entry, and ignores the ones that match', () => {
  const findings = [{ key: 'a-copy.ts' }, { key: 'b-strings.ts' }, { key: 'new-copy.ts' }]
  const { added, stale } = evaluate(findings, ['a-copy.ts', 'b-strings.ts', 'gone-copy.ts'])
  assert.deepEqual(
    added.map((f) => f.key),
    ['new-copy.ts'],
  )
  assert.deepEqual(stale, ['gone-copy.ts'])
})

test('a module listed twice is covered only as many times as it is listed', () => {
  const findings = [{ key: 'a-copy.ts' }, { key: 'a-copy.ts' }]
  assert.deepEqual(evaluate(findings, ['a-copy.ts']).added.length, 1)
  assert.deepEqual(evaluate(findings, ['a-copy.ts', 'a-copy.ts']).added.length, 0)
})

test('the gate passes on the tree it ships with', () => {
  const run = spawnSync(process.execPath, [GATE], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  assert.match(run.stdout, /copy-modules: ok \(\d+ baselined, ceiling \d+, none new\)/)
})
