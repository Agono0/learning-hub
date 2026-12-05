/**
 * The format gate, measuring the change rather than the file's history.
 *
 * What went wrong: `prettier --check` on a pull request's changed files fails on files that were
 * already failing at the merge base. So a PR that touches a page with four pre-existing formatting
 * lines is red until it reformats code it did not write, inside a fix that has nothing to do with
 * formatting - and #3303 was exactly that.
 *
 * The rule here, both halves of it:
 *   - a file that was already dirty at the base passes, because this PR did not make it dirty;
 *   - a file this PR dirties still fails, whether it was clean or not, because a gate that stops
 *     catching new dirt is worse than the one it replaces;
 *   - a file that does not exist at the base is new, so it has nothing to be dirty from.
 *
 * Run: node scripts/format-check-changed.mjs --base <sha> [--all] [--file <path>]... [--files-from <list>]
 *   --all            check every tracked file instead of a list (the full-run path)
 *   --file           one file; repeatable. Ignored when --all is given.
 *   --files-from     a newline-separated list, as scripts/ci-changes.mjs --list format writes it.
 * Exit: 0 nothing was made dirty, 1 something was, 2 the check could not run.
 */
import { execFileSync } from 'node:child_process'

const ROOT = process.cwd()

// `bunx` is what CI has. The override exists so the same decision can be exercised on a box without
// bun, which is how the two halves of this rule were proved.
const PRETTIER = process.env.PRETTIER_BIN ?? 'bunx'

/** Prettier colours the word `warn` in its own log when it is writing to a terminal, and a CI log is
 *  one: the line arrives as `[` ESC[33m `warn` ESC[39m `] path`. A parser that only knows the plain
 *  shape matches nothing, so the gate reports every file clean and stops catching dirt - which is
 *  exactly what happened in run 47527619135. Ask for plain output and strip escapes from anything
 *  that arrives coloured anyway, so the parse does not depend on the terminal. */
const PLAIN = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' }
const ANSI = /\u001b\[[0-9;]*m/g

function run(cmd, args, opts = {}) {
  try {
    return { ok: true, out: execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', ...opts }) }
  } catch (err) {
    return { ok: false, out: `${err.stdout ?? ''}${err.stderr ?? ''}` }
  }
}

/** Files prettier reports as dirty, from its own output. */
export function dirtyFrom(output) {
  return [...output.replace(ANSI, '').matchAll(/^\[warn\] (.+)$/gm)]
    .map((m) => m[1].trim())
    .filter((f) => f && !f.startsWith('Code style issues') && !f.includes(' '))
}

/** Prettier said it found style issues, but named no file this parser could read. The gate must not
 *  turn that into a pass: it cannot say what is dirty, so it cannot say nothing is. */
export function unreadableDirt(output) {
  return output.replace(ANSI, '').includes('Code style issues')
}

/** Is this exact content clean for this path? Prettier answers through stdin, so nothing is written. */
export function contentIsClean(content, path) {
  const res = run(PRETTIER, ['prettier', '--check', '--stdin-filepath', path], {
    input: content,
    env: PLAIN,
  })
  return res.ok
}

/** Does the path exist at the base commit? */
export function existsAtBase(base, path) {
  return run('git', ['cat-file', '-e', `${base}:${path}`]).ok
}

/** The content of the path at the base commit, or null. */
export function contentAtBase(base, path) {
  const res = run('git', ['show', `${base}:${path}`])
  return res.ok ? res.out : null
}

/**
 * Decide one file.
 * @returns {'clean'|'already-dirty'|'made-dirty'}
 */
export function classify(base, path) {
  if (contentIsClean(read(path), path)) return 'clean'
  if (!existsAtBase(base, path)) return 'made-dirty'
  const before = contentAtBase(base, path)
  if (before !== null && !contentIsClean(before, path)) return 'already-dirty'
  return 'made-dirty'
}

import { readFileSync } from 'node:fs'
function read(path) {
  return readFileSync(path, 'utf8')
}

/** The value after a flag, or null when the flag is absent. Never `argv[indexOf + 1]`, which reads
 *  the first argument when the flag is missing - that bug turned '--base' into a file to open. */
export function flagValue(argv, flag) {
  const i = argv.indexOf(flag)
  return i === -1 ? null : (argv[i + 1] ?? null)
}

function main() {
  const argv = process.argv.slice(2)
  const base = flagValue(argv, '--base')
  const all = argv.includes('--all')
  const fromList = flagValue(argv, '--files-from')
  const files = [
    ...argv.flatMap((a, i) => (a === '--file' ? [argv[i + 1]] : [])),
    ...(fromList ? readFileSync(fromList, 'utf8').split('\n').filter(Boolean) : []),
  ].filter(Boolean)
  if (!base) {
    console.error('--base is required: a change is only a change against something')
    process.exit(2)
  }

  let candidates
  if (all) {
    const res = run(PRETTIER, ['prettier', '--check', '--ignore-unknown', '.'], { env: PLAIN })
    candidates = dirtyFrom(res.out)
    if (candidates.length === 0) {
      if (unreadableDirt(res.out)) {
        console.error(
          'format: prettier reported style issues but named no file this gate could read, so it cannot say what is dirty',
        )
        process.exit(2)
      }
      console.log('format: every tracked file is clean')
      process.exit(0)
    }
  } else {
    if (files.length === 0) {
      console.error('no files to check: a gate that checked nothing must not pass')
      process.exit(2)
    }
    const res = run(PRETTIER, ['prettier', '--check', '--ignore-unknown', ...files], { env: PLAIN })
    candidates = dirtyFrom(res.out)
    if (candidates.length === 0) {
      if (unreadableDirt(res.out)) {
        console.error(
          'format: prettier reported style issues but named no file this gate could read, so it cannot say what is dirty',
        )
        process.exit(2)
      }
      console.log(`format: ${files.length} file(s) clean`)
      process.exit(0)
    }
  }

  const made = []
  const inherited = []
  for (const path of candidates) {
    const verdict = classify(base, path)
    if (verdict === 'made-dirty') made.push(path)
    if (verdict === 'already-dirty') inherited.push(path)
  }

  for (const p of inherited)
    console.log(`format: ${p} was already dirty at ${base.slice(0, 9)}, not this change`)
  for (const p of made)
    console.error(`format: ${p} is dirty and was not dirty at ${base.slice(0, 9)}`)

  if (made.length > 0) {
    console.error(`format: ${made.length} file(s) made dirty by this change`)
    process.exit(1)
  }
  console.log(`format: ${inherited.length} file(s) inherited dirty, none made dirty by this change`)
}

import { fileURLToPath } from 'node:url'
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
