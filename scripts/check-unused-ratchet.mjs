#!/usr/bin/env node
/**
 * `check:unused` as a ratchet — `npm run check:unused`, a step of check:members.
 *
 * knip --production over this tree reports a standing backlog: unused files, unused exports, unused
 * exported types, duplicate exports. That number is real and it is not going to zero this week (the
 * unused files are the wiring backlog, not accidents), so a gate that just reprints it is a gate
 * people learn to skip. This one records the count as an accepted ceiling and fails only when a
 * category goes UP. A decrease is welcome and needs nothing: the ceiling stays where it is until
 * somebody runs --update to tighten it.
 *
 *   node scripts/check-unused-ratchet.mjs            check (exit 1 on any category above its ceiling)
 *   node scripts/check-unused-ratchet.mjs --update    rewrite the ceiling from this tree
 *
 * What it is not: an exemption. A category above its ceiling fails, and `--update` prints the
 * categories it raises, so widening the ratchet is a line a reviewer reads in the diff rather than a
 * number that quietly moved. The ceiling lives in scripts/knip-baseline.json with a note per
 * category saying what the backlog is.
 *
 * Counting comes from knip's own summary lines ("Unused files (554)"), which is the number a reader
 * of the report sees. The JSON reporter agrees with them category by category at every tree this
 * was measured on, so there is one number here and not two. A run that prints no summary at all is
 * not a tree with zero findings — it is a broken run, and it exits 2, this repo's "could not run".
 *
 * Exports whose only reader is a test are listed by hand in the baseline's `testFacing`, as
 * "file::symbol": "the test that imports it". knip counts an export as used when anything imports
 * it, so a test-facing export and an export nothing reads both count one; the list says which is
 * which, and the count subtracts them. An entry fails the gate when the named test stops importing
 * the symbol, because an exemption that outlives its reason is how a gate stops meaning anything.
 * Every entry names one test file, never a directory or a glob, and past a handful of them the
 * list is the finding: a gate whose exemptions outnumber its catches is a gate nobody reads.
 *
 * A known orphan is listed the same way in `acceptedFiles`, one file against the issue that tracks
 * it: "apps/web/src/components/FlowStatePanel.tsx": "#4982". It is subtracted from the unused file
 * count, it is printed on every run whether the gate passes or fails, and it fails the gate when
 * the file it names is gone - a file that was deleted must not leave an exemption behind, and an
 * orphan that goes quiet is an orphan nobody decides about. Raising the ceiling instead would make
 * the number stop meaning what it says.
 *
 * The generated surface subsets under apps/web/src/ui/lane-catalogs/subsets are not counted at
 * all: knip.json ignores that path. They are one module per surface per lane, written by
 * scripts/gen-surface-catalogs.mjs and imported by the files that paint that lane. The ones nothing
 * imports yet are the wiring backlog (#1946, docs/wiring-backlog.md), not dead code, and the ceiling
 * note for this category says not to delete a module to move the number. Leaving them in the count
 * made the number about 468 generated files instead of about code that should exist and is not
 * wired up; ignoring the path is what makes it mean the second thing again.
 *
 * A ceiling is only comparable to the tree it was measured on, so the baseline records the sha it
 * came from and a failure prints it. The first version of this file was measured at 83700b12 and
 * landed at c6e01ced, two main-moves later, where the tree was already one export and five
 * duplicate pairs lower; the ceiling then carried slack nobody could see. --update stamps the sha
 * it measured at, and a failure names the sha it is comparing against.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'knip-baseline.json')
const BIN = join(root, 'node_modules', '.bin', 'knip')

/**
 * The category counts in knip's summary. A line is `Name (123)`; knip prints only the categories it
 * found something in, so a category it stops reporting reads as zero, which is a decrease.
 */
export function parseSummary(text) {
  const counts = {}
  for (const line of String(text ?? '').split('\n')) {
    const match = /^([A-Z][A-Za-z ]*?) \((\d+)\)$/.exec(line.trim())
    if (match) counts[match[1]] = Number(match[2])
  }
  return counts
}

/**
 * Per category: above the ceiling is a failure, at it is fine, under it is a decrease and is
 * reported so the next person can tighten the ratchet. A category the ceiling has never heard of
 * starts from 0, so a new kind of finding cannot slip in unnoticed.
 */
