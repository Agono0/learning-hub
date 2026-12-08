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
 * something would run it. "Something" is one of three things, and a bare `package.json` script is
 * not one of them:
 *
 *   1. a script `scripts/run-checks.mjs` runs, which is to say a MEMBERS entry;
 *   2. a line in `.github/workflows`, either naming the file or running the script that names it;
 *   3. a script that states in `NOT_IN_RUNNER` in run-checks.mjs why it is not in the runner.
 *
 * The third path is a stated reason, not a pass, and it prints the reason. A script in none of the
 * three is a script nobody calls, which is the same defect in a nicer outfit: the file it names
 * cannot fail a build. That distinction is the whole point of this gate, so it is checked here
 * rather than assumed: a package.json script is a name, and a name is not a run.
 *
 * A husky hook is deliberately not one of those three: hooks do not fire in CI, do not fire from a
 * worktree, and do not fire where husky was never installed, which is the hole `check:identity` had
 * until it got a CI job (#3082).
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
 * Exit 1 when one is not, when its only route is a script nothing calls, when a stated reason names
 * a file that does not exist, or when the walk found fewer files than the floor.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MEMBERS, NOT_IN_RUNNER } from './run-checks.mjs'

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
export const REASONS = {}

/**
 * A file that asks vitest for its cases cannot be started by `node --test`. Anchored to the start of
 * a line so a fixture string that writes a vitest import into a scratch file is not mistaken for
 * the file asking for vitest itself.
 */
