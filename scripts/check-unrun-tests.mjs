#!/usr/bin/env node
/**
 * check-unrun-tests.mjs - a test file under `scripts/` that nothing runs is not coverage.
 *
 * Why this exists. Thirteen test files under `scripts/` had cases, and no npm script and no CI step
 * ever executed them (issue #3224). Every green conclusion this repo drew was drawn without them,
 * and they read as coverage in review while being unable to fail anything. The change that added
 * this gate wires ten of them into `check:tooling` and states a reason for the other two. What the
 * gate stops is the fourteenth: `check:tooling` lists its files by hand, and until now nothing
 * checked the list.
 *
 * It is a listing check, not a test runner. It does not need to know what a file does, only that
 * something would run it. "Something" is a `package.json` script, root or workspace, or a line in
 * `.github/workflows`. A husky hook is deliberately not one of those: hooks do not fire in CI, do
 * not fire from a worktree, and do not fire where husky was never installed, which is the hole
 * `check:identity` had until it got a CI job (#3082).
 *
 * Two ways this must not pass while finding nothing, both of them measured in
 * `run-node-tests.mjs`, which exists because of them:
 *
 * - `node --test a.test.mjs gone.test.mjs` exits 0 having run only the file that exists, so a
 *   discovery that returns nothing must fail rather than report a clean tree;
 * - a test file with no cases still reports `# tests 1 / # pass 1`, so "the file is listed" is not
 *   "the file has tests". That second question belongs to `run-node-tests.mjs` and its pass-count
 *   floor, not here.
 *
 * Run: node scripts/check-unrun-tests.mjs [repo-root]
 * Exit 0 when every test file under `scripts/` is run by something or carries a stated reason.
 * Exit 1 when one is not, when a stated reason names a file that does not exist, or when the walk
 * found fewer files than the floor.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * The number of test files this gate expects to find. Measured on 2026-12-06: 54 files under
 * `scripts/`. A discovery that comes back under the floor is a broken walk or a moved directory,
 * not a tree with fewer tests, and it must not read as a pass. Raise it when the tree grows; it is
 * a floor, never an equality, so adding a test file never fails this.
 */
const FLOOR = 50

const TEST_FILE = /\.test\.(?:mjs|cjs|js|ts)$/

/**
 * Test files that nothing runs, each with the reason it is not wired. A reason is a statement of
 * fact that a reader can check, not a waiver: when the file starts being run, delete its entry, and
 * the gate fails if an entry names a file that no longer exists.
 */
export const REASONS = {
  'scripts/check-hub-registry.test.mjs':
    'a vitest file (describe/it/expect from vitest) in a directory no vitest project includes, so ' +
    'no runner can collect it; it needs converting to node:test or a vitest project over scripts/',
  'scripts/sweep-baseline.test.mjs':
    'cannot load: it imports ROUTES from ./ux-shots.mjs, which no longer exports it (discoverRoutes() ' +
    'replaced it), and its 32-row assumption is stale against a 52-row baseline that now carries ' +
    '200x250 and 300x640 widget variants. Broken by two refactors nobody saw because nothing ran it',
}

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else if (TEST_FILE.test(entry.name)) out.push(path)
  }
  return out
}

/** Every `package.json` script value in the tree, root and workspaces. */
function scriptValues(root) {
  const out = []
  const paths = [join(root, 'package.json')]
  for (const group of ['apps', 'packages']) {
    let names
    try {
      names = readdirSync(join(root, group), { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of names)
      if (entry.isDirectory()) paths.push(join(root, group, entry.name, 'package.json'))
  }
  for (const path of paths) {
    let parsed
    try {
      parsed = JSON.parse(readFileSync(path, 'utf8'))
    } catch {
      continue
    }
    for (const value of Object.values(parsed.scripts ?? {})) out.push(String(value))
  }
  return out
}

/** Every line of every workflow, comments dropped. */
function workflowLines(root) {
  const dir = join(root, '.github', 'workflows')
  let names
  try {
    names = readdirSync(dir)
  } catch {
    return []
  }
  const out = []
  for (const name of names) {
    if (!/\.ya?ml$/.test(name)) continue
    for (const line of readFileSync(join(dir, name), 'utf8').split('\n'))
      if (!line.trim().startsWith('#')) out.push(line)
  }
  return out
}

export function findUnrun(root = ROOT) {
  const files = walk(join(root, 'scripts'))
  const runners = [...scriptValues(root), ...workflowLines(root)].join('\n')
  const unrun = []
  const reasoned = []
  for (const file of files.sort()) {
    const rel = relative(root, file).split('\\').join('/')
    const named =
      runners.includes(rel) || runners.includes(rel.slice(rel.lastIndexOf('/') + 1))
    if (named) continue
    if (REASONS[rel]) reasoned.push([rel, REASONS[rel]])
    else unrun.push(rel)
  }
  const stale = Object.keys(REASONS).filter((rel) => !files.some((f) => relative(root, f) === rel))
  return { files: files.length, unrun, reasoned, stale }
}

function main(argv) {
const root = resolve(argv[2] ?? ROOT)
const { files, unrun, reasoned, stale } = findUnrun(root)

for (const [rel, reason] of reasoned) console.log(`KNOWN ${rel}\n      ${reason}`)

const failures = []
if (files < FLOOR)
  failures.push(
    `found ${files} test file(s) under scripts/, below the floor of ${FLOOR}: this gate measured ` +
      'nothing, which is not a pass',
  )
for (const rel of unrun)
  failures.push(
    `${rel} is run by no package.json script and no workflow step, so nothing it says can fail a build`,
  )
for (const rel of stale) failures.push(`${rel} has a stated reason but does not exist`)

if (failures.length > 0) {
  console.log('')
  for (const line of failures) console.log(`FAIL ${line}`)
  console.log(
    '\nA test file under scripts/ has to be named by a package.json script or a workflow step, or ' +
      'carry a reason in REASONS in scripts/check-unrun-tests.mjs.',
  )
  process.exit(1)
}

console.log(
  `\nok: ${files} test file(s) under scripts/, every one run by a script or a workflow step, ` +
    `${reasoned.length} with a stated reason`,
)
}

// Importing this module must not run the gate: the test imports REASONS and spawns the CLI.
if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv)