export function compare(current, ceiling) {
  const names = [...new Set([...Object.keys(current), ...Object.keys(ceiling)])].sort()
  return names.map((name) => {
    const now = current[name] ?? 0
    const was = ceiling[name] ?? 0
    const state = now > was ? 'up' : now < was ? 'down' : 'same'
    return { name, now, was, state }
  })
}

/** How many test-facing exports this list is meant to hold before the list itself is the finding. */
export const TEST_FACING_LIMIT = 5

/** Every `import ... from '...'` clause in a file, as { bindings, specifier }. */
export function importStatements(source) {
  return [...source.matchAll(/import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g)].map((match) => ({
    bindings: match[1],
    specifier: match[2],
  }))
}

/** Whether a file imports `symbol`, including through a multi-line named import. */
export function importsSymbol(source, symbol) {
  const named = new RegExp(`\\b${symbol}\\b`)
  return importStatements(source).some((statement) => named.test(statement.bindings))
}

/**
 * What is wrong with the `testFacing` list, as sentences. `readSource(path)` returns the file's text
 * or null when the path is not a file, so the caller owns the filesystem and the tests need none.
 */
export function testFacingProblems(entries, readSource) {
  const problems = []
  for (const [key, testPath] of Object.entries(entries)) {
    const parts = key.split('::')
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      problems.push(`${key}: the key is "file::symbol"`)
      continue
    }
    const symbol = parts[1]
    if (typeof testPath !== 'string' || !testPath) {
      problems.push(`${key}: name the test file that imports it`)
      continue
    }
    if (/[*?[\]]/.test(testPath) || testPath.endsWith('/')) {
      problems.push(
        `${key}: ${testPath} is a directory or a glob; name the one test file that imports it`,
      )
      continue
    }
    const source = readSource(testPath)
    if (source === null) {
      problems.push(`${key}: ${testPath} is not a file, so ${symbol} has no test to name`)
      continue
    }
    if (!importsSymbol(source, symbol)) {
      problems.push(
        `${key}: ${testPath} no longer imports ${symbol}; the entry outlived its reason`,
      )
    }
  }
  return problems
}

/** The sentence to print when the list is past its size, or null while it is not. */
export function testFacingLimitProblem(entries) {
  const count = Object.keys(entries).length
  if (count <= TEST_FACING_LIMIT) return null
  return `testFacing holds ${count} exports, past the handful (${TEST_FACING_LIMIT}) this list is for. Report that; do not keep adding to it.`
}

/** What is wrong with the `acceptedFiles` list, as sentences. `fileExists(path)` is the caller's. */
export function acceptedFileProblems(entries, fileExists) {
  const problems = []
  for (const [path, issue] of Object.entries(entries)) {
    if (!path || /[*?[\]]/.test(path) || path.endsWith('/')) {
      problems.push(`${path}: name the one file, not a directory or a glob`)
      continue
    }
    if (typeof issue !== 'string' || !/^#\d+$/.test(issue)) {
      problems.push(`${path}: the value is the issue that tracks it, as "#1234"`)
      continue
    }
    if (!fileExists(path)) {
      problems.push(`${path}: the file is gone, so ${issue} no longer explains an unused file here`)
    }
  }
  return problems
}

/** The counts with the known orphans taken out of "Unused files". */
export function withoutAcceptedFiles(counts, entries) {
  const named = Object.keys(entries).length
  if (named === 0) return counts
  const files = counts['Unused files'] ?? 0
  return { ...counts, 'Unused files': Math.max(0, files - named) }
}

/** The counts with the test-facing exports taken out of "Unused exports". */
export function withoutTestFacing(counts, entries) {
  const named = Object.keys(entries).length
  if (named === 0) return counts
  const exports = counts['Unused exports'] ?? 0
  return { ...counts, 'Unused exports': Math.max(0, exports - named) }
}

