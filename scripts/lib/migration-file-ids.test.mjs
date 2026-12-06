import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { migrationFileIds } from './migration-file-ids.mjs'

function check(files) {
  const dir = mkdtempSync(join(tmpdir(), 'migration-ids-'))
  try {
    for (const [name, source] of Object.entries(files)) writeFileSync(join(dir, name), source)
    return migrationFileIds(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('matching ids including zero-padded filenames pass; registry and runner are ignored', () => {
  assert.deepEqual(
    check({
      '001-first.ts': 'export const first: Migration = { id: 1, up() {} }',
      '720-reading.ts': 'export const reading = ({ id: 720, up() {} } satisfies Migration)',
      'runner.ts': 'export const unrelated = { id: 9 }',
      'index.ts': 'export const MIGRATIONS = []',
    }),
    { checked: 2, findings: [] },
  )
})

test('all three copied 717 registrations fail independently of registry order', () => {
  const result = check(
    Object.fromEntries(
      [718, 719, 720].map((id) => [
        `${id}-copied.ts`,
        'export const migration: Migration = { id: 717, up() {} }',
      ]),
    ),
  )
  assert.equal(result.checked, 3)
  assert.deepEqual(
    result.findings.map((f) => [f.expected, f.ids]),
    [
      [718, [717]],
      [719, [717]],
      [720, [717]],
    ],
  )
})

test('comments and nested application ids cannot impersonate a migration registration', () => {
  const result = check({
    '720-missing.ts': '// id: 720\nexport const migration = { up() { return { id: 720 } } }',
  })
  assert.deepEqual(result.findings, [{ file: '720-missing.ts', expected: 720, ids: [] }])
})

test('computed or duplicate registrations are unverifiable and fail', () => {
  const result = check({
    '720-computed.ts': 'export const migration = { id: NEXT, up() {} }',
    '721-two.ts': 'export const a = { id: 721 }; export const b = { id: 721 }',
  })
  assert.deepEqual(
    result.findings.map((f) => f.ids),
    [[null], [721, 721]],
  )
})

test('a zero-file directory is reported as zero checked, never invented coverage', () => {
  assert.deepEqual(check({ 'runner.ts': '' }), { checked: 0, findings: [] })
})
