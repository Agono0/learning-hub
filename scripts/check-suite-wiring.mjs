#!/usr/bin/env node
/**
 * check-suite-wiring.mjs - a workspace that holds tests and runs `vitest run` itself cannot say
 * which files it ran.
 *
 * Why this exists. `vitest run` reports the files it reached. Nothing in that output says how many
 * files the config selects, so a filter that stops matching, a project whose include narrows, or a
 * run that never reached a directory leaves the step green over work it did not do. That is the
 * defect `check-test-collection.mjs` was written for: it wraps the run, reads the config's own file
 * set through vitest's resolver, and fails when the run reached fewer files than the config selects.
 * apps/web and packages/core run their suite through it; six other workspaces ran bare `vitest run`,
 * which meant 600 test files whose step could not be held against its own config (#7094).
 *
 * This is the check for the seventh. It is deliberately not a file-level list: a table of 5,822
 * test files would be a second copy of the configs' include globs, and a copy is what drifts. It
 * reads ten `package.json` files and each workspace's own vitest config, and it decides one thing
 * per workspace - does the `test` script go through the collection wrapper.
 *
 * What it fails on, and nothing else:
 *
 *   - a workspace under `apps/` or `packages/` that holds at least one file matching its own
 *     vitest config's `include`, and whose `test` script does not invoke
 *     `scripts/check-test-collection.mjs`. The message names the workspace, the script it found and
 *     the file count, so the fix is readable from the message alone;
 *   - a workspace holding such files with no `test` script at all, which is the same defect one
 *     step earlier;
 *   - a walk that finds no workspace holding a test file, which is a broken walk rather than a
 *     clean tree, and must not read as a pass.
 *
 * What it does not decide: whether a workspace's config collects every file it should (that is
 * check-uncollected-tests), whether a particular run collected what it selected (that is
 * check-test-collection, at run time), or anything about files that belong to another runner.
 *
 * Run: node scripts/check-suite-wiring.mjs [repo-root]
 * Exit 0 when every workspace that holds tests runs its suite through the collection wrapper.
 * Exit 1 on a finding. Exit 2 when the walk found no workspace holding a test file.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** The wrapper whose presence in a `test` script is the whole question. */
export const WRAPPER = 'check-test-collection.mjs'

/** Directories no walk of this repo enters: build output, installs, caches, and the render dump. */
export const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.turbo',
  '.output',
  '.tauri',
  '.vitest',
  'coverage',
  'render-preview',
  '.cache',
])

/**
 * What vitest selects when a config names no `include`, from vitest's own default. Used only to
 * count a workspace's test files for the message; a config that narrows `include` is the collection
 * check's business, not this one's.
 */
export const DEFAULT_INCLUDE = ['**/*.{test,spec}.?(c|m)[jt]s?(x)']

/**
 * Translate one vitest include glob to a RegExp. Supports the forms this repo's configs use:
 * `**` (with or without a following slash), `*`, `?`, `?(a|b)` and `{a,b}`, and passes a character
 * class through unchanged so `[jt]s` keeps its meaning.
 */
export function globToRegExp(glob) {
  let re = ''
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*') {
      if (glob[i + 1] === '*') {
        if (glob[i + 2] === '/') {
          re += '(?:[^/]+/)*'
          i += 2
        } else {
          re += '.*'
          i += 1
        }
      } else {
        re += '[^/]*'
      }
    } else if (c === '?') {
      if (glob[i + 1] === '(') {
        const end = glob.indexOf(')', i)
        if (end > -1) {
          re += `(?:${glob.slice(i + 2, end)})?`
          i = end
        } else {
          re += '[^/]'
        }
      } else {
        re += '[^/]'
      }
    } else if (c === '{') {
      const end = glob.indexOf('}', i)
      if (end > -1) {
        const parts = glob
          .slice(i + 1, end)
          .split(',')
          .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        re += `(?:${parts.join('|')})`
        i = end
      } else {
        re += '\\{'
      }
    } else if (c === '[') {
      const end = glob.indexOf(']', i)
      if (end > -1) {
        re += glob.slice(i, end + 1)
        i = end
      } else {
        re += '\\['
      }
    } else if ('.+^$()|\\'.includes(c)) {
      re += '\\' + c
    } else {
      re += c
    }
  }
  return new RegExp('^' + re + '$')
}

/**
 * The balanced-brace body after `key: {`, or null. Braces inside strings would confuse it, which is
 * why it is only used on this repo's vitest configs: they name globs and imports, not objects.
 */
export function blockAfter(text, key) {
  const m = new RegExp(`(?:^|[^\\w.])${key}\\s*:\\s*\\{`).exec(text)
  if (!m) return null
  const start = m.index + m[0].length - 1
  let depth = 0
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{') depth++
    else if (text[i] === '}') {
      depth--
      if (depth === 0) return text.slice(start + 1, i)
    }
  }
  return null
}

