#!/usr/bin/env node
/**
 * A migration's registered id must match the number in its file name, checked without a build.
 *
 * ## The class this exists for
 *
 * `assertMigrationOrder` compares the ids `MIGRATIONS` holds, and nothing compared those ids with
 * the numbers in the file names. A file named for one number and registering another therefore
 * passed every typecheck and only surfaced as a thrown order error in whichever branch merged next
 * to another claimant: three files in the 720/718/719 band each registered 717, and their suites
 * printed "14 skipped" rather than failing because the throw lands in `beforeAll`.
 *
 * ## Why this is a `.mjs` and not a `.ts`
 *
 * It ran as `tsx scripts/check-migration-registry-ids.ts`, which imports the registry to read it.
 * Importing `packages/db/src/migrations/index.ts` pulls the package's runtime imports with it, so
 * on a checkout with no `node_modules` - the landing lane's box, a fresh worktree - the step died
 * on `Cannot find module 'drizzle-orm/better-sqlite3'` before it asked its own question, and
 * `check:migration-ids` sat in the runner as a member that could not run. `check:migration-order`
 * closed the same hole by moving to `scripts/check-migration-order.mjs` (#7437), and this file
 * follows that shape: node built-ins only, the registry's import map and array order read as text,
 * each migration's own `id` read from its own module, the file name read from the directory.
 *
 * ## It fails when it cannot answer
 *
 * An unreadable registry, an array element with no import, a migration module with no parseable
 * `id`, a migrations directory that cannot be listed: each exits 1 and says which. There is no skip
 * path and no exit 2, because "I could not read the registry" reported as a skip is the hole this
 * file exists to close.
 *
 * `id: 0` is the deliberate exception: a file that ships unnumbered for the merger to place is
 * neither numbered nor registered (packages/db/src/migrations/reading-book.ts).
 *
 *   node scripts/check-migration-registry-ids.mjs
 *   node scripts/check-migration-registry-ids.mjs --root /tmp/checkout-at-an-old-commit
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkRegistry, stripComments } from './check-migration-order.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const DEFAULT_ROOT = dirname(HERE)

/** Migrations directory, relative to the root being checked. */
export const MIGRATIONS_DIR = 'packages/db/src/migrations'

/** Files in the migrations directory that are not migrations. */
const NOT_A_MIGRATION = new Set(['index.ts', 'runner.ts', 'registry-ids.ts'])

/** A file that carries its number: `720-reading-inbox.ts`. */
const NUMBERED = /^(\d+)-.+\.ts$/

/** The number in the file name, or null for a file that ships unnumbered on purpose. */
export function filenameNumber(fileName) {
  const match = NUMBERED.exec(fileName)
  return match ? Number(match[1]) : null
}

/** The `id` a migration module declares, or null when it declares none that can be read. */
export function declaredId(source) {
  const match = /\bid:\s*(\d+)\b/.exec(stripComments(source))
  return match ? Number(match[1]) : null
}

/**
 * Every migration file on disk with the id it declares and whether `MIGRATIONS` holds that id.
 * `problems` holds every reason a file could not be read, because a file that cannot be read is a
 * file whose id cannot be checked.
 */
export function registryFiles({ root, registered }) {
  const dir = join(root, MIGRATIONS_DIR)
  const problems = []
  const files = []
  let names
  try {
    names = readdirSync(dir)
  } catch (error) {
    return { files, problems: [`cannot list ${dir}: ${error.message}`] }
  }
  for (const fileName of names.sort()) {
    if (!fileName.endsWith('.ts') || NOT_A_MIGRATION.has(fileName)) continue
    let source
    try {
      source = readFileSync(join(dir, fileName), 'utf8')
    } catch (error) {
      problems.push(`${fileName}: cannot read: ${error.message}`)
      continue
    }
    const id = declaredId(source)
    files.push({ fileName, id, registered: id !== null && registered.has(id) })
  }
  return { files, problems }
}

/**
 * The id question, one finding per problem, each naming the file:
 *
 *   unnumbered_registered   the file carries no number but the registry holds it
 *   unregistered_numbered   the file carries a number and the registry does not hold it
 *   no_id                   a numbered file that declares no readable `id`
 *   id_mismatch             the file registers a different id than its name says
 *   duplicate_id            two files register the same id
 *
 * `registry-ids.ts` in the package asks the same question for the vitest side; `no_id` is the one
 * place this file is stricter, because a file with no id at all is not the same finding as a file
 * with the wrong one.
 */
export function checkRegistryIds(files) {
  const findings = []
  const seen = new Map()
  for (const file of files) {
    const number = filenameNumber(file.fileName)
    if (number === null) {
      if (file.registered) findings.push(`unnumbered_registered:${file.fileName}`)
      continue
    }
    if (file.id === null) {
      findings.push(`no_id:${file.fileName}`)
      continue
    }
    if (!file.registered) findings.push(`unregistered_numbered:${file.fileName}`)
    if (file.id !== number) findings.push(`id_mismatch:${file.fileName}:${file.id}!=${number}`)
    if (seen.has(file.id)) findings.push(`duplicate_id:${file.id}`)
    else seen.set(file.id, file.fileName)
  }
  return findings
}

/** Read the registry and the directory, and report what could not be answered and what is wrong. */
export function check({ root }) {
  const registry = checkRegistry({ root })
  if (registry.problems.length)
    return { ok: false, problems: registry.problems, findings: [], checked: 0 }
  const registered = new Set(registry.entries.map((entry) => entry.id))
  const { files, problems } = registryFiles({ root, registered })
  if (problems.length) return { ok: false, problems, findings: [], checked: files.length }
  const findings = checkRegistryIds(files)
  return { ok: findings.length === 0, problems: [], findings, checked: files.length }
}

function main() {
  const args = process.argv.slice(2)
  const rootFlag = args.indexOf('--root')
  const root = rootFlag >= 0 ? resolve(args[rootFlag + 1]) : DEFAULT_ROOT
  const result = check({ root })
  for (const problem of result.problems) console.error(`migration registry ids: ${problem}`)
  for (const finding of result.findings) console.error(`migration registry ids: ${finding}`)
  // A finding outranks a could-not-run: a run that also found an id problem is a measured red, and
  // a red is never softened into "I could not look". Only a run that measured nothing exits 2, the
  // repo's could-not-run code (`run-checks.mjs:567` reports it as COULD-NOT-RUN, not FAIL), so a
  // lane that broke nothing is not told it broke something (#7560, #7998).
  if (result.findings.length > 0) {
    console.error(
      `migration registry ids: FAIL (${result.findings.length} problem(s) in ${result.checked} file(s))`,
    )
    process.exit(1)
  }
  if (result.problems.length > 0) {
    console.error(
      'migration registry ids: the registry could not be read, so nothing was measured - exit 2 is could-not-run, not a finding',
    )
    process.exit(2)
  }
  console.log(`migration registry ids: ${result.checked} file(s), no id problem`)
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main()