function runKnip() {
  if (!existsSync(BIN)) {
    console.error(
      `unused: ${BIN} is missing. Run the install (bun install) before this check; it is a step of check:members, which needs the tree's dev dependencies.`,
    )
    process.exit(2)
  }
  const run = spawnSync(BIN, ['--production'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  if (run.error) {
    console.error(`unused: could not run ${BIN}: ${run.error.message}`)
    process.exit(2)
  }
  // knip exits 1 when it has findings; that is the normal case here and not this gate's verdict.
  if (run.status !== 0 && run.status !== 1) {
    console.error(`unused: knip exited ${run.status}: ${(run.stderr || '').slice(0, 400)}`)
    process.exit(2)
  }
  return parseSummary(`${run.stdout ?? ''}\n${run.stderr ?? ''}`)
}

function measuredAt() {
  const run = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' })
  const sha = run.status === 0 ? (run.stdout ?? '').trim() : ''
  const day = new Date().toISOString().slice(0, 10)
  return sha ? `${day}, HEAD ${sha}` : `${day}, an uncommitted tree`
}

function main() {
  const current = runKnip()
  if (Object.keys(current).length === 0) {
    console.error(
      'unused: knip printed no summary, so nothing was counted; this is a broken run, not a clean tree.',
    )
    process.exit(2)
  }

  const baseline = existsSync(BASELINE)
    ? JSON.parse(readFileSync(BASELINE, 'utf8'))
    : { ceiling: {} }
  const ceiling = baseline.ceiling ?? {}
  const testFacing = baseline.testFacing ?? {}

  const readSource = (path) => {
    const full = join(root, path)
    return existsSync(full) && statSync(full).isFile() ? readFileSync(full, 'utf8') : null
  }
  const facingProblems = testFacingProblems(testFacing, readSource)
  for (const problem of facingProblems) console.error(`unused: testFacing ${problem}`)
  if (facingProblems.length) {
    console.error(
      'An entry in testFacing that no longer matches its test is not an exemption any more: fix the entry, or take the symbol out of the list.',
    )
    process.exit(1)
  }
  const acceptedFiles = baseline.acceptedFiles ?? {}
  const fileProblems = acceptedFileProblems(acceptedFiles, (path) => {
    const full = join(root, path)
    return existsSync(full) && statSync(full).isFile()
  })
  for (const problem of fileProblems) console.error(`unused: acceptedFiles ${problem}`)
  if (fileProblems.length) {
    console.error(
      'An accepted file that no longer exists is not a known orphan any more: close the issue and take the entry out.',
    )
    process.exit(1)
  }
  for (const [path, issue] of Object.entries(acceptedFiles)) {
    console.log(`unused: not counted, known orphan: ${path} (${issue})`)
  }

  const limitProblem = testFacingLimitProblem(testFacing)
  if (limitProblem) {
    console.error(`unused: ${limitProblem}`)
    process.exit(1)
  }
  for (const key of Object.keys(testFacing)) console.log(`unused: not counted, test-facing: ${key}`)

  if (process.argv.includes('--update')) {
    const next = Object.fromEntries(
      [...new Set([...Object.keys(current), ...Object.keys(ceiling)])]
        .sort()
        .map((name) => [name, current[name] ?? 0]),
    )
    const raised = Object.keys(next).filter((name) => next[name] > (ceiling[name] ?? 0))
    writeFileSync(
      BASELINE,
      `${JSON.stringify({ ...baseline, measured: measuredAt(), ceiling: next }, null, 2)}\n`,
    )
    console.log(`unused ceiling written: ${Object.keys(next).length} categories`)
    for (const name of raised)
      console.log(`  RAISED ${name}: ${ceiling[name] ?? 0} -> ${next[name]}`)
    process.exit(0)
  }

  const rows = compare(
    withoutAcceptedFiles(withoutTestFacing(current, testFacing), acceptedFiles),
    ceiling,
  )
  const up = rows.filter((row) => row.state === 'up')
  const down = rows.filter((row) => row.state === 'down')

  for (const row of up)
    console.error(
      `unused: ${row.name} is ${row.now}, the accepted ceiling is ${row.was} (+${row.now - row.was})`,
    )
  for (const row of down)
    console.log(`unused: ${row.name} ${row.now}/${row.was} — down, run --update to tighten`)

  if (up.length) {
    console.error(
      `The ceiling was measured at ${baseline.measured ?? 'an unrecorded tree'}. A count is only comparable to the tree it came from.`,
    )
    console.error(
      'Fix what this PR added, or say why it belongs in scripts/knip-baseline.json in the same commit. The ceiling is a ratchet: it does not go up by accident.',
    )
    process.exit(1)
  }

  const total = rows.reduce((sum, row) => sum + row.now, 0)
  console.log(
    `unused: ok (${rows.length} categories, ${total} findings in all, none above the ceiling; ${down.length} down)`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main()
}
