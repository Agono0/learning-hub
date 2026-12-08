/**
 * Conflict markers in tracked files — the one-second gate that would have caught a merge commit
 * pushed with an unresolved `packages/db/src/migrations/index.ts`.
 *
 * Why a gate and not care: an unresolved merge is not a type error and not a lint error. It is a file
 * that still holds `<<<<<<<` lines, and nothing in the fast checks reads those files as text. esbuild
 * only notices when a test happens to import the broken module, which is after the push, on someone
 * else's run. So the check is textual, over the files git tracks, and it names the file and line.
 *
 * Only a file that holds a `<<<<<<<` line is examined for the other two markers. `=======` on its own
 * is a markdown setext underline and appears in real docs; the anchor makes that unambiguous.
 *
 * Run via `npm run check:conflict-markers`. Companion test: check-conflict-markers.test.mjs.
 */
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { requireScanned } from './lib/require-scanned.mjs'

const OPEN = /^<{7}(?: .*)?$/
const SEP = /^={7}$/
const CLOSE = /^>{7}(?: .*)?$/

/**
 * files: [{ path, text }] → [{ path, line, marker }]
 *
 * Exported for the test: the rule is a few lines and its edge case (a markdown underline) is the
 * reason it exists, so the test drives the rule directly rather than a checkout.
 */
export function findMarkers(files) {
  const problems = []
  for (const file of files) {
    const lines = file.text.split('\n')
    const anchored = lines.some((line) => OPEN.test(line))
    if (!anchored) continue
    lines.forEach((line, index) => {
      if (OPEN.test(line) || SEP.test(line) || CLOSE.test(line)) {
        problems.push({ path: file.path, line: index + 1, marker: line.slice(0, 7) })
      }
    })
  }
  return problems
}

/** Every tracked file, read as text. Binary files are skipped by the NUL byte test. */
export function trackedFiles(cwd = process.cwd()) {
  const out = execFileSync('git', ['ls-files', '-z'], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 << 20,
  })
  const files = []
  for (const path of out.split('\0')) {
    if (path === '') continue
    let text
    try {
      text = readFileSync(`${cwd}/${path}`, 'utf8')
    } catch (err) {
      // A file that cannot be read is not a binary file: the NUL-byte skip below is the binary
      // exclusion, and this catch used to do its job for it. Skipping here hides a marker.
      throw new Error(`check-conflict-markers: could not read ${path}: ${err.message}`)
    }
    if (text.includes('\0')) continue
    files.push({ path, text })
  }
  return files
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tracked = trackedFiles()
  // An empty `git ls-files` used to print "0 in tracked files" and pass.
  requireScanned({ label: 'check:conflict-markers', roots: ['git ls-files'], found: tracked.length })
  const problems = findMarkers(tracked)
  if (problems.length === 0) {
    console.log('conflict markers: 0 in tracked files')
  } else {
    for (const p of problems)
      console.error(`${p.path}:${p.line}: ${p.marker} marker left in the tree`)
    console.error(`${problems.length} conflict marker line(s) — resolve the merge before pushing`)
    process.exitCode = 1
  }
}
