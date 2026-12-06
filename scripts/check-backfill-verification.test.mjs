import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { auditMigrations, copiesData, GRANDFATHERED } from './check-backfill-verification.mjs'

const copyMigration = (id) => `import type { Migration } from './runner'

export const m: Migration = {
  id: ${id},
  name: 'copy-${id}',
  up(ctx) {
    ctx.raw.exec(\`UPDATE "cards" SET "new_col" = "old_col"\`)
  },
}
`

const verifiedMigration = (id) => `import type { Migration } from './runner'
import { runBackfill } from '@learning-hub/core/integrity/backfill-run'

export const m: Migration = {
  id: ${id},
  name: 'copy-${id}',
  up(ctx) {
    ctx.raw.exec(\`UPDATE "cards" SET "new_col" = "old_col"\`)
  },
  verify(ctx) {
    return runBackfill(ctx.raw, {
      migration: 'copy-${id}',
      table: 'cards',
      newColumn: 'new_col',
      sourceColumn: 'old_col',
    })
  },
}
`

describe('check-backfill-verification', () => {
  it('flags a copy migration that declares no verification', () => {
    const { findings } = auditMigrations([{ name: '052-copy.ts', source: copyMigration(52) }])
    assert.equal(findings.length, 1)
    assert.match(findings[0], /052-copy\.ts/)
  })

  it('passes a copy migration that declares its verification', () => {
    const { findings } = auditMigrations([{ name: '053-copy.ts', source: verifiedMigration(53) }])
    assert.deepEqual(findings, [])
  })

  it('does not flag a migration that only adds a column', () => {
    const source = `export const m = { id: 54, name: 'add', up(ctx) { ctx.addColumn('cards', 'x', 'TEXT') } }`
    assert.deepEqual(auditMigrations([{ name: '054-add.ts', source }]).findings, [])
  })

  it('reads INSERT INTO ... SELECT as a copy and INSERT ... VALUES as not one', () => {
    assert.equal(copiesData(`ctx.raw.exec('INSERT INTO "a" ("x") SELECT "y" FROM "b"')`), true)
    assert.equal(copiesData(`ctx.raw.exec('INSERT INTO "a" ("x") VALUES (1)')`), false)
  })

  it('does not read a copy out of a comment', () => {
    const source = `// this migration used to run UPDATE "cards" SET "a" = "b"\nexport const m = { id: 55, up() {} }`
    assert.equal(copiesData(source), false)
  })

  it('grandfathers a listed copy migration that predates the check', () => {
    const listed = GRANDFATHERED[0]
    const { findings, grandfathered } = auditMigrations([
      { name: listed, source: copyMigration(3) },
    ])
    assert.deepEqual(findings, [])
    assert.deepEqual(grandfathered, [listed])
  })

  it('flags a copy migration that is not on the grandfather list', () => {
    const { findings } = auditMigrations([{ name: '040-unlisted.ts', source: copyMigration(40) }])
    assert.equal(findings.length, 1)
  })

  it('ignores files that are not numbered migrations', () => {
    assert.deepEqual(
      auditMigrations([{ name: 'runner.ts', source: copyMigration(99) }]).findings,
      [],
    )
  })
})
