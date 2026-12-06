#!/usr/bin/env node
/**
 * Writes `scripts/ui-hardcoded-strings.baseline.json`, the allowance `check:ui-strings` compares
 * the kit against.
 *
 * Why this is its own entry point: a check that can rewrite its own baseline from inside the
 * pipeline cannot fail. A branch adds copy, runs the check, reads the failure, runs the writer, and
 * the gate goes green with the new copy recorded as allowed. So the writer is separate, it is not a
 * step of `check:members`, and it refuses to run anywhere but `main` - the baseline is a fact about
 * the merged tree, and no branch may raise it on the way in. `--write` on the check itself is an
 * error for the same reason.
 *
 * Usage:
 *   npm run write:ui-strings     on main only; on any other ref it exits 2 and writes nothing
 */
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { survey } from './check-ui-hardcoded-strings.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BASELINE = join(root, 'scripts/ui-hardcoded-strings.baseline.json')

const branch = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
  cwd: root,
  encoding: 'utf8',
})
const ref = (branch.stdout ?? '').trim()
if (branch.status !== 0 || ref !== 'main') {
  console.error(
    `ui copy: refusing to write the baseline on "${ref || 'unknown ref'}" (exit ${branch.status}). The baseline is a fact about main; a branch cannot raise its own allowance. Check out main and run it there.`,
  )
  process.exit(2)
}

const { counts } = survey()
const names = Object.keys(counts).sort()
const next = Object.fromEntries(names.map((n) => [n, counts[n]]))
writeFileSync(BASELINE, `${JSON.stringify(next, null, 2)}\n`)
const total = names.reduce((a, n) => a + counts[n], 0)
console.log(`ui copy: baseline written on main, ${names.length} file(s), ${total} literal(s)`)
