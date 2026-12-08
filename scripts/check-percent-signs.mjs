/**
 * No catalog template carries its own percent sign - run via `npm run check:percent-signs`.
 *
 * A percentage has one correct sign for a reader: the one their numerals setting asks for. Latin
 * numerals take `%`, Arabic-Indic numerals take `٪` (U+066A), and `formatPercent`
 * (`packages/core/src/i18n/index.ts`) is the one place that decides, from the numerals preference,
 * and keeps the digits and the sign in one isolated run so an Arabic sentence does not break them
 * apart. A template that types the sign next to the slot - `{percent}%` - decides the sign for the
 * reader instead: the same Arabic catalog then prints `%` on one screen and `٪` on another, and
 * whichever one it prints is wrong for half its readers (#3909 measured 59 values with `٪` and 80
 * with `%`, and the two numbers were disjoint).
 *
 * So the rule is about the template, not the screen: a slot followed by a sign is a sign the
 * formatter never got to choose. The value belongs to `formatPercent` at the call site.
 *
 * The debt is real and counted in `scripts/percent-sign-baseline.json`, which can only decrease:
 * a new template with a sign fails here, and a run that fixes one is asked to regenerate the
 * baseline so the count cannot creep back up.
 *
 * Companion test: check-percent-signs.test.mjs (drives the rule directly).
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'percent-sign-baseline.json')
const CATALOGS = join(root, 'packages', 'core', 'src', 'i18n', 'catalogs')

/** A slot, then a percent sign: `{percent}%`, `{score} ٪`, `{done}%`. */
const SLOT_THEN_SIGN = /\{[A-Za-z_][\w]*\s*(?:,\s*[\w,\s]+)?\}\s*[%٪]/
/** A sign, then a slot: `%{percent}`. */
const SIGN_THEN_SLOT = /[%٪]\s*\{[A-Za-z_][\w]*\s*(?:,\s*[\w,\s]+)?\}/

/**
 * files: [{ path, text }] → [{ path, key, value, line }]
 *
 * One entry per catalog value that types a percent sign against its slot. The key is what a person
 * can search for, and the line is where to look, because the same key appears in both locales and
 * only one of them may carry the sign.
 */
export function findPercentSigns(files) {
  const found = []
  for (const file of files) {
    const lines = file.text.split('\n')
    lines.forEach((line, index) => {
      // A key and its value, on one line or with the value on the next.
      const match = /^\s*'([^']+)':\s*(.*)$/.exec(line)
      if (!match) return
      const [, key, rest] = match
      let value = rest
      if (value === '' && lines[index + 1] !== undefined) value = lines[index + 1]
      if (!SLOT_THEN_SIGN.test(value) && !SIGN_THEN_SLOT.test(value)) return
      found.push({ path: file.path, key, value: value.trim().replace(/,$/, ''), line: index + 1 })
    })
  }
  return found
}

function catalogFiles() {
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
        files.push(relative(root, full).split('\\').join('/'))
      }
    }
  }
  if (existsSync(CATALOGS)) walk(CATALOGS)
  return files
}

function loadBaseline() {
  if (!existsSync(BASELINE)) return []
  return JSON.parse(readFileSync(BASELINE, 'utf8'))
}

const id = (entry) => `${entry.path}:${entry.key}`

function main() {
  const files = catalogFiles().map((path) => ({
    path,
    text: readFileSync(join(root, path), 'utf8'),
  }))
  const found = findPercentSigns(files)
  const foundIds = new Set(found.map(id))
  const baseline = loadBaseline()
  const baselineIds = new Set(baseline.map(id))

  if (process.argv.includes('--write')) {
    const next = found
      .map((entry) => ({ path: entry.path, key: entry.key }))
      .sort((a, b) => (id(a) < id(b) ? -1 : 1))
    writeFileSync(BASELINE, `${JSON.stringify(next, null, 2)}\n`)
    console.log(`percent-signs: baseline written with ${next.length} templates`)
    return 0
  }

  const added = found.filter((entry) => !baselineIds.has(id(entry)))
  const fixed = baseline.filter((entry) => !foundIds.has(id(entry)))

  if (added.length > 0) {
    console.error(
      `percent-signs: ${added.length} catalog template(s) type a percent sign against their slot.`,
    )
    console.error(
      'The sign belongs to formatPercent, which picks it from the numerals setting; drop it from the',
    )
    console.error('template and pass the formatted value at the call site.')
    for (const entry of added)
      console.error(`  ${entry.path}:${entry.line}  ${entry.key}  ${entry.value}`)
  }
  if (fixed.length > 0) {
    console.error(
      `percent-signs: ${fixed.length} baseline template(s) no longer carry a sign. Regenerate the baseline:`,
    )
    console.error('  node scripts/check-percent-signs.mjs --write')
    for (const entry of fixed.slice(0, 10)) console.error(`  ${id(entry)}`)
  }
  if (added.length === 0 && fixed.length === 0) {
    console.log(`percent-signs: ${found.length} templates on the baseline, none added, none fixed`)
    return 0
  }
  return 1
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exit(main())
}
