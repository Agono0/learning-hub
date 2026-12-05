#!/usr/bin/env node
/**
 * Hardcoded-copy ratchet for the shared UI kit.
 *
 * `check:surface-lanes` walks the routes for a key that belongs to a lane the page does not
 * carry; it can say nothing about copy that never became a key at all. The kit under
 * apps/web/src/ui had 881 lines of that in three telemetry components: every word was a literal,
 * so no lane, no manifest and no Arabic could reach them, and the gate that catches a page's
 * missing lane could not see them because there was nothing to look up.
 *
 * This is the equivalent gate for the kit. It counts the user-visible copy still written as a
 * literal in each file under the surface and compares it with a checked-in baseline:
 *
 *   - a file that grows a literal FAILS, naming the file, the line and the text,
 *   - a file with literals that has no baseline entry FAILS (a new file cannot start dirty),
 *   - a baseline entry whose file is gone FAILS (a stale allowance is an allowance nobody audits),
 *   - a file that improved is reported so the baseline can be tightened, and is not a failure.
 *
 * Counts, not a list of strings: a translation that rewords a sentence is progress, and a list of
 * strings would call that a new string. The ratchet only ever moves one way.
 *
 * What counts as user-visible copy:
 *   - a JSX text node with two or more letters in a row (`>Total Bandwidth<`),
 *   - a string literal in one of the attributes that reaches the reader or a screen reader
 *     (title, aria-label, placeholder, alt, label, description, heading),
 *   - a string value under a copy key of a config object (`label: 'Optimal Flow Zone'`).
 * What does not: className, ids, keys, imports, `data-*`, numbers and units alone, and anything
 * inside a comment. Prose a component receives as a prop, or builds in packages/core, is not this
 * file's copy and is not counted here.
 *
 * Usage:
 *   node scripts/check-ui-hardcoded-strings.mjs            check against the baseline
 *   node scripts/check-ui-hardcoded-strings.mjs --list     print every file and its count
 *
 * There is deliberately no `--write` here. A check that can rewrite its own baseline turns a
 * branch's failure green from inside the pipeline that is supposed to catch it, so the writer is a
 * separate entry point (`scripts/write-ui-hardcoded-strings-baseline.mjs`, `npm run write:ui-strings`)
 * that refuses to run on anything but main and is not a step of check:members. `--write` reaching
 * this file is an error, not a no-op.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SURFACE = join(root, 'apps/web/src/ui')
const BASELINE = join(root, 'scripts/ui-hardcoded-strings.baseline.json')
const EXT = /\.tsx$/
const SKIP = new Set(['node_modules', '.next', 'dist', 'coverage'])

/** Attributes whose value is read by a person, not by the browser or by CSS. */
const COPY_ATTR =
  /\b(?:aria-label|aria-description|title|placeholder|alt|label|description|heading)\s*=\s*(?:"([^"\\]{2,})"|'([^'\\]{2,})'|\{\s*(?:"([^"\\]{2,})"|'([^'\\]{2,})')\s*\})/g

/** A JSX text node: what sits between `>` and the next `<`. */
const JSX_TEXT = />([^<>{}]{2,})</g

/**
 * A string value under a copy key of a config object: `label: 'Optimal Flow Zone'`. This is where
 * most of the kit's copy lived before the lane existed - a module-level map of zone and status
 * words cannot call a hook, so the words sit in a literal and the render picks one. Without this
 * pattern the check would have reported the three telemetry components at 44 of their literals and
 * missed the rest.
 */
const COPY_KEY =
  /\b(?:label|title|description|heading|ariaLabel|ariaDescription|placeholder|alt|summary|hint|note)\s*:\s*(?:"([^"\\]{2,})"|'([^'\\]{2,})')/g

/** Two or more letters in a row. Numbers, units, punctuation and symbols alone are not copy. */
const WORDS = /[A-Za-z]{2}/

/**
 * Code that a `>` from a comparison operator drags into a JSX-text match: `bias > 0.15 ? t('k') : ...`
 * reads as text between two angle brackets. A sentence a reader sees does not carry a ternary, a
 * statement or a hook call, so a candidate with one is not copy.
 */
const CODE = /^[),:;]|[?;]|=>|\b(?:const|let|var|return|useState|useMemo|useEffect|function)\b/

/** Blanks out comments so a sentence in a docblock is not counted as copy. */
export function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:\w])\/\/[^\n]*/g, (m, lead) => lead + ' '.repeat(m.length - lead.length))
}

/** Every user-visible literal in one source text, with the line it sits on. */
export function findCopy(source) {
  const text = stripComments(source)
  const hits = []
  const lineOf = (index) => text.slice(0, index).split('\n').length
  for (const re of [JSX_TEXT, COPY_ATTR, COPY_KEY]) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) {
      const value = (m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6] ?? '').trim()
      if (!value || !WORDS.test(value) || CODE.test(value)) continue
      hits.push({ line: lineOf(m.index), text: value.replace(/\s+/g, ' ').slice(0, 90) })
    }
  }
  return hits.sort((a, b) => a.line - b.line)
}

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    const stat = statSync(path, { throwIfNoEntry: false })
    if (!stat) continue
    if (stat.isDirectory()) out.push(...walk(path))
    else if (EXT.test(name)) out.push(path)
  }
  return out
}

/** Counts per file, relative to the surface, for every file that still holds copy. */
export function survey(surface = SURFACE) {
  const counts = {}
  const hits = {}
  for (const file of walk(surface)) {
    const found = findCopy(readFileSync(file, 'utf8'))
    if (!found.length) continue
    const name = relative(surface, file).split('\\').join('/')
    counts[name] = found.length
    hits[name] = found
  }
  return { counts, hits }
}

function main() {
  const args = process.argv.slice(2)
  const unknown = args.filter((a) => a !== '--list')
  if (unknown.length) {
    console.error(
      `ui copy: refusing ${unknown.join(' ')}: this check does not write its own baseline. The baseline is written only by \`npm run write:ui-strings\`, which refuses to run on anything but main and is not a step of check:members.`,
    )
    process.exit(2)
  }
  const { counts, hits } = survey()
  const names = Object.keys(counts).sort()

  if (args.includes('--list')) {
    for (const n of names) console.log(`${String(counts[n]).padStart(4)}  ${n}`)
    return
  }

  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}
  const problems = []
  const improved = []
  for (const name of names) {
    const allowed = baseline[name] ?? 0
    if (counts[name] > allowed) {
      const fresh = hits[name].slice(allowed)
      problems.push(`${name}: ${counts[name]} literal(s), baseline allows ${allowed}`)
      for (const hit of fresh.slice(0, 6))
        problems.push(`    line ${hit.line}: ${JSON.stringify(hit.text)}`)
      if (fresh.length > 6) problems.push(`    ... and ${fresh.length - 6} more`)
    } else if (counts[name] < allowed) {
      improved.push(`${name}: ${counts[name]} (baseline ${allowed})`)
    }
  }
  for (const name of Object.keys(baseline))
    if (!existsSync(join(SURFACE, name)))
      problems.push(`${name}: baseline entry but the file is gone; run --write`)

  const total = names.reduce((a, n) => a + counts[n], 0)
  console.log(
    `ui copy: ${names.length} file(s) with ${total} hardcoded literal(s), ${Object.keys(baseline).length} in the baseline, ${problems.length} problem(s)`,
  )
  for (const p of problems) console.log(`  ${p}`)
  if (improved.length) {
    console.log(`  improved, tighten the baseline with --write:`)
    for (const i of improved) console.log(`    ${i}`)
  }
  process.exit(problems.length === 0 ? 0 : 1)
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main()
