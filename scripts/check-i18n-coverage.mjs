#!/usr/bin/env node
/**
 * Per-string translation coverage for the studio components (#2457).
 *
 * ## Why not a count of translator calls
 *
 * Counting `t(` calls is the measure that reads as progress because it counts the wrong thing. Eight
 * studios in this tree make exactly one `t()` call while printing 20 to 55 English strings: a file
 * with one call and 55 strings scores the same as a file with one call and one string. So this counts
 * the strings a reader actually sees - JSX text nodes with English prose, and copy attributes written
 * as plain strings - and reports the ratio, not the call count.
 *
 * The scanner is a regex over source text. It over-counts code fragments that look like prose and
 * under-counts a sentence split across lines, so it is good enough to rank files and to hold a
 * ratchet, and not good enough to be quoted as a precise total. The baseline records what main had
 * when the instrument landed; a file may not grow past it, and lowering an entry is a real fix.
 *
 * Usage:
 *   node scripts/check-i18n-coverage.mjs            # check against the baseline, exit 1 on growth
 *   node scripts/check-i18n-coverage.mjs --write    # rewrite the baseline from the tree
 *   node scripts/check-i18n-coverage.mjs --table    # print the table, change nothing
 *
 * The runner step is `check:i18n-studio-strings`. It cannot be called `check:i18n-coverage`: that
 * name runs `scripts/i18n-coverage.mjs`, which counts a different thing (per-locale catalog
 * coverage), and the collision is why this ratchet ran in no runner step until #8054.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { codeWithoutComments } from './lib/surface-lane-keys.mjs'
import { missingBaselinePaths } from './lib/baseline-paths.mjs'

// `LH_GATE_ROOT` points the scan at another tree, the way the other gates do, which is how
// `gates-fail-on-findings.test.mjs` plants a studio component and reads this gate's exit code.
const ROOT = process.env.LH_GATE_ROOT
  ? resolve(process.env.LH_GATE_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), '..')
const COMPONENTS = join(ROOT, 'apps/web/src/components')
const BASELINE = join(ROOT, 'scripts/i18n-coverage-baseline.json')

/**
 * English prose between two tags: `>Save changes<`.
 *
 * Three shapes are counted separately because the first version of this scanner counted only the
 * first one and reported 0 left in files that still printed English. Each is a different reason:
 *
 * - `TEXT_NODE` stops at braces, so an interpolated sentence (`Deck ({n} Cards)`) is invisible to it.
 * - The character class has no `;`, so a string carrying an entity (`Save &amp; close`,
 *   `&ldquo;quoted&rdquo;`) breaks the match at the semicolon.
 * - Prose that continues after an inline `<strong>` starts lowercase, and the capital-start rule
 *   skipped it - the tail of the sentence stayed English while the head was keyed.
 */
/**
 * What may sit immediately before the `>` that opens a match.
 *
 * A tag close is written straight after the tag name, the last attribute or a brace: `<p>`,
 * `<Card title="x">`, `<Foo bar={y}>`. A `>` that is not a tag close is preceded by something else:
 * an `=` in `=>`, whitespace in `length > 0`, a space inside a quoted string
 * (`'Learner-Paced Segments > Continuous Fast Flow'`). Requiring the character before it to be none
 * of `=`, whitespace or `)` keeps `<p>Save changes</p>` counting while dropping the fragments that
 * made five files look untranslated (#7480). The older rule excluded only `=` and `)`, which caught
 * `=>` and let `> ` through.
 *
 * The `\w` exclusion this issue first proposed is deliberately not used: it also stops `<i>Title</i>`
 * from counting, because the character before that `>` is the tag's own name, and a citation in a
 * bare tag would vanish from the number instead of being measured.
 */
