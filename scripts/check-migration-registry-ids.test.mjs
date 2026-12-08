/**
 * Controls for the migration registry id check.
 *
 * Every case builds a migrations tree in a temporary directory - one module per file carrying its
 * own `id`, and a registry that imports the files marked registered - and runs the check against it
 * with --root. The cases are the five findings the check can make, plus the two states it must fail
 * on rather than skip: a registry that is not there, and a numbered file with no readable id.
 *
 * `id: 0` is the case that must stay quiet: a file that ships unnumbered for the merger to place is
 * neither numbered nor registered, and calling that a problem would fail every tree that has one.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCRIPT = join(HERE, 'check-migration-registry-ids.mjs')

const file = (fileName, identifier, id, registered = true) => ({
  fileName,
  identifier,
  id,
  registered,
})

const AGREEING = [
  file('760-push-subscriptions.ts', 'pushSubscriptionsMigration', 760),
  file('761-feature-flags.ts', 'featureFlagsMigration', 761),
]

/**
 * Write the tree: a module per entry holding its own `id` (none when `id` is null), and an
 * `index.ts` whose imports and `MIGRATIONS` array hold the entries marked registered.
 */
function build(entries) {
  const root = mkdtempSync(join(tmpdir(), 'lh-migration-ids-'))
  const dir = join(root, 'packages', 'db', 'src', 'migrations')
  mkdirSync(dir, { recursive: true })
  for (const item of entries) {
    const idLine = item.id === null ? '' : `  id: ${item.id},\n`
    writeFileSync(
      join(dir, item.fileName),
      `import type { Migration } from './runner'\n\nexport const ${item.identifier}: Migration = {\n${idLine}  name: '${item.fileName}',\n}\n`,
    )
  }
  const registered = entries.filter((item) => item.registered)
  const imports = registered
    .map((item) => `import { ${item.identifier} } from './${item.fileName.replace(/\.ts$/, '')}'`)
    .join('\n')
  const body = registered.map((item) => `  ${item.identifier},`).join('\n')
  writeFileSync(
    join(dir, 'index.ts'),
    `${imports}\n\nexport const MIGRATIONS: readonly Migration[] = [\n${body}\n]\n`,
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

test('a tree whose file names and registered ids agree passes', () => {
  withRoot(build(AGREEING), (root) => {
    const result = run(root)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /2 file\(s\), no id problem/)
  })
})

test('a file named for one number that registers another fails, naming both', () => {
  const entries = [file('720-reading-inbox.ts', 'readingInboxMigration', 717)]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /id_mismatch:720-reading-inbox\.ts:717!=720/)
  })
})

test('a numbered file the registry does not hold fails', () => {
  const entries = [...AGREEING, file('763-extra.ts', 'extraMigration', 763, false)]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /unregistered_numbered:763-extra\.ts/)
  })
})

test('an unnumbered file the registry holds fails', () => {
  const entries = [...AGREEING, file('reading-book.ts', 'readingBookMigration', 0)]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /unnumbered_registered:reading-book\.ts/)
  })
})

test('two files that register the same id fail', () => {
  const entries = [
    file('760-push-subscriptions.ts', 'pushSubscriptionsMigration', 760),
    file('761-feature-flags.ts', 'featureFlagsMigration', 760),
  ]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /duplicate_id:760/)
  })
})

test('a numbered file with no readable id fails instead of passing', () => {
  const entries = [...AGREEING, file('762-no-id.ts', 'noIdMigration', null, false)]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /no_id:762-no-id\.ts/)
  })
})

test('a registry that is not there is a could-not-run, not a finding', () => {
  // A registry this run could not read measured nothing, so it exits 2, which `run-checks.mjs:567`
  // reports as COULD-NOT-RUN rather than FAIL (#7560, #7998).
  const root = mkdtempSync(join(tmpdir(), 'lh-migration-ids-empty-'))
  withRoot(root, (dir) => {
    const result = run(dir)
    assert.equal(result.status, 2)
    assert.match(result.stderr, /cannot read .*index\.ts/)
    assert.match(result.stderr, /nothing was measured/)
  })
})

test('the unnumbered placeholder on its own is not a problem', () => {
  const entries = [...AGREEING, file('reading-book.ts', 'readingBookMigration', 0, false)]
  withRoot(build(entries), (root) => {
    const result = run(root)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /3 file\(s\), no id problem/)
  })
})
