#!/usr/bin/env node
/**
 * React hooks ratchet — `npm run check:hooks`, a step of check:members.
 *
 * The two rules that keep hooks honest:
 *
 *   useHookAtTopLevel         (`rules-of-hooks`) a hook called conditionally, in a loop, or from
 *                             something that is neither a component nor a hook
 *   useExhaustiveDependencies (`exhaustive-deps`) an effect whose dependency list does not match
 *                             what its body reads
 *
 * Both come from Biome, the Rust linter, not from eslint-plugin-react-hooks. The repo already runs
 * eslint for the TypeScript and error-class rules (eslint.config.mjs) and Prettier for style; Biome
 * is wired here as a linter only, with its formatter and assist off in biome.json, so it adds the
 * hooks rules without taking over formatting or duplicating the eslint config. The rules were
 * verified as implemented, not planned: `biome lint --reporter=json` reports both categories on this
 * tree, and Biome's own docs list them as correctness rules available since v1.0.0
 * (biomejs.dev/linter/rules/use-hook-at-top-level, .../use-exhaustive-dependencies).
 *
 * Existing violations are recorded in scripts/hooks-baseline.json and new ones fail, so the count
 * can only go down. Same shape as check:plural and check:callers: a baseline that only shrinks, a
 * failure for anything new, and a failure for a baseline entry the tree no longer reaches — fixed,
 * fixed partway, or the file is gone — so nobody has to guess whether the number is still true.
 *
 * The partway case is deliberate and it is the reason this gate is trusted: three sites in one file
 * with the same message, two of them fixed, is a baseline that records 3 against a tree of 1. It
 * fails here and the fix is `--update`, which is also the only thing that lowers the number. A PR
 * that fixes one of several identical findings therefore has to run `--update` before it can go
 * green. That is the point, not an accident: an entry that is allowed to stay wrong is how the
 * number stops meaning anything.
 *
 *   node scripts/check-hooks.mjs            check (exit 1 on a new violation or a stale entry)
 *   node scripts/check-hooks.mjs --update   rewrite the baseline from this tree
 *
 * What it cannot see, so a pass is not read as more than it is:
 *   - a plain function whose name starts with `use` is a hook to Biome, so a non-React file that
 *     calls a helper named `useSomething()` is reported as a hook called from a non-hook. Seven of the
 *     current findings (four identities) are that shape; they sit in scripts/hooks-allowlist.json with the reason
 *     rather than in the baseline, and a new one goes there the same way. The rules cannot tell a
 *     naming convention from a hook.
 *   - the gate only sees what Biome parses. It lints the JS/TS files biome.json lists; a file Biome
 *     cannot parse (a `.ts` holding JSX is fine, a template string with invalid syntax is not) would
 *     be skipped silently, so the count is a floor, not a ceiling.
 *   - it says nothing about whether a dependency Biome wants is a good idea to add. Adding one to
 *     silence the rule can turn a stable effect into a re-running one; the rule is right about the
 *     list, not about the fix.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, findingsFrom, regressions, staleEntries } from './hooks-rules.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'hooks-baseline.json')
const ALLOWLIST = join(root, 'scripts', 'hooks-allowlist.json')
const BIN = join(root, 'node_modules', '.bin', 'biome')

/** Run Biome over the tree and return its diagnostics. Biome exits 1 when it has findings, so the
 * exit code is not the result here: the JSON report is. */
function lintTree() {
  if (!existsSync(BIN)) {
    console.error(
      `hooks: ${BIN} is missing. Run the install (bun install) before this check; it is a step of check:members, which needs the tree's dev dependencies.`,
    )
    process.exit(1)
  }
  const run = spawnSync(
    BIN,
    ['lint', '.', '--reporter=json', '--max-diagnostics=100000', '--no-errors-on-unmatched'],
    { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
  if (run.error) {
    console.error(`hooks: could not run ${BIN}: ${run.error.message}`)
    process.exit(1)
  }
  const text = run.stdout?.trim()
  if (!text) {
    console.error(
      `hooks: Biome printed no report (exit ${run.status}). ${run.stderr?.trim() ?? ''}`,
    )
    process.exit(1)
  }
  try {
    return JSON.parse(text).diagnostics ?? []
  } catch {
    console.error(`hooks: Biome's report was not JSON: ${text.slice(0, 300)}`)
    process.exit(1)
  }
}

const current = findingsFrom(lintTree())
const allowlist = requireBaseline(ALLOWLIST, 'allowlist')
const baseline = requireBaseline(BASELINE, 'baseline')

if (process.argv.includes('--update')) {
  const next = Object.fromEntries(
    Object.keys(current)
      .filter((key) => !(key in allowlist))
      .sort()
      .map((key) => [key, current[key]]),
  )
  writeFileSync(BASELINE, JSON.stringify(next, null, 2) + '\n')
  const total = Object.values(next).reduce((a, b) => a + b, 0)
  console.log(
    `hooks baseline written: ${total} findings in ${Object.keys(next).length} entries (${Object.keys(allowlist).length} allowlisted)`,
  )
  process.exit(0)
}

const bad = regressions(current, baseline, allowlist)
const stale = staleEntries(current, baseline, allowlist)
const total = Object.values(current).reduce((a, b) => a + b, 0)

if (bad.length) {
  for (const b of bad) {
    const { path, rule, message } = describe(b.key)
    console.error(`hooks: ${path} ${rule} — ${message} (baselined ${b.was}, now ${b.now})`)
  }
  console.error(
    'Fix the hook: call it unconditionally at the top of the component or a custom hook, or list exactly what the effect reads. A new violation is never baselined.',
  )
}

if (stale.length) {
  for (const entry of stale) {
    const { path, rule } = describe(entry.key)
    console.error(
      `hooks: baseline entry ${path} ${rule} records ${entry.was}, the tree has ${entry.now} — stale by ${entry.was - entry.now}`,
    )
  }
  console.error(
    'Run `node scripts/check-hooks.mjs --update` in this PR so the baseline goes down. A count the tree no longer reaches is the same defect as an entry with nothing left: the number has to be true, whether it is fixed outright or fixed partway.',
  )
}

if (bad.length || stale.length) process.exit(1)

const baselined = Object.values(baseline).reduce((a, b) => a + b, 0)
const allowed = Object.keys(allowlist).reduce((a, key) => a + (current[key] ?? 0), 0)
console.log(
  `hooks: ok (${baselined} baselined in ${Object.keys(baseline).length} entries, ${allowed} allowlisted, ${total} findings in all, none new or stale)`,
)

/**
 * A gate's baseline is its memory of what was already wrong. Absent, the gate would compare the
 * tree against nothing and report no findings - "nothing is wrong" and "I have no baseline" would
 * read the same, in the one situation where the baseline matters most. So an absent file is an
 * error naming the file, not an empty baseline. A present file that is empty still means "no debt".
 */
function requireBaseline(file, what) {
  if (!existsSync(file)) {
    console.error(`check-hooks: no ${what} at ${file} - refusing to report "no findings" against nothing`)
    process.exit(1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
