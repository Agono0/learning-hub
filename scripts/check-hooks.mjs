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
 * The whole tree is what `check:members` runs and what `--update` writes, and it is the default.
 * `--changed-since <ref>` reads only the files the landing changed, because both rules are per-file:
 * a file nobody edited reports the findings it already reported at the base. That is a 121s gate on
 * the door and 0.03s per changed file, and it is the difference between a landing waiting on hooks
 * and not. Everything that could make the tree's answer depend on a file the landing did not open -
 * the baseline, the allowlist, the rules, biome.json, the lockfiles, the gate's own scripts, a
 * deletion, a baseline entry whose file is gone, or a landing wide enough to hit the cap - falls
 * back to the whole tree, and says so on the line it prints. `scripts/hooks-rules.mjs` names the
 * cases; this file only does the git call that feeds them.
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
import {
  describe,
  entriesForPaths,
  findingsFrom,
  regressions,
  scopeDecision,
  staleEntries,
} from './hooks-rules.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'hooks-baseline.json')
const ALLOWLIST = join(root, 'scripts', 'hooks-allowlist.json')
const BIN = join(root, 'node_modules', '.bin', 'biome')

/** Run Biome over the tree, or over `paths` when a landing is being read, and return its
 * diagnostics. Biome exits 1 when it has findings, so the exit code is not the result here: the JSON
 * report is. Biome applies biome.json's own include list to paths handed to it on the command line,
 * so a path the tree run would ignore is ignored here too rather than being linted twice under two
 * different rules. */
function lintTree(paths = null) {
  if (!existsSync(BIN)) {
    console.error(
      `hooks: ${BIN} is missing. Run the install (bun install) before this check; it is a step of check:members, which needs the tree's dev dependencies.`,
    )
    process.exit(1)
  }
  if (paths && paths.length === 0) return []
  const run = spawnSync(
    BIN,
    [
      'lint',
      ...(paths ?? ['.']),
      '--reporter=json',
      '--max-diagnostics=100000',
      '--no-errors-on-unmatched',
    ],
    { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
  if (run.error) {
    console.error(`hooks: could not run ${BIN}: ${run.error.message} - nothing was measured (exit 2)`)
    process.exit(2)
  }
  const text = run.stdout?.trim()
  if (!text) {
    console.error(
      `hooks: Biome printed no report (exit ${run.status}). ${run.stderr?.trim() ?? ''} - nothing was measured (exit 2)`,
    )
    process.exit(2)
  }
  try {
    return JSON.parse(text).diagnostics ?? []
  } catch {
    console.error(
      `hooks: Biome's report was not JSON: ${text.slice(0, 300)} - nothing was measured (exit 2)`,
    )
    process.exit(2)
  }
}

/** The paths one `git diff --name-only` names, or null when git could not answer. */
function gitPaths(args) {
  const run = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  if (run.error || run.status !== 0) return null
  return (run.stdout ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

const flagValue = (name) => {
  const index = process.argv.indexOf(name)
  return index >= 0 ? (process.argv[index + 1] ?? null) : null
}

const allowlist = requireBaseline(ALLOWLIST, 'allowlist')
const baseline = requireBaseline(BASELINE, 'baseline')

/**
 * The files this run reads: the whole tree, or the landing's own. A scope that cannot be established
 * - no ref given, or git refusing to diff it - is the whole tree, never an empty list: "nothing was
 * read" and "nothing is wrong" must not print the same line.
 */
function scopeForRun() {
  // `--update` rewrites the baseline from what this run read, so it is whole-tree by definition:
  // a baseline written from a landing's own files would delete every entry for the rest of the tree.
  if (process.argv.includes('--update')) {
    return { scoped: false, reason: 'the whole tree (--update writes the baseline from it)' }
  }
  const changedSince = flagValue('--changed-since')
  if (!changedSince) return { scoped: false, reason: 'the whole tree (no --changed-since given)' }
  const changed = gitPaths(['diff', '--name-only', '--diff-filter=ACMR', changedSince])
  const deleted = gitPaths(['diff', '--name-only', '--diff-filter=D', changedSince])
  // A file a lane has written but not committed is not in the diff, and reading the landing's own
  // files without it would report ok on a tree that has a violation in a file it never opened. The
  // door's worktree is a clean checkout and has none; a lane running this by hand does.
  const untracked = gitPaths(['ls-files', '--others', '--exclude-standard'])
  if (!changed || !deleted || !untracked) {
    return { scoped: false, reason: `the whole tree (git could not diff ${changedSince})` }
  }
  const decision = scopeDecision({
    changed: [...new Set([...changed, ...untracked])],
    deleted,
    baseline,
    exists: (path) => existsSync(join(root, path)),
  })
  if (!decision.scoped) return decision
  const paths = [...new Set([...changed, ...untracked])].filter((path) =>
    existsSync(join(root, path)),
  )
  return { ...decision, paths }
}

const scope = scopeForRun()
const current = findingsFrom(lintTree(scope.scoped ? scope.paths : null))
/** The baseline entries this run can speak for: the whole baseline when it read the whole tree. */
const baselineForRun = entriesForPaths(baseline, scope.scoped ? scope.paths : null)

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
    `hooks baseline written: ${total} findings in ${Object.keys(next).length} entries (${Object.keys(allowlist).length} allowlisted) - ${scope.reason}`,
  )
  process.exit(0)
}

const bad = regressions(current, baselineForRun, allowlist)
const stale = staleEntries(current, baselineForRun, allowlist)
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

const baselined = Object.values(baselineForRun).reduce((a, b) => a + b, 0)
const allowed = Object.keys(allowlist).reduce((a, key) => a + (current[key] ?? 0), 0)
console.log(
  `hooks: ok (${baselined} baselined in ${Object.keys(baselineForRun).length} entries, ${allowed} allowlisted, ${total} findings in the file(s) read, none new or stale) - ${scope.reason}`,
)

/**
 * A gate's baseline is its memory of what was already wrong. Absent, the gate would compare the
 * tree against nothing and report no findings - "nothing is wrong" and "I have no baseline" would
 * read the same, in the one situation where the baseline matters most. So an absent file is an
 * error naming the file, not an empty baseline. A present file that is empty still means "no debt".
 */
function requireBaseline(file, what) {
  if (!existsSync(file)) {
    console.error(
      `check-hooks: no ${what} at ${file} - refusing to report "no findings" against nothing, which is a could-not-run (exit 2)`,
    )
    process.exit(2)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
