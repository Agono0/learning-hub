// Run: node --test scripts/check-import-exports.test.mjs
//
// Every case runs the real script against a scratch tree (LH_GATE_ROOT), because the scan resolves
// specifiers to files and an export set is only worth anything against a file. The cases are the
// shapes that made a draft of this scan useless: a side-effect import that swallowed the statement
// after it, a sample of code inside a template literal read as a real import, and a `type` modifier
// read as a default import named `type`. Each of those produced a finding that was not one, and a
// scan that reports those is one nobody keeps running.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const scripts = dirname(fileURLToPath(import.meta.url))
const GATE = join(scripts, 'check-import-exports.mjs')

/** A scratch tree with the given files written under it, and the scan run against it. */
function run(tree, args = []) {
  const root = mkdtempSync(join(tmpdir(), 'lh-imports-'))
  try {
    mkdirSync(join(root, 'apps/web'), { recursive: true })
    for (const [path, source] of Object.entries(tree)) {
      const full = join(root, path)
      mkdirSync(dirname(full), { recursive: true })
      writeFileSync(full, source)
    }
    return spawnSync(process.execPath, [GATE, ...args], {
      env: { ...process.env, LH_GATE_ROOT: root },
      encoding: 'utf8',
    })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('an import of a name the module does not export fails, and names the file and the name', () => {
  const result = run({
    'apps/web/panel.ts': 'export function Present() {\n  return 1\n}\n',
    'apps/web/page.ts': "import { Present, Absent } from './panel'\n\nexport const x = [Present, Absent]\n",
  })
  assert.equal(result.status, 1, result.stdout + result.stderr)
  assert.match(result.stdout, /apps\/web\/page\.ts:1: imports Absent from '\.\/panel'/)
  assert.doesNotMatch(result.stdout, /imports Present/)
})

test('a tree where every imported name exists exits 0, which is the control for the case above', () => {
  const result = run({
    'apps/web/panel.ts': 'export function Present() {\n  return 1\n}\nexport default Present\n',
    'apps/web/page.ts': "import Present, { Present as Named } from './panel'\n\nexport const x = [Present, Named]\n",
  })
  assert.equal(result.status, 0, result.stdout + result.stderr)
})

test('a side-effect import does not swallow the import statement after it', () => {
  // The first draft matched `import` and then ran on until it found a `from`, so the clause of
  // `import './catalogs'` was `'./catalogs'` plus the next two statements, and the module reported
  // was the one further down the file.
  const result = run({
    'apps/web/panel.ts': 'export function Present() {\n  return 1\n}\n',
    'apps/web/catalogs.ts': 'export const registered = true\n',
    'apps/web/page.ts':
      "import './catalogs'\nimport { Present } from './panel'\nimport Absent from './panel'\n\nexport const x = [Present, Absent]\n",
  })
  assert.equal(result.status, 1, result.stdout + result.stderr)
  assert.match(result.stdout, /page\.ts:3: imports default from '\.\/panel'/)
  assert.doesNotMatch(result.stdout, /catalogs/)
})

test('code inside a template literal is a sample, not an import', () => {
  const result = run({
    'apps/web/panel.ts': 'export function Present() {\n  return 1\n}\n',
    'apps/web/sample.test.ts':
      "const sample = `\n  import { Absent } from './panel'\n`\n\nexport const x = sample\n",
  })
  assert.equal(result.status, 0, result.stdout + result.stderr)
})

test('a type modifier is not a default import named type', () => {
  const result = run({
    'apps/web/panel.ts': 'export type Shape = { a: number }\n',
    'apps/web/page.ts': "import type { Shape } from './panel'\n\nexport type X = Shape\n",
  })
  assert.equal(result.status, 0, result.stdout + result.stderr)
})

test('an export * from a resolvable module closes the set instead of opening it', () => {
  const result = run({
    'apps/web/panel.ts': 'export function Present() {\n  return 1\n}\n',
    'apps/web/index.ts': "export * from './panel'\n",
    'apps/web/page.ts': "import { Present } from './index'\n\nexport const x = Present\n",
  })
  assert.equal(result.status, 0, result.stdout + result.stderr)
})

test('a baseline entry excuses its finding, and a stale entry is a failure', () => {
  const tree = {
    'apps/web/panel.ts': 'export function Present() {\n  return 1\n}\n',
    'apps/web/page.ts': "import { Absent } from './panel'\n\nexport const x = Absent\n",
  }
  const excused = run({
    ...tree,
    'scripts/import-exports-baseline.json': JSON.stringify({
      entries: ['apps/web/page.ts|./panel|Absent'],
    }),
  })
  assert.equal(excused.status, 0, excused.stdout + excused.stderr)
  assert.match(excused.stdout, /1 baselined, 0 new, 0 stale/)

  const stale = run({
    ...tree,
    'scripts/import-exports-baseline.json': JSON.stringify({
      entries: ['apps/web/page.ts|./panel|Absent', 'apps/web/gone.ts|./panel|Vanished'],
    }),
  })
  assert.equal(stale.status, 1, stale.stdout + stale.stderr)
  assert.match(stale.stdout, /stale baseline entry, nothing matches it: apps\/web\/gone\.ts\|\.\/panel\|Vanished/)
})
