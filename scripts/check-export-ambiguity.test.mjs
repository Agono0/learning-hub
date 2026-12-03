/**
 * The star-export ambiguity check has to be right in both directions: it must catch the collision
 * TypeScript rejects (TS2308) and it must stay quiet on the four shapes TypeScript accepts. A check
 * that fires on a barrel that is fine is worse than none, because the next person turns it off.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { findAmbiguities } from './check-export-ambiguity.mjs'

/** Write `{ 'a.ts': 'source' }` into a fresh tree and return every file path written. */
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'export-ambiguity-'))
  const written = []
  for (const [name, source] of Object.entries(files)) {
    const full = join(root, name)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, source)
    written.push(full)
  }
  return { root, files: written, cleanup: () => rmSync(root, { recursive: true, force: true }) }
}

test('two star sources declaring one name are ambiguous, and both sources are named', () => {
  const t = tree({
    'barrel.ts': "export * from './a'\nexport * from './b'\n",
    'a.ts': 'export const shared = 1\nexport const onlyA = 1\n',
    'b.ts': 'export const shared = 2\n',
  })
  try {
    const { findings, barrels } = findAmbiguities(t.files)
    assert.equal(barrels, 1)
    assert.equal(findings.length, 1)
    assert.equal(findings[0].name, 'shared')
    assert.deepEqual(findings[0].origins.map((p) => p.slice(-4)).sort(), ['a.ts', 'b.ts'])
  } finally {
    t.cleanup()
  }
})

test('two stars over the same declaring module are one symbol, not an ambiguity', () => {
  const t = tree({
    'barrel.ts': "export * from './a'\nexport * from './viaA'\n",
    'a.ts': 'export const shared = 1\n',
    'viaA.ts': "export * from './a'\n",
  })
  try {
    assert.deepEqual(findAmbiguities(t.files).findings, [])
  } finally {
    t.cleanup()
  }
})

test('an explicit re-export resolves the collision, which is what TypeScript asks for', () => {
  const t = tree({
    'barrel.ts': "export * from './a'\nexport * from './b'\nexport { shared } from './a'\n",
    'a.ts': 'export const shared = 1\n',
    'b.ts': 'export const shared = 2\n',
  })
  try {
    assert.deepEqual(findAmbiguities(t.files).findings, [])
  } finally {
    t.cleanup()
  }
})

test('export { X } after import { X } resolves through the import to its declaring module', () => {
  const t = tree({
    'barrel.ts': "export * from './types'\nexport * from './chart'\n",
    'types.ts': 'export type ChartType = 1\n',
    'chart.ts': "import type { ChartType } from './types'\nexport type { ChartType }\n",
  })
  try {
    assert.deepEqual(findAmbiguities(t.files).findings, [])
  } finally {
    t.cleanup()
  }
})

test('a local declaration wins over the star sources', () => {
  const t = tree({
    'barrel.ts': "export * from './a'\nexport * from './b'\nexport const shared = 3\n",
    'a.ts': 'export const shared = 1\n',
    'b.ts': 'export const shared = 2\n',
  })
  try {
    assert.deepEqual(findAmbiguities(t.files).findings, [])
  } finally {
    t.cleanup()
  }
})

test('export * as ns is one name, and a barrel with one star cannot be ambiguous', () => {
  const t = tree({
    'barrel.ts': "export * from './a'\nexport * as ns from './b'\n",
    'a.ts': 'export const shared = 1\n',
    'b.ts': 'export const shared = 2\n',
  })
  try {
    const result = findAmbiguities(t.files)
    assert.deepEqual(result.findings, [])
    assert.equal(result.barrels, 0)
  } finally {
    t.cleanup()
  }
})

test('a package specifier is reported as unresolved, never guessed', () => {
  const t = tree({
    'barrel.ts': "export * from '@learning-hub/core'\nexport * from './a'\n",
    'a.ts': 'export const a = 1\n',
  })
  try {
    const result = findAmbiguities(t.files)
    assert.deepEqual(result.findings, [])
    assert.deepEqual(result.unresolved, ['@learning-hub/core'])
  } finally {
    t.cleanup()
  }
})
