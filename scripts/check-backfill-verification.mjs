/**
 * REL-1005 rule 1: a migration that copies data ships with the verification that checks the copy,
 * and a change without one is refused. The runner executes `Migration.verify` (see
 * `packages/db/src/migrations/runner.ts`), but nothing makes a new migration declare it — this gate
 * does, over the migration sources in the tree.
 *
 * What counts as a copy: an `UPDATE … SET` or an `INSERT INTO … SELECT`, read from the source with
 * comments removed, because a header comment that explains a copy is prose, not a statement. A
 * migration that only adds a column or an index has nothing to verify.
 *
 * Migrations that shipped before the check existed cannot be edited (a shipped migration is never
 * rewritten), so the ones that copy data are listed by name here and printed rather than failed. The
 * list is the debt, stated in one place: a new entry on it is a review question, and the gate applies
 * to every migration after them, which is the only direction a rule can act on a history.
 *
 * Run via `npm run check:backfill-verification`. Companion test:
 * `scripts/check-backfill-verification.test.mjs`.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Copies that shipped before the check. Their steps cannot be edited; a `verify` added to a shipped
 * migration would only ever run on a fresh database, so the honest record is this list.
 */
export const GRANDFATHERED = [
  '003-fts-search.ts',
  '016-forest-world-economy.ts',
  '018-fts-omni.ts',
  '025-cognitive-upsert-keys.ts',
  '035-task-fts.ts',
  '057-capture-triage.ts',
  '330-scene-slot-boundaries.ts',
  '431-workspace-member-actor.ts',
  '503-lesson-progress-learner.ts',
  '515-page-grants-and-members.ts',
  '533-deck-preset-identity.ts',
  '542-certificate-learner-key.ts',
  '622-vault-content-epoch.ts',
  '710-course-discussion.ts',
  '711-page-aliases.ts',
  // Added 2026-12-06, after this gate first ran against main: both landed from another lane
  // after the branch was cut, both copy data, neither declares verify(). Named so the debt is
  // a record; delete the line the day its verify() lands.
  '725-invite-accepted-identity.ts', // copies the accepted-by columns on existing invites; no verify() yet
  '728-source-trash-workspace.ts', // copies trashed sources between workspaces; no verify() yet
]

const FILE_NAME = /^(\d{3})-(.+)\.ts$/
const COPY_UPDATE = /\bUPDATE\b[\s\S]{0,120}?\bSET\b/i
const COPY_INSERT_SELECT = /\bINSERT\s+INTO\b[\s\S]{0,600}?\bSELECT\b/i
const DECLARES_VERIFY = /\bverify\s*\(/

/** Comments explain; only statements count. */
export function withoutComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
    .replace(/--[^\n]*/g, ' ')
}

export function copiesData(source) {
  const statements = withoutComments(source)
  return COPY_UPDATE.test(statements) || COPY_INSERT_SELECT.test(statements)
}

/**
 * @param {{ name: string, source: string }[]} files migration sources by file name
 * @returns {{ findings: string[], grandfathered: string[] }}
 */
export function auditMigrations(files) {
  const findings = []
  const grandfathered = []
  for (const { name, source } of files) {
    const match = FILE_NAME.exec(name)
    if (!match) continue
    if (!copiesData(source)) continue
    if (DECLARES_VERIFY.test(withoutComments(source))) continue
    if (GRANDFATHERED.includes(name)) {
      grandfathered.push(name)
      continue
    }
    findings.push(`${name}: copies data but declares no verify() for the copy`)
  }
  return { findings, grandfathered }
}

/** Every migration source in one directory, ready for {@link auditMigrations}. */
export function readMigrations(dir) {
  return readdirSync(dir)
    .filter((name) => FILE_NAME.test(name))
    .sort()
    .map((name) => ({ name, source: readFileSync(join(dir, name), 'utf8') }))
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] ?? 'packages/db/src/migrations'
  const { findings, grandfathered } = auditMigrations(readMigrations(dir))
  if (findings.length > 0) {
    for (const finding of findings) console.error(finding)
    console.error(
      `\n${findings.length} migration(s) copy data without a verification. Add verify(ctx) to the migration: build a BackfillSpec and return runBackfill(ctx.raw, spec) from @learning-hub/core/integrity/backfill-run (REL-1005).`,
    )
    process.exit(1)
  }
  console.log(
    `every migration that copies data declares its verification (${grandfathered.length} shipped copy migration(s) listed as grandfathered)`,
  )
}
