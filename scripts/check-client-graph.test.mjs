/**
 * Tests for scripts/check-client-graph.mjs — run via `npm run check:client-graph:test`.
 *
 * The fixtures are written to a temp directory so the assertions do not depend
 * on the real barrel's current shape (the whole point of the script is that the
 * shape can change).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { edgesOf, lazyEdgeKey, readLazyAllowlist, resolveRelative, isNodeOnly, walk } from './check-client-graph.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const script = join(here, 'check-client-graph.mjs')

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'client-graph-'))
  for (const [rel, body] of Object.entries(files)) {
    const full = join(dir, rel)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, body)
  }
  return dir
}

test('edgesOf splits static, lazy, and type-only imports', () => {
  const source = `
    import { z } from 'zod'
    import type { Thing } from './types'
    import { type A, type B } from './types'
    export * from './leaf'
    let fs: typeof import('node:fs')
    const lazy = await import('better-sqlite3')
  `
  const { static: staticSpecs, dynamic } = edgesOf(source)
  assert.deepEqual(staticSpecs, ['zod', './leaf'])
  assert.deepEqual(dynamic, ['better-sqlite3'])
})

test('edgesOf ignores specifiers quoted in comments', () => {
  const source = `
    /* the old code did import { db } from '@learning-hub/db' */
    // and import('node:fs') here
    import { z } from 'zod'
  `
  const { static: staticSpecs, dynamic } = edgesOf(source)
  assert.deepEqual(staticSpecs, ['zod'])
  assert.deepEqual(dynamic, [])
})

test('resolveRelative prefers the file over the directory index', () => {
  const dir = fixture({
    'ai.ts': "export * from './ai/index'\n",
    'ai/index.ts': 'export const x = 1\n',
  })
  try {
    assert.equal(resolveRelative(join(dir, 'entry.ts'), './ai'), join(dir, 'ai.ts'))
    assert.equal(resolveRelative(join(dir, 'entry.ts'), './ai/index'), join(dir, 'ai/index.ts'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('isNodeOnly flags the db package and every node: builtin', () => {
  assert.equal(isNodeOnly('@learning-hub/db'), true)
  assert.equal(isNodeOnly('better-sqlite3'), true)
  assert.equal(isNodeOnly('node:fs'), true)
  assert.equal(isNodeOnly('zod'), false)
  assert.equal(isNodeOnly('@learning-hub/ai-adapters'), false)
})

test('walk reports the chain that reaches a static Node-only edge', () => {
  const dir = fixture({
    'index.ts': "export * from './media'\n",
    'media.ts': "import { db } from '@learning-hub/db'\nexport const m = db\n",
  })
  try {
    const findings = walk(join(dir, 'index.ts'))
    const statics = findings.filter((f) => f.kind === 'static')
    assert.equal(statics.length, 1)
    assert.equal(statics[0].spec, '@learning-hub/db')
    assert.deepEqual(statics[0].chain.slice(-2), [join(dir, 'media.ts'), '@learning-hub/db'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('walk keeps a lazy edge out of the static findings', () => {
  const dir = fixture({
    'index.ts': "export * from './settings'\n",
    'settings.ts':
      "export async function f() {\n  const { db } = await import('@learning-hub/db')\n  return db\n}\n",
  })
  try {
    const findings = walk(join(dir, 'index.ts'))
    assert.equal(findings.filter((f) => f.kind === 'static').length, 0)
    assert.equal(findings.filter((f) => f.kind === 'lazy').length, 1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the script exits 1 on a static edge and 0 on a clean tree', () => {
  const bad = fixture({
    'index.ts': "import { z } from 'zod'\nimport 'node:fs'\nexport const x = z\n",
  })
  const good = fixture({
    'index.ts': "export * from './leaf'\n",
    'leaf.ts': 'export const y = 1\n',
  })
  try {
    const badRun = spawnSync(process.execPath, [script, '--entry', join(bad, 'index.ts')], {
      encoding: 'utf8',
    })
    assert.equal(badRun.status, 1)
    assert.match(badRun.stdout, /static Node-only edges \(1\)/)
    assert.match(badRun.stdout, /node:fs/)

    const goodRun = spawnSync(process.execPath, [script, '--entry', join(good, 'index.ts')], {
      encoding: 'utf8',
    })
    assert.equal(goodRun.status, 0)
    assert.match(goodRun.stdout, /static Node-only edges: none/)
  } finally {
    rmSync(bad, { recursive: true, force: true })
    rmSync(good, { recursive: true, force: true })
  }
})

test('lazyEdgeKey names the importer and the package, not the chain that reaches it', () => {
  const finding = {
    spec: 'better-sqlite3',
    kind: 'lazy',
    chain: ['/repo/a.ts', '/repo/b.ts', 'better-sqlite3'],
  }
  assert.match(lazyEdgeKey(finding), /b\.ts -> better-sqlite3$/)
})

test('--strict fails on a lazy edge with no allowance and passes once the allowlist names it', () => {
  const dir = fixture({
    'index.ts': "export * from './settings'\n",
    'settings.ts':
      "export async function f() {\n  const { db } = await import('better-sqlite3')\n  return db\n}\n",
    'allow.json': JSON.stringify({ entries: [] }),
  })
  const allowPath = join(dir, 'allow.json')
  const run = () =>
    spawnSync(
      process.execPath,
      [script, '--entry', join(dir, 'index.ts'), '--strict', '--allowlist', allowPath],
      { encoding: 'utf8' },
    )
  try {
    const bare = run()
    assert.equal(bare.status, 1)
    assert.match(bare.stdout, /no allowance \(1/)

    writeFileSync(
      allowPath,
      JSON.stringify({
        entries: [
          { file: join(dir, 'settings.ts'), spec: 'better-sqlite3', why: 'a fixture reason' },
        ],
      }),
    )
    const allowedRun = run()
    assert.equal(allowedRun.status, 0)
    assert.match(allowedRun.stdout, /allowed \(1\)/)
    assert.match(allowedRun.stdout, /a fixture reason/)

    // An entry the walk no longer finds is printed and does not fail.
    writeFileSync(
      allowPath,
      JSON.stringify({
        entries: [
          { file: join(dir, 'settings.ts'), spec: 'better-sqlite3', why: 'a fixture reason' },
          { file: join(dir, 'gone.ts'), spec: 'node:fs', why: 'no longer there' },
        ],
      }),
    )
    const staleRun = run()
    assert.equal(staleRun.status, 0)
    assert.match(staleRun.stdout, /stale allowlist entries \(1\)/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('readLazyAllowlist returns no entries when the file is absent', () => {
  assert.deepEqual(readLazyAllowlist(join(tmpdir(), 'no-such-allowlist.json')), [])
})
