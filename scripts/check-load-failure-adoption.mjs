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

/**
 * The source roots this gate reads, relative to `apps/web`.
 *
 * A gate that walks one of two roots is the failure mode this list exists to stop: the first version
 * of the noun scan covered `src` alone and missed nine call sites in `app`. `SOURCE_ROOTS` is asserted
 * from both sides - a finding planted under each root has to fail the gate, and every directory under
 * `apps/web` that holds code has to be either scanned here or excused below with a reason.
 */
export const SOURCE_ROOTS = ['app', 'src']

/** Code-bearing directories this gate deliberately does not read, each with the reason it is out. */
export const NOT_SCANNED_ROOTS = {
  tests: 'assertions about the surfaces, not a surface a reader meets',
  scripts: 'build and check tooling that ships nothing',
  'render-preview': 'screenshot harnesses, run by hand and never bundled',
}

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

/** A literal `what=` on either of the two failure components. */
const NOUN_TAG = /<(LocalizedLoadFailure|LoadFailure)\b/g

/** A catalog key: lowercase segments joined by dots. The shape `lib/failure-words.ts` resolves. */
const KEY_SHAPE = /^[a-z0-9][a-z0-9_-]*(\.[A-Za-z0-9_-]+)+$/

/** The opening tag that starts at `start`, so a `what=` on a later line is still inside it. */
function openingTag(code, start) {
  let braces = 0
  for (let i = start; i < code.length; i += 1) {
    const char = code[i]
    if (char === '{') braces += 1
    else if (char === '}') braces -= 1
    else if (char === '>' && braces === 0) return code.slice(start, i + 1)
  }
  return code.slice(start)
}

/**
 * The noun in `what`, written as a literal where a catalog has to hold it. The two components take
 * opposite contracts and the mistake is the same shape in both:
 *
 * - `<LocalizedLoadFailure>` takes the noun already translated, so any literal is wrong: English
 *   prose ("the ratings") paints an English noun inside an Arabic sentence, and a catalog key
 *   ("failure.what.ratings") paints the key itself, because the component cannot resolve one.
 * - `<LoadFailure>` translates the noun it is given, so a literal is wrong only when it is not a
 *   key: a plain English noun is passed straight through into the reader's sentence.
 *
 * An expression is not judged - `what={t('x')}`, a variable and a prop all resolve somewhere this
 * scan cannot see.
 */
export function failureNounFindings(source) {
  const findings = []
  for (const [path, code] of source) {
    for (const match of code.matchAll(NOUN_TAG)) {
      const tag = openingTag(code, match.index)
      const literal = /\bwhat\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(tag)
      if (!literal) continue
      const noun = literal[1] ?? literal[2]
      const component = match[1]
      const wrong = component === 'LoadFailure' ? !KEY_SHAPE.test(noun) : true
      if (wrong) findings.push(`${path}: <${component}> what="${noun}"`)
    }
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
    SOURCE_ROOTS.flatMap((root) => walk(join(WEB, root))).map((file) => [
      relative(file),
      readFileSync(file, 'utf8'),
    ]),
  )

  const findings = loadFailureAdoptionFindings(source)
  const nounFindings = failureNounFindings(source)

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

  console.log(
    `load-failure: ${nounFindings.length} noun(s) written in the source instead of taken from the catalog`,
  )
  for (const finding of nounFindings.slice(0, 25)) console.log(`    ${finding}`)
  if (nounFindings.length > 25) console.log(`    … ${nounFindings.length - 25} more`)
  if (nounFindings.length > 0) {
    console.error(
      '\nload-failure: the noun in `what` is a literal.\n' +
        '  <LocalizedLoadFailure> takes the noun already translated, so `what` must be a `t()` call:\n' +
        '  `what="the ratings"` paints an English noun inside an Arabic sentence, and\n' +
        '  `what="failure.what.ratings"` paints the key itself, in every locale, because the component\n' +
        '  does not resolve keys.\n' +
        '  <LoadFailure> translates the noun itself, so `what` must be a `failure.what.*` key:\n' +
        '  a plain English noun there is passed through untranslated.',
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

  if (
    !advisory &&
    (fresh.length > 0 || nounFindings.length > 0 || stale.length > 0 || slackFound)
  ) {
    console.error(
      `\nload-failure: failing, ${fresh.length} new finding(s), ${nounFindings.length} literal noun(s) and ${stale.length} stale baseline entr${stale.length === 1 ? 'y' : 'ies'}`,
    )
    process.exit(1)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