const TEXT_NODE = /(?<![=\s)])>\s*([A-Z][^<>{}]{3,}?)\s*</g
/** The tail of a sentence after an inline element closes: `... </strong> continues past the tag<`. */
const FRAGMENT = /(?<![=\s)])<\/[a-z]+>\s*([a-z][^<>{}]{3,}?)\s*</g
/** A sentence with a value in the middle: `>Deck ({n} Cards)<`. */
const INTERPOLATED = /(?<![=\s)])>\s*([A-Z][^<>{}]{5,}?)\{\s*[A-Za-z]/g
/** Copy attributes written as plain strings rather than through a key. */
const COPY_ATTRIBUTE = /\b(?:aria-label|placeholder|title|alt|label|hint)=\{?"([A-Z][^"]{3,})"/g

/** A match is prose when it holds a word, is not code, and is not an expression. */
function isProse(text) {
  return (
    /[A-Za-z]{3,}/.test(text) &&
    !text.includes('=') &&
    !/^\s*(?:const|let|var|return|type|import|export|function|interface)\b/.test(text)
  )
}

function count(re, src) {
  let found = 0
  for (const match of src.matchAll(re)) if (isProse(match[1])) found += 1
  return found
}

function studioFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) studioFiles(full, out)
    else if (entry.endsWith('Studio.tsx')) out.push(full)
  }
  return out.sort()
}

function measure(file) {
  const raw = readFileSync(file, 'utf8')
  // Comments never render: a docblock arrow (`->`) followed later by a brace reads as an
  // interpolation, and a commented-out element reads as copy. Measure the code only, and strip it
  // the way the compiler reads it: the regex this replaces cut a line at any `//`, including one
  // inside a quoted string, which hid whatever followed it on that line (#7480).
  const src = codeWithoutComments(raw)
  const calls = (src.match(/\bt\(/g) ?? []).length
  const strings =
    count(TEXT_NODE, src) +
    count(FRAGMENT, src) +
    count(INTERPOLATED, src) +
    count(COPY_ATTRIBUTE, src)
  return { file: relative(ROOT, file), lines: raw.split('\n').length, calls, strings }
}

function table() {
  return studioFiles(COMPONENTS).map(measure)
}

function main(argv) {
  const rows = table()
  if (argv.includes('--table')) {
    for (const row of rows) console.log(`${row.strings}\t${row.calls}\t${row.lines}\t${row.file}`)
    return 0
  }
  if (argv.includes('--write')) {
    const baseline = Object.fromEntries(rows.map((row) => [row.file, row.strings]))
    writeFileSync(BASELINE, `${JSON.stringify(baseline, null, 2)}\n`)
    console.log(`i18n coverage: baseline written for ${rows.length} studio components`)
    return 0
  }

  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'))
  // A row for a file that is not in the tree absorbs any future finding created at that path again.
  const goneFiles = missingBaselinePaths(ROOT, Object.keys(baseline))
  if (goneFiles.length > 0) {
    for (const file of goneFiles) console.error(`  missing ${file}: in the baseline, not in the tree`)
    console.error(
      `i18n coverage: ${goneFiles.length} baseline row(s) name a file that is not in the tree. A row for a missing file absorbs any future finding created at that path again; run --write to drop it.`,
    )
    return 1
  }
  const grown = rows.filter((row) => row.strings > (baseline[row.file] ?? 0))
  const improved = rows.filter((row) => row.strings < (baseline[row.file] ?? 0))
  const gone = Object.keys(baseline).filter((file) => !rows.some((row) => row.file === file))

  for (const row of improved) {
    console.log(
      `  lower ${row.file}: ${baseline[row.file]} -> ${row.strings} (run --write to record it)`,
    )
  }
  for (const file of gone) console.log(`  gone ${file}: in the baseline, not in the tree`)

  if (grown.length > 0) {
    for (const row of grown) {
      console.log(
        `  grew ${row.file}: ${baseline[row.file] ?? 0} -> ${row.strings} English strings`,
      )
    }
    console.log(
      `i18n coverage: ${grown.length} studio component(s) print more untranslated English than the baseline`,
    )
    return 1
  }
  const zero = rows.filter((row) => row.calls === 0)
  console.log(
    `i18n coverage ok: ${rows.length} studio components, ${zero.length} with no translator call, none grew`,
  )
  return 0
}

export { measure, table, main }

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  process.exit(main(process.argv.slice(2)))
}
