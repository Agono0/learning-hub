import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classify, claimedTables, renderReport } from './cross-branch-collisions.mjs'

const entry = (ref, name, hash) => ({ ref, path: `packages/db/src/migrations/${name}`, hash })

test('a number with two different files is a collision', () => {
  const byNumber = new Map([
    [
      '536',
      [entry('lanes/c8', '536-member-end-date.ts', 'aaa'), entry('lanes/x', '536-other.ts', 'bbb')],
    ],
  ])
  const { collisions, sameFile } = classify(byNumber, new Map(), [])
  assert.equal(sameFile.length, 0)
  assert.equal(collisions.length, 1)
  assert.match(
    collisions[0],
    /^number:two-files {2}536: lanes\/c8 536-member-end-date\.ts {2}\| {2}lanes\/x 536-other\.ts$/,
  )
})

test('the same file on two branches is one change, not a collision', () => {
  const byNumber = new Map([
    [
      '539',
      [
        entry('lanes/t2', '539-billing-tables.ts', 'same'),
        entry('lanes/c5', '539-billing-tables.ts', 'same'),
      ],
    ],
  ])
  const { collisions, sameFile } = classify(byNumber, new Map(), [])
  assert.equal(collisions.length, 0)
  assert.equal(sameFile.length, 1)
  // The report shows a reserved-range number so the shared file is visible without burying findings.
  assert.match(
    renderReport(['a', 'b'], 2, { collisions, sameFile }),
    /539: lanes\/t2 539-billing-tables\.ts/,
  )
})

test('a table created by two different migration files is a collision', () => {
  const byTable = new Map([
    [
      'billing_invoices',
      [
        { ref: 'lanes/c5', path: 'packages/db/src/migrations/539-billing-tables.ts' },
        { ref: 'lanes/x', path: 'packages/db/src/migrations/543-invoices-again.ts' },
      ],
    ],
  ])
  const { collisions } = classify(new Map(), byTable, [])
  assert.equal(collisions.length, 1)
  assert.match(collisions[0], /^table:two-files {3}billing_invoices: /)
})

test('a migration its own registry does not import is reported', () => {
  const { collisions } = classify(new Map(), new Map(), [
    { ref: 'lanes/c5', path: 'packages/db/src/migrations/539-billing-tables.ts' },
  ])
  assert.deepEqual(collisions, [
    'registry:missing  lanes/c5 packages/db/src/migrations/539-billing-tables.ts',
  ])
})

test('DDL claims survive the escaped backtick a template literal leaves behind', () => {
  // The shape that produced a table called "IF" the first time this parser was written.
  const source = [
    'ctx.raw.exec(`CREATE TABLE IF NOT EXISTS \\`billing_invoices\\` (',
    '  `id` text PRIMARY KEY NOT NULL',
    ');`)',
  ].join('\n')
  assert.deepEqual(claimedTables(source), ['billing_invoices'])
})

test('comments are not read as DDL', () => {
  const source =
    '// CREATE TABLE IF NOT EXISTS `ghost` (id text)\nctx.raw.exec(`CREATE TABLE `real` (id text)`)'
  assert.deepEqual(claimedTables(source), ['real'])
})

test('an empty scan says nothing to report, and the caller must not read that as clean', () => {
  // classify only classifies; the "did not look" verdict belongs to the CLI's exit code, tested by
  // running it with a ref that does not exist. This keeps the pure layer honest about its scope.
  assert.deepEqual(classify(new Map(), new Map(), []), { collisions: [], sameFile: [] })
})
