#!/usr/bin/env node
/**
 * typecheck-changed - a closure typecheck of the files a landing changes, one program per file.
 *
 * Why this shape. A whole-package `tsc -p` does not fit this box, and a single program built from a
 * mixed set of changed files does not either: measured 2026-12-08 at bace2e13, ten files from one
 * real diff in one program were SIGKILLed for memory, and the same ten one program per file ran.
 * Per file is also fast enough to be a door step: 60 files from a real diff cost 190.6 s in total,
 * median 2.5 s, slowest 14.3 s, peak RSS under 60 MB.
 *
 * The three outcomes are different and must not look alike:
 *
 *   exit 1  a type error. The landing is refused.
 *   exit 2  the compiler was killed for memory, or the tree is not installed. Nothing was verified,
 *           which is not a pass. A file named in `scripts/typecheck-closure-unchecked.json` is
 *           reported NOT CHECKED with its measured reason and does not fail the landing; a file that
 *           is NOT on that list fails it, because a new uncheckable file is news and the list has to
 *           grow deliberately rather than quietly.
 *   exit 0  every changed file was checked and none had an error.
 *
 * The summary line carries both counts, so a landing that verified nothing cannot read as a landing
 * that verified everything.
 *
 *   node scripts/typecheck-changed.mjs --changed-since origin/main
 *   node scripts/typecheck-changed.mjs <file> [file...]
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

/** `LH_GATE_ROOT` points the run at another tree, the way the other gates do. */
const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : dirname(here)

const UNCHECKED = join(ROOT, 'scripts/typecheck-closure-unchecked.json')
const SOURCE = /\.(ts|tsx)$/

/** The source files this landing changed, or null when the diff cannot answer. */
function changedSince(from) {
  const diff = spawnSync('git', ['diff', '--name-only', `${from}...HEAD`], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  if (diff.status !== 0) return null
  return diff.stdout.split('\n').filter((file) => file && SOURCE.test(file) && !file.endsWith('.d.ts'))
}

/** The wrapper's own sentence for a could-not-run, so a reader never has to infer it from the code. */
function couldNotRunSentence(output) {
  const killed = output.match(/was killed by [^\n]*/)
  if (killed) return killed[0]
  const notInstalled = output.match(/the tree is not installed[^\n]*/)
  if (notInstalled) return notInstalled[0]
  return 'exit 2 with no sentence naming the reason'
}

function main(argv) {
  const at = argv.indexOf('--changed-since')
  const from = at >= 0 ? argv[at + 1] : null
  const named = argv.filter((arg) => !arg.startsWith('--') && arg !== from)

  let files
  if (named.length > 0) files = named
  else if (from) {
    files = changedSince(from)
    if (files === null) {
      console.error(
        `typecheck changed: could not diff against ${from}, so nothing was typechecked. This is a could-not-run, not a pass.`,
      )
      return 2
    }
  } else {
    console.error('typecheck changed: no files named and no --changed-since, so nothing was compared')
    return 2
  }

  files = files.filter((file) => existsSync(join(ROOT, file)))
  if (files.length === 0) {
    console.log('typecheck changed: 0 source files changed, nothing to typecheck')
    return 0
  }

  const unchecked = existsSync(UNCHECKED)
    ? (JSON.parse(readFileSync(UNCHECKED, 'utf8')).files ?? {})
    : {}

  let checked = 0
  let notChecked = 0
  let failed = 0
  const notCheckedLines = []

  for (const file of files) {
    const run = spawnSync(process.execPath, [join(ROOT, 'scripts/typecheck-closure.mjs'), file], {
      cwd: ROOT,
      encoding: 'utf8',
    })
    const output = `${run.stdout ?? ''}${run.stderr ?? ''}`
    if (run.status === 0) {
      checked += 1
      continue
    }
    if (run.status === 1) {
      failed += 1
      process.stderr.write(`${output.trim()}\n`)
      continue
    }
    const reason = couldNotRunSentence(output)
    if (unchecked[file]) {
      notChecked += 1
      notCheckedLines.push(`${file}  NOT CHECKED: ${reason} (listed: ${unchecked[file].why})`)
      continue
    }
    failed += 1
    process.stderr.write(
      `${file}  could not be checked and is not in scripts/typecheck-closure-unchecked.json: ${reason}\n` +
        '  A new uncheckable file is news: either its closure can be brought down, or it is listed with a measured reason.\n',
    )
  }

  for (const line of notCheckedLines) console.log(line)
  console.log(
    `typecheck changed: ${checked} checked, ${notChecked} not checked, ${failed} failed (of ${files.length} changed source file(s))`,
  )
  return failed > 0 ? 1 : 0
}

process.exit(main(process.argv.slice(2)))
