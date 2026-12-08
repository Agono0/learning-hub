/**
 * Controls for the migration registry order check.
 *
 * Every case builds a whole registry in a temporary directory - the import map, the array order and
 * one module per entry holding its own `id` - and runs the check against it with --root. The
 * registry that reached main on 2026-12-08 is the fourth case: 760, 761, 771, 772, 762, 769, the
 * shape a branch produces when it appends above a block instead of at the numeric position.
 *
 * The last three cases are the ones that matter as much as the order: a registry the check cannot
 * read has to fail. A check that exits 0 or skips when it could not parse the file is how a broken
 * registry stays green, which is the whole reason this file exists.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCRIPT = join(HERE, 'check-migration-order.mjs')

const entry = (id, identifier, file) => ({ id, identifier, file })

const IN_ORDER = [
  entry(760, 'pushSubscriptionsMigration', '760-push-subscriptions.ts'),
  entry(761, 'featureFlagsMigration', '761-feature-flags.ts'),
  entry(762, 'sourcesWordCountMigration', '762-sources-word-count.ts'),
]

/** The registry as it shipped on 2026-12-08: 771 and 772 appended above the 762-769 block. */
const MORNING = [
  entry(760, 'pushSubscriptionsMigration', '760-push-subscriptions.ts'),
  entry(761, 'featureFlagsMigration', '761-feature-flags.ts'),
  entry(771, 'sceneBuiltinsPerWorkspaceMigration', '771-scene-builtins-per-workspace.ts'),
  entry(772, 'pagePurgeLedgerMigration', '772-page-purge-ledger.ts'),
  entry(762, 'sourcesWordCountMigration', '762-sources-word-count.ts'),
  entry(769, 'offlineExamPacksWorkspaceMigration', '769-offline-exam-packs-workspace.ts'),
]

/**
 * Write a registry tree. `list` is the array order; it defaults to `entries` order, so a case that
 * wants the array out of order passes it explicitly.
 */
function build(
  entries,
  { list = entries.map((item) => item.identifier), dropImport = null, idFor = null } = {},
) {
  const root = mkdtempSync(join(tmpdir(), 'lh-migration-order-'))
  const dir = join(root, 'packages', 'db', 'src', 'migrations')
  mkdirSync(dir, { recursive: true })
  for (const item of entries) {
    const id = idFor && idFor[item.identifier] !== undefined ? idFor[item.identifier] : item.id
    const idLine = id === null ? '' : `  id: ${id},\n`
    writeFileSync(
      join(dir, item.file),
      `import type { Migration } from './runner'\n\nexport const ${item.identifier}: Migration = {\n${idLine}  name: '${item.file}',\n}\n`,
    )
  }
  const imports = entries
    .filter((item) => item.identifier !== dropImport)
    .map((item) => `import { ${item.identifier} } from './${item.file.replace(/\.ts$/, '')}'`)
    .join('\n')
  const body = list.map((identifier) => `  ${identifier},`).join('\n')
  writeFileSync(
    join(dir, 'index.ts'),
    `${imports}\n\nexport const MIGRATIONS: readonly Migration[] = [\n${body}\n]\n\nexport const LATEST_MIGRATION_ID: number = Math.max(...MIGRATIONS.map((m) => m.id))\n`,
  )
  return root
}

function run(root) {
  return spawnSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8' })
}

function withRoot(root, body) {
  try {
    body(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('a registry in id order passes', () => {
  withRoot(build(IN_ORDER), (root) => {
    const result = run(root)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /strictly increasing \(3 entries, 760 to 762\)/)
  })
})

test('the registry that shipped on 2026-12-08 fails, naming the pair', () => {
  withRoot(build(MORNING), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(
      result.stderr,
      /out of order: 772 \(pagePurgeLedgerMigration, 772-page-purge-ledger\.ts\) then 762 \(sourcesWordCountMigration, 762-sources-word-count\.ts\)/,
    )
  })
})

test('an id that repeats is not strictly increasing either', () => {
  const entries = [
    entry(760, 'pushSubscriptionsMigration', '760-push-subscriptions.ts'),
    entry(760, 'featureFlagsMigration', '761-feature-flags.ts'),
  ]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /out of order: 760 .* then 760 /)
  })
})

test('an id that disagrees with its file name fails, naming both numbers', () => {
  // `761-push-subscriptions.ts` declaring `id: 760` is what a hand-moved entry looks like: the file
  // keeps the number it was written under, the id inside says another one, and the array can still
  // be strictly increasing, so the order check alone reads it as fine.
  const entries = [entry(760, 'pushSubscriptionsMigration', '761-push-subscriptions.ts')]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(
      result.stderr,
      /pushSubscriptionsMigration: 761-push-subscriptions\.ts declares id 760, but its file name says 761/,
    )
  })
})

test('a module whose file name carries no number fails instead of passing', () => {
  const entries = [entry(760, 'pushSubscriptionsMigration', 'push-subscriptions.ts')]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(
      result.stderr,
      /pushSubscriptionsMigration: push-subscriptions\.ts carries no number in its file name/,
    )
  })
})

test('a registry file that is not there is a could-not-run, not a finding', () => {
  // Exit 2 says the gate did not measure. Exit 1 would tell a lane its diff broke something when
  // the only fault was a file this run could not open, and `run-checks.mjs:567` reports 2 as
  // COULD-NOT-RUN rather than FAIL (#7560, #7998).
  const root = mkdtempSync(join(tmpdir(), 'lh-migration-order-empty-'))
  withRoot(root, (dir) => {
    const result = run(dir)
    assert.equal(result.status, 2)
    assert.match(result.stderr, /cannot read .*index\.ts/)
    assert.match(result.stderr, /nothing was measured/)
  })
})

test('an array element with no import fails instead of passing', () => {
  withRoot(build(IN_ORDER, { dropImport: 'featureFlagsMigration' }), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /featureFlagsMigration is in MIGRATIONS with no import/)
  })
})

test('a migration whose id cannot be parsed fails instead of passing', () => {
  withRoot(build(IN_ORDER, { idFor: { featureFlagsMigration: null } }), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /featureFlagsMigration: no parseable `id` in \.\/761-feature-flags/)
  })
})

test('an empty array fails instead of passing', () => {
  withRoot(build(IN_ORDER, { list: [] }), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /the MIGRATIONS array is empty/)
  })
})

test('comments and a trailing element without a comma do not confuse the parse', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-migration-order-comments-'))
  const dir = join(root, 'packages', 'db', 'src', 'migrations')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, '760-a.ts'), 'export const aMigration: Migration = {\n  id: 760,\n}\n')
  writeFileSync(join(dir, '761-b.ts'), 'export const bMigration: Migration = {\n  id: 761,\n}\n')
  writeFileSync(
    join(dir, 'index.ts'),
    [
      "import { aMigration } from './760-a'",
      "import { bMigration } from './761-b'",
      '',
      '// Reserved number 762 (docs/migrations/reserved.md).',
      'export const MIGRATIONS: readonly Migration[] = [',
      '  /* the first one */ aMigration,',
      '  // 761 is the second',
      '  bMigration,',
      ']',
      '',
    ].join('\n'),
  )
  withRoot(root, (dirPath) => {
    const result = run(dirPath)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /strictly increasing \(2 entries, 760 to 761\)/)
  })
})