const IMPORTS_VITEST = /^import[^\n]*from ['"]vitest['"]/m

/**
 * Every `include:` glob in every vitest config in the repo, as absolute paths. A waiver is only
 * worth the paper it is written on when the config agrees the file can never be collected, so the
 * gate reads the config instead of trusting the list.
 */
function vitestIncludes(root) {
  const configs = ['vitest.config.ts', 'vitest.config.mjs', 'vitest.e2e.config.mjs'].map((n) =>
    join(root, n),
  )
  for (const group of ['apps', 'packages']) {
    let entries
    try {
      entries = readdirSync(join(root, group), { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      let names
      try {
        names = readdirSync(join(root, group, entry.name))
      } catch {
        continue
      }
      for (const name of names)
        if (/^vitest\..*config\.(?:ts|mjs|js)$/.test(name))
          configs.push(join(root, group, entry.name, name))
    }
  }
  const out = []
  for (const config of configs) {
    let text
    try {
      text = readFileSync(config, 'utf8')
    } catch {
      continue
    }
    for (const block of text.matchAll(/include:\s*\[([^\]]*)\]/g))
      for (const glob of block[1].matchAll(/['"]([^'"]+)['"]/g))
        out.push(join(dirname(config), glob[1]))
  }
  return out
}

/** Whether a project's include glob reaches this file: the text before the first wildcard decides. */
function collected(includes, file) {
  return includes.some((glob) => {
    const fixed = glob.split('*')[0]
    return file.startsWith(fixed)
  })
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

/** Root `package.json` scripts as [name, value], so a route is judged by which script names it. */
function rootScripts(root) {
  let parsed
  try {
    parsed = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  } catch {
    return []
  }
  return Object.entries(parsed.scripts ?? {}).map(([name, value]) => [name, String(value)])
}

/**
 * Workspace script values. A workspace's own pipeline runs its scripts, so a name here counts as a
 * route: the root `test` script, which carries a stated reason, is what invokes them.
 */
function workspaceScriptValues(root) {
  const out = []
  for (const group of ['apps', 'packages']) {
    let names
    try {
      names = readdirSync(join(root, group), { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of names) {
      if (!entry.isDirectory()) continue
      let parsed
      try {
        parsed = JSON.parse(readFileSync(join(root, group, entry.name, 'package.json'), 'utf8'))
      } catch {
        continue
      }
      for (const value of Object.values(parsed.scripts ?? {})) out.push(String(value))
    }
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
  const workflows = workflowLines(root).join('\n')
  const scripts = rootScripts(root)
  const workspaceValues = workspaceScriptValues(root)
  const includes = vitestIncludes(root)
  const names = (value, rel, base) => value.includes(rel) || value.includes(base)
  const invokes = (name) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`npm run ${escaped}(?![\\w:.-])`).test(workflows)
  }

  const unrun = []
  const uncalled = []
  const uncollectable = []
  const reasoned = []
  const reasonedByScript = []

  for (const file of files.sort()) {
    const rel = relative(root, file).split('\\').join('/')
    const base = rel.slice(rel.lastIndexOf('/') + 1)

    // A file that asks vitest for its cases cannot be started by any runner here, whatever a script
    // says about it: no vitest project includes scripts/, so a reason would only restate that
    // nothing collects it. The config decides this, not a hand-written list.
    if (IMPORTS_VITEST.test(readFileSync(file, 'utf8')) && !collected(includes, file)) {
      uncollectable.push(rel)
      continue
    }

    // Path 2, direct: a workflow step names the file.
    if (names(workflows, rel, base)) continue

    const routes = scripts.filter(([, value]) => names(value, rel, base)).map(([name]) => name)

    // Path 1, and path 2 through a script: the runner runs it, or a workflow runs the script.
    if (routes.some((name) => MEMBERS.includes(name) || invokes(name))) continue
    if (workspaceValues.some((value) => names(value, rel, base))) continue

    // Path 3: the only script naming it states why it is not in the runner.
    const stated = routes.filter((name) => NOT_IN_RUNNER[name])
    if (stated.length > 0) {
      reasonedByScript.push([rel, stated, NOT_IN_RUNNER[stated[0]]])
      continue
    }

    // A script nothing calls is not a route, however official its name looks.
    if (routes.length > 0) {
      uncalled.push([rel, routes])
      continue
    }

    if (REASONS[rel]) reasoned.push([rel, REASONS[rel]])
    else unrun.push(rel)
  }

  const stale = Object.keys(REASONS).filter((rel) => !files.some((f) => relative(root, f) === rel))
  return {
    files: files.length,
    unrun,
    uncalled,
    uncollectable,
    reasoned,
    reasonedByScript,
    stale,
  }
}

function main(argv) {
  const root = resolve(argv[2] ?? ROOT)
  const { files, unrun, uncalled, uncollectable, reasoned, reasonedByScript, stale } =
    findUnrun(root)

  for (const [rel, reason] of reasoned) console.log(`KNOWN ${rel}\n      ${reason}`)
  for (const [rel, stated, reason] of reasonedByScript)
    console.log(
      `KNOWN ${rel}\n      named only by ${stated.join(', ')}, which states why it is not in the ` +
        `runner: ${reason}`,
    )

  const failures = []
  if (files < FLOOR)
    failures.push(
      `found ${files} test file(s) under scripts/, below the floor of ${FLOOR}: this gate measured ` +
        'nothing, which is not a pass',
    )
  for (const rel of uncollectable)
    failures.push(
      `${rel} asks vitest for its cases and no vitest project includes scripts/, so no runner can ` +
        'start it: convert it to node:test, as scripts/check-hub-registry.test.mjs was',
    )
  for (const rel of unrun)
    failures.push(
      `${rel} is run by no package.json script and no workflow step, so nothing it says can fail a build`,
    )
  for (const [rel, routes] of uncalled)
    failures.push(
      `${rel} is named only by ${routes.join(', ')}, and no MEMBERS entry, no workflow step and no ` +
        'stated reason in scripts/run-checks.mjs accounts for that script, so nothing it says can ' +
        'fail a build',
    )
  for (const rel of stale) failures.push(`${rel} has a stated reason but does not exist`)

  if (failures.length > 0) {
    console.log('')
    for (const line of failures) console.log(`FAIL ${line}`)
    console.log(
      '\nA test file under scripts/ has to be named by a script the runner runs, by a workflow ' +
        'step, or by a script that states why it is not in the runner. A package.json script ' +
        'nothing calls is not a route, and a vitest file under scripts/ has no route at all.',
    )
    process.exit(1)
  }

  console.log(
    `\nok: ${files} test file(s) under scripts/, every one run by a script the runner runs or by a ` +
      `workflow step, ${reasoned.length + reasonedByScript.length} by a stated reason`,
  )
}

// Importing this module must not run the gate: the test imports REASONS and spawns the CLI.
if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv)
