#!/usr/bin/env node
/**
 * Load-failure adoption guard. A finding outside the baseline, or a baseline entry naming a file that
 * does not exist, or a baseline entry whose file no longer produces the sentence, exits 1.
 *
 * The house pattern for a read that failed is `<LoadFailure>`: it names what did not load, says
 * whether a retry can help and offers it, in one place. `loadFailureText` returns only the sentence,
 * so every caller that uses it also rebuilds the `Callout`, picks its own tone and its own retry
 * label - which is how #3953 found 22 callers, two tones and four layouts for one notice, with six of
 * them offering no retry at all. #2615 and #3953 migrated them; this keeps the set closed instead of
 * drifting again.
 *
 * A ratchet, not a ban. The files that still produce the sentence are listed in
 * `scripts/load-failure-adoption-baseline.json`: a new one exits 1, and a listed one that has been
 * migrated exits 1 until its entry is deleted, so the list only shrinks.
 *
 * **A baseline is set from the pre-fix count, never the post-fix count.** A baseline written after
 * the fix it is meant to measure can only ever see new adoptions, never the ones that prompted it,
 * and the ratchet then reads red on the very branch that was supposed to make it green. That
 * happened here: this gate landed on main at `83dbbc70` with a one-file baseline while #6283, the
 * slice that migrates the eight files it names, was still open, so the gate's first act on main was
 * to report those eight. The fix is to land the slice, not to raise the baseline - a baseline
 * raised to today's findings is a recorded debt with an expiry measured in hours, and the entries
 * have to name the pull request that removes each one.
 *
 *   node scripts/check-load-failure-adoption.mjs            # report, exit 1 on findings
 *   node scripts/check-load-failure-adoption.mjs --advisory # report only, exit 0
 *   node scripts/check-load-failure-adoption.mjs --write-baseline
 *
 * Companion test: `scripts/check-load-failure-adoption.test.mjs`. Its red is proved the house way,
 * as a case in `scripts/gates-fail-on-findings.test.mjs`.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gateRoot, missingBaselinePaths } from './lib/baseline-paths.mjs'
import { reportSlack } from './lib/baseline-slack.mjs'

const ROOT = gateRoot(resolve(import.meta.dirname, '..'))
const WEB = join(ROOT, 'apps/web')
const BASELINE = join(ROOT, 'scripts/load-failure-adoption-baseline.json')
const advisory = process.argv.includes('--advisory')
const writeBaseline = process.argv.includes('--write-baseline')

/**
 * Files that may build the sentence: the module that owns it, the write-failure wrapper (a write
 * failure is a different surface and keeps its own sentence), and the localized text helper the
 * `LocalizedLoadFailure` component is built on.
 */
export const SENTENCE_ALLOWED = [
  'apps/web/src/lib/load-failure.ts',
  'apps/web/src/lib/write-failure.ts',
  'apps/web/src/lib/localized-failure.ts',
]

/** The identifier, not the import: a file that re-exports it is as much a caller as one that calls it. */
const USES_SENTENCE = /\bloadFailureText\b/

/**
 * The files that use the sentence instead of the component, given a map of path to source.
 * `writeFailureText` is a different identifier and does not match.
 */
export function loadFailureAdoptionFindings(source) {
  const findings = []
  for (const [path, code] of source) {
    if (SENTENCE_ALLOWED.includes(path)) continue
    if (!USES_SENTENCE.test(code)) continue
    findings.push(path)
  }
  return findings.sort()
}

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const name of entries) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (/\.(tsx|ts)$/.test(name) && !/\.test\.[cm]?[jt]sx?$/.test(name)) out.push(path)
  }
  return out
}

function main() {
  const relative = (file) => file.slice(ROOT.length + 1)
  const source = new Map(
    walk(join(WEB, 'app'))
      .concat(walk(join(WEB, 'src')))
      .map((file) => [relative(file), readFileSync(file, 'utf8')]),
  )

  const findings = loadFailureAdoptionFindings(source)

  if (writeBaseline) {
    const next = { generatedAt: new Date().toISOString().slice(0, 10), files: findings }
    writeFileSync(BASELINE, `${JSON.stringify(next, null, 2)}\n`)
    console.log(`load-failure: baseline written with ${findings.length} files`)
    process.exit(0)
  }

  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'))
  const known = new Set(baseline.files)
  const fresh = findings.filter((path) => !known.has(path))

  console.log(
    `load-failure: ${fresh.length} new file(s) building the sentence outside the ${baseline.files.length}-file baseline`,
  )
  for (const path of fresh.slice(0, 25)) console.log(`    ${path}`)
  if (fresh.length > 25) console.log(`    … ${fresh.length - 25} more`)
  if (fresh.length === 0)
    console.log('  nothing to do — every scanned file renders <LoadFailure> or is baselined')
  if (fresh.length > 0) {
    console.error(
      '\nload-failure: render <LoadFailure error what onRetry> instead of building the notice from\n' +
        'loadFailureText. The component owns the tone, the sentence and the retry label; a caller that\n' +
        'builds its own drops the retry and picks a second wording for the same button (#3953).',
    )
  }

  const stale = missingBaselinePaths(ROOT, baseline.files)
  if (stale.length > 0) {
    console.error(
      `\nload-failure: ${stale.length} baseline entr${stale.length === 1 ? 'y names a file that does' : 'ies name files that do'} not exist; remove ${stale.length === 1 ? 'it' : 'them'} from scripts/load-failure-adoption-baseline.json:`,
    )
    for (const path of stale) console.error(`  ${path}`)
  }

  const clean = new Set(findings)
  const gone = baseline.files.filter((path) => !stale.includes(path) && !clean.has(path))
  const slackFound = reportSlack({
    gate: 'load-failure',
    entries: gone,
    command: 'node scripts/check-load-failure-adoption.mjs --write-baseline',
    unit: 'baselined file(s)',
  })

  if (!advisory && (fresh.length > 0 || stale.length > 0 || slackFound)) {
    console.error(
      `\nload-failure: failing, ${fresh.length} new finding(s) and ${stale.length} stale baseline entr${stale.length === 1 ? 'y' : 'ies'}`,
    )
    process.exit(1)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