/**
 * Every glob in a config's `test.include`, or vitest's default when it names none. `test` only:
 * a `coverage.include` names what to measure, not what to run, and reading it counted every source
 * file in packages/core as a test (6,184 files instead of 2,421).
 */
export function includeGlobs(configText) {
  let scope = blockAfter(configText, 'test') ?? configText
  const coverage = blockAfter(scope, 'coverage')
  if (coverage !== null) scope = scope.replace(coverage, '')
  const globs = []
  for (const m of scope.matchAll(/include:\s*(\[[^\]]*\]|'[^']*'|"[^"]*")/g)) {
    for (const s of m[1].matchAll(/'([^']*)'|"([^"]*)"/g)) globs.push(s[1] ?? s[2])
  }
  return globs.length ? globs : DEFAULT_INCLUDE
}

/** The `include` globs of every vitest config a workspace holds, unioned. */
export function workspaceIncludeGlobs(dir) {
  const globs = []
  for (const name of readdirSync(dir)) {
    if (!/^vitest(\.[\w-]+)?\.config\.[cm]?[jt]s$/.test(name)) continue
    globs.push(...includeGlobs(readFileSync(join(dir, name), 'utf8')))
  }
  return globs.length ? [...new Set(globs)] : DEFAULT_INCLUDE
}

/** Every file under `dir` whose path relative to it matches one of `globs`. */
export function testFilesIn(dir, globs, skip = SKIP_DIRS) {
  const matchers = globs.map(globToRegExp)
  const found = []
  const walk = (current) => {
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (skip.has(entry.name)) continue
        walk(join(current, entry.name))
      } else if (entry.isFile()) {
        const rel = relative(dir, join(current, entry.name)).split('\\').join('/')
        if (matchers.some((re) => re.test(rel))) found.push(rel)
      }
    }
  }
  walk(dir)
  return found
}

/** Every workspace under `apps/` and `packages/`, with its test script and test file count. */
export function discoverWorkspaces(root = ROOT) {
  const out = []
  for (const group of ['apps', 'packages']) {
    const base = join(root, group)
    if (!existsSync(base)) continue
    for (const name of readdirSync(base)) {
      const dir = join(base, name)
      const pkgFile = join(dir, 'package.json')
      if (!existsSync(pkgFile)) continue
      const pkg = JSON.parse(readFileSync(pkgFile, 'utf8'))
      const script = typeof pkg.scripts?.test === 'string' ? pkg.scripts.test : null
      const files = testFilesIn(dir, workspaceIncludeGlobs(dir))
      out.push({ name: pkg.name, rel: `${group}/${name}`, script, files: files.length })
    }
  }
  return out
}

/**
 * What one workspace's wiring is. `wrapped` is the only pass; every other answer over a workspace
 * that holds test files is a finding, and `no-tests` is not a verdict at all.
 */
export function classify(workspace) {
  if (workspace.files === 0) return 'no-tests'
  if (!workspace.script) return 'missing'
  if (workspace.script.includes(WRAPPER)) return 'wrapped'
  return 'unwrapped'
}

/** The line a finding prints: the workspace, the script it found, the file count, and the fix. */
export function findingLine(workspace) {
  const count = `${workspace.files} test file(s)`
  if (!workspace.script) {
    return `${workspace.rel} (${workspace.name}) holds ${count} and has no \`test\` script, so no step runs them: give it one that goes through scripts/${WRAPPER}`
  }
  return `${workspace.rel} (${workspace.name}) holds ${count} and its \`test\` script is \`${workspace.script}\`, which reports what it ran but not what its config selects: run it through scripts/${WRAPPER}, as apps/web and packages/core do`
}

function main() {
  const root = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? ROOT
  const workspaces = discoverWorkspaces(root)
  const withTests = workspaces.filter((w) => w.files > 0)
  if (withTests.length === 0) {
    console.error(
      `suite wiring: the walk found ${workspaces.length} workspace(s) under apps/ and packages/ and not one test file, which is a broken walk rather than a clean tree`,
    )
    process.exit(2)
  }
  const findings = []
  for (const workspace of workspaces) {
    const verdict = classify(workspace)
    if (verdict === 'wrapped')
      console.log(
        `ok ${workspace.rel} - ${workspace.files} test file(s), through scripts/${WRAPPER}`,
      )
    else if (verdict === 'no-tests') console.log(`ok ${workspace.rel} - no test files`)
    else findings.push(findingLine(workspace))
  }
  for (const line of findings) console.error(`FAIL ${line}`)
  const wrapped = withTests.filter((w) => classify(w) === 'wrapped').length
  const summary = `suite wiring: ${workspaces.length} workspace(s) under apps/ and packages/, ${withTests.length} hold test files, ${wrapped} run their suite through scripts/${WRAPPER}, ${findings.length} finding(s)`
  if (findings.length) {
    console.error('')
    console.error(summary)
    console.error(
      'A workspace that runs `vitest run` itself reports the files it reached and never the files its config selects, so a green there says nothing about the ones it missed.',
    )
    process.exit(1)
  }
  console.log('')
  console.log(summary)
  process.exit(0)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
