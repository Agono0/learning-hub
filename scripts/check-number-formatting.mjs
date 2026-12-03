/**
 * Number-formatting ratchet (spec 13.11 FMT-001 rule 2, FMT-002 rule 2) -
 * run via `npm run check:numbers`.
 *
 * Two rules over apps/web, both baseline-gated by
 * scripts/number-formatting-baseline.json so the sites that predate the rule
 * stay green until they are migrated:
 *
 *  - direct-intl: a component constructs `Intl.NumberFormat` itself. Components
 *    go through the core formatters (packages/core/src/i18n) or the app wrapper
 *    (apps/web/src/lib/format.ts), so the numeral setting and the NaN/Infinity
 *    dash are applied in one place.
 *  - number-plus-noun: a formatted number concatenated with a word
 *    (`${formatAppNumber(n)} cards`). Arabic has six plural categories, so the
 *    noun has to come from an ICU plural message, never from string joining
 *    (FMT-002 rule 2).
 *
 * Sanctioned modules are exempt from direct-intl: the core i18n package is
 * where Intl belongs, and apps/web/src/lib/format.ts is the wrapper that
 * resolves locale, numerals and calendar for call sites.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'number-formatting-baseline.json')
const EXTS = /\.(tsx|ts)$/
const SKIP = new Set(['node_modules', '.next', 'out', 'tests', 'dist'])
const SANCTIONED = new Set(['apps/web/src/lib/format.ts'])

export const RULES = ['direct-intl', 'number-plus-noun']

const DIRECT_INTL = /new\s+Intl\.NumberFormat\s*\(/g

const CALL = String.raw`(?:formatAppNumber|formatAppCompact|formatAppCompactLong|formatNumber|formatCompact|formatCompactLong)\([^()]*\)`
/**
 * Template or JSX: `${format(n)} cards` and `{format(n)} cards` in one pass.
 * The word after the number is captured so measurement abbreviations can be
 * exempted below: "12 KB" and "40 ms" are units, not nouns that inflect.
 */
const NUMBER_THEN_WORD = new RegExp(
  String.raw`(?:\$)?\{\s*${CALL}\s*\}\s+([A-Za-z\u0600-\u06FF][\w\u0600-\u06FF]*)`,
  'g',
)

/** Unit symbols that never take a plural form, so joining one is not a noun join. */
export const MEASUREMENT_UNITS = new Set([
  'B',
  'KB',
  'MB',
  'GB',
  'TB',
  'PB',
  'ms',
  's',
  'min',
  'h',
  'px',
  'rem',
  'em',
  'pt',
  'dpi',
  'fps',
  'Hz',
  'kHz',
])

/** Findings for one file's source, before the baseline is applied. */
export function scanText(text, file = '') {
  const found = []
  if (!SANCTIONED.has(file)) {
    const n = text.match(DIRECT_INTL)?.length ?? 0
    if (n > 0) found.push({ rule: 'direct-intl', count: n })
  }
  let joined = 0
  for (const m of text.matchAll(NUMBER_THEN_WORD)) {
    if (!MEASUREMENT_UNITS.has(m[1])) joined += 1
  }
  if (joined > 0) found.push({ rule: 'number-plus-noun', count: joined })
  return found
}

/** Per-file, per-rule counts for the whole app tree. */
export function countFormatting(dir = join(root, 'apps', 'web')) {
  const out = {}
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (EXTS.test(e.name)) {
        const rel = relative(root, p).split('\\').join('/')
        const found = scanText(readFileSync(p, 'utf8'), rel)
        if (found.length) out[rel] = Object.fromEntries(found.map((f) => [f.rule, f.count]))
      }
    }
  }
  walk(dir)
  return out
}

/** Every file/rule whose count is above the baseline (absent means 0). */
export function regressions(current, baseline) {
  const bad = []
  for (const [file, rules] of Object.entries(current)) {
    for (const [rule, count] of Object.entries(rules)) {
      const allowed = baseline[file]?.[rule] ?? 0
      if (count > allowed) bad.push({ file, rule, count, allowed })
    }
  }
  return bad
}

const HINT = {
  'direct-intl':
    'Use formatAppNumber/formatAppCompact from @/lib/format (or the core formatters), so numerals and the invalid-number dash apply.',
  'number-plus-noun':
    'Put the noun in an ICU plural message and pass the number as an argument; Arabic needs six plural categories.',
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const current = countFormatting()
  if (process.argv.includes('--update')) {
    const sorted = Object.fromEntries(
      Object.entries(current).sort(([a], [b]) => a.localeCompare(b)),
    )
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    const total = Object.values(sorted).reduce(
      (a, r) => a + Object.values(r).reduce((x, y) => x + y, 0),
      0,
    )
    console.log(`baseline written: ${Object.keys(sorted).length} files, ${total} findings`)
  } else {
    const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}
    const bad = regressions(current, baseline)
    if (bad.length) {
      for (const b of bad) {
        console.error(`numbers: ${b.file} has ${b.rule} x${b.count}, allowed ${b.allowed}`)
        console.error(`  ${HINT[b.rule]}`)
      }
      process.exit(1)
    }
    const total = Object.values(current).reduce(
      (a, r) => a + Object.values(r).reduce((x, y) => x + y, 0),
      0,
    )
    console.log(
      `numbers: ok (${total} baselined findings in ${Object.keys(current).length} files, none above baseline)`,
    )
  }
}
