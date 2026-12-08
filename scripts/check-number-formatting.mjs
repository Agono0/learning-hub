/**
 * Formatting ratchet (spec 13.11 FMT-001 rule 2, FMT-002 rule 2; spec 16.30 TZN-001.1) -
 * run via `npm run check:numbers`.
 *
 * Two kinds of debt are counted here, and they are kept apart on purpose.
 *
 * DEFECTS - a call site formats with whatever locale the device happens to have, or
 * with a hardcoded one, when it is writing text a reader sees:
 *
 *  - locale-less-tolocale: `toLocaleString()` / `toLocaleDateString()` /
 *    `toLocaleTimeString()` with no locale argument (or `undefined`) follows the
 *    device's language, not the app's, so an Arabic screen can show English dates
 *    and two dates on one screen can disagree.
 *  - hardcoded-tolocale-locale: the same methods with a literal `'en'`.
 *  - hardcoded-format-locale: `new Intl.DateTimeFormat('en-US', ...)` and friends
 *    constructed with a literal locale.
 *  - direct-intl: a component constructs `Intl.NumberFormat` itself instead of going
 *    through the core formatters.
 *  - number-plus-noun: a formatted number joined to a word (`${formatAppNumber(n)} cards`).
 *    Arabic has six plural categories, so the noun has to come from an ICU plural message.
 *
 * DECISIONS - a fixed locale that is right, recorded with its reason in
 * scripts/formatting-allowlist.json. A fixed locale is correct when the value is not
 * text on a screen: a field read out of a zone, a `YYYY-MM-DD` key, a canonical
 * export cell, a calendar id. An allowlist entry is a decision, not debt.
 *
 * Anything else that is above zero is BASELINE debt in
 * scripts/number-formatting-baseline.json, which can only decrease.
 *
 * Sanctioned modules construct Intl directly: packages/core/src/i18n is where Intl
 * belongs, apps/web/src/lib/format.ts and apps/web/src/lib/app-locale.ts are the two
 * wrappers that resolve locale, numerals, calendar and the invalid-value dash.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { reportSlack } from './lib/baseline-slack.mjs'

// LH_GATE_ROOT lets the harness in scripts/gates-fail-on-findings.test.mjs point the gate at a
// scratch tree, the way the other gates that already take it do. Unset, this is the checkout.
const root = process.env.LH_GATE_ROOT ?? dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'number-formatting-baseline.json')
const ALLOWLIST = join(root, 'scripts', 'formatting-allowlist.json')
const EXTS = /\.(tsx|ts)$/
const SKIP = new Set(['node_modules', '.next', 'out', 'tests', 'dist'])
/**
 * The modules that ARE the formatters: a component that builds `Intl.NumberFormat` inline is the
 * defect this rule names, but these implement the app's formatting for every caller, and a rule
 * that made them call themselves would only move the construction somewhere else. count-format.ts
 * is here for the same reason as the other two: it formats a count for a locale the caller passes,
 * which is the contract a component must not reimplement.
 */
const SANCTIONED = new Set([
  'apps/web/src/lib/format.ts',
  'apps/web/src/lib/app-locale.ts',
  'apps/web/src/lib/count-format.ts',
])

/** Rules where a fixed or absent locale is a defect when the value is shown. */
export const LOCALE_RULES = [
  'tofixed-in-copy',
  'locale-less-tolocale',
  'hardcoded-tolocale-locale',
  'hardcoded-format-locale',
]
export const RULES = ['direct-intl', 'number-plus-noun', 'formatnumber-arity', ...LOCALE_RULES]

const DIRECT_INTL = /new\s+Intl\.NumberFormat\s*\(/g

const CALL = String.raw`(?:formatAppNumber|formatAppCompact|formatAppCompactLong|formatNumber|formatCompact|formatCompactLong)\([^()]*\)`
/**
 * Template or JSX: `${format(n)} cards` and `{format(n)} cards` in one pass.
 * The word after the number is captured so measurement abbreviations can be
 * exempted below: "12 KB" and "40 ms" are units, not nouns that inflect.
 */
const NUMBER_THEN_WORD = new RegExp(
  // A word followed by `=` is a JSX attribute, not a noun: `{formatAppNumber(n)}` on the line
  // before `icon={...}` used to read "icon" as the noun the number was glued to, and reported a
  // finding in a card that renders no noun at all. The negative lookahead spans the whole word, so
  // a prefix of an attribute name cannot match either.
  String.raw`(?:\$)?\{\s*${CALL}\s*\}\s+([A-Za-z\u0600-\u06FF][\w\u0600-\u06FF]*)(?![\w\u0600-\u06FF]*\s*=)`,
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

const TOLOCALE_METHOD = String.raw`\.toLocale(?:String|DateString|TimeString)`
/** No locale argument: `()` or `(undefined, ...)`. */
const LOCALE_LESS_TOLOCALE = new RegExp(String.raw`${TOLOCALE_METHOD}\(\s*(?:\)|undefined)`, 'g')
/** A literal locale argument: `('en', ...)`. */
const HARDCODED_TOLOCALE = new RegExp(String.raw`${TOLOCALE_METHOD}\(\s*['"]`, 'g')
/** A literal locale in an Intl constructor, on the same line or the next. */
const HARDCODED_INTL = new RegExp(
  String.raw`new\s+Intl\.(?:DateTimeFormat|NumberFormat|RelativeTimeFormat|ListFormat|Collator|PluralRules)\(\s*['"]`,
  'g',
)

/** Where the locale rules apply: the app and the packages it renders from. */
function localeScope(file) {
  if (!(file.startsWith('apps/web/') || file.startsWith('packages/'))) return false
  if (file.includes('/tests/') || file.endsWith('.test.ts') || file.endsWith('.test.tsx')) {
    return false
  }
  if (SANCTIONED.has(file)) return false
  if (file.startsWith('packages/core/src/i18n/')) return false
  return true
}

/**
 * `toFixed(...)` inside a `t(...)` call: the number is already a string with the device's Latin
 * digits before the message ever sees it, so an Arabic screen prints 18.88. The formatters take the
 * number and resolve the interface's numerals; a `toFixed` in a message argument cannot. (#2326 is
 * the measured case: the contrast audit's four ratios.)
 */
function toFixedInCopy(text) {
  let count = 0
  for (const m of text.matchAll(/\bt\(\s*['"`]/g)) {
    const open = text.indexOf('(', m.index)
    let depth = 0
    let end = open
    for (; end < text.length; end++) {
      if (text[end] === '(') depth++
      else if (text[end] === ')') {
        depth--
        if (depth === 0) break
      }
    }
    count += (text.slice(open, end + 1).match(/\.toFixed\(/g) ?? []).length
  }
  return count
}

/**
 * A `formatNumber` imported from the core package applies the numerals preference only through its
 * fourth argument. With three arguments or fewer the locale is honoured and the interface numerals
 * are not, so the same screen prints Latin digits beside Arabic-Indic ones. A `formatNumber` that
 * is a prop or a hook result is not this rule's business: it is already bound to the numerals by
 * whoever built it.
 */
const CORE_FORMATNUMBER_IMPORT =
  /import\s*\{[^}]*\bformatNumber\b[^}]*\}\s*from\s*'(?:@learning-hub\/core[^']*|\.{1,2}\/[^']*)'/

function formatNumberArity(text) {
  let count = 0
  for (const m of text.matchAll(/\bformatNumber\(/g)) {
    const start = m.index + m[0].length
    let depth = 0
    let args = 0
    let has = false
    for (let i = start; i < text.length; i++) {
      const ch = text[i]
      if (ch === '(' || ch === '[' || ch === '{') depth++
      else if (ch === ')' || ch === ']' || ch === '}') {
        if (depth === 0) break
        depth--
      } else if (ch === ',' && depth === 0) {
        if (has) args++
        has = false
        continue
      } else if (!/\s/.test(ch)) has = true
    }
    if (args + (has ? 1 : 0) < 4) count++
  }
  return count
}

/** Findings for one file's source, before the baseline is applied. */
export function scanText(text, file = '') {
  const found = []
  const appSide = file.startsWith('apps/web/')
  if (appSide && !SANCTIONED.has(file)) {
    const n = text.match(DIRECT_INTL)?.length ?? 0
    if (n > 0) found.push({ rule: 'direct-intl', count: n })
    let joined = 0
    for (const m of text.matchAll(NUMBER_THEN_WORD)) {
      if (!MEASUREMENT_UNITS.has(m[1])) joined += 1
    }
    if (joined > 0) found.push({ rule: 'number-plus-noun', count: joined })
  }
  if (CORE_FORMATNUMBER_IMPORT.test(text)) {
    const arity = formatNumberArity(text)
    if (arity > 0) found.push({ rule: 'formatnumber-arity', count: arity })
  }
  if (localeScope(file)) {
    const fixed = toFixedInCopy(text)
    if (fixed > 0) found.push({ rule: 'tofixed-in-copy', count: fixed })
    const less = text.match(LOCALE_LESS_TOLOCALE)?.length ?? 0
    if (less > 0) found.push({ rule: 'locale-less-tolocale', count: less })
    const hard = text.match(HARDCODED_TOLOCALE)?.length ?? 0
    if (hard > 0) found.push({ rule: 'hardcoded-tolocale-locale', count: hard })
    const intl = text.match(HARDCODED_INTL)?.length ?? 0
    if (intl > 0) found.push({ rule: 'hardcoded-format-locale', count: intl })
  }
  return found
}

/** Per-file, per-rule counts for a directory tree. */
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

/** Counts over everything the locale rules cover: the app and the packages. */
export function countAll() {
  const app = countFormatting(join(root, 'apps', 'web'))
  const pkg = countFormatting(join(root, 'packages'))
  return { ...pkg, ...app }
}

/** Allowlist entries as `{file: {rule: {max, reason}}}`. */
export function loadAllowlist(path = ALLOWLIST) {
  if (!existsSync(path)) return {}
  const raw = JSON.parse(readFileSync(path, 'utf8'))
  const out = {}
  for (const [file, entries] of Object.entries(raw)) {
    out[file] = {}
    for (const e of entries) out[file][e.rule] = { max: e.max ?? 1, reason: e.reason }
  }
  return out
}

/** How much of a file/rule count is allowed, and why. */
function allowance(file, rule, allowlist, baseline) {
  const decided = allowlist[file]?.[rule]?.max ?? 0
  const debt = baseline[file]?.[rule] ?? 0
  return { decided, debt, total: decided + debt, reason: allowlist[file]?.[rule]?.reason }
}

/** Every file/rule whose count is above its allowance. */
/** The counts above the allowlist: the debt a baseline has to record, and nothing else. */
export function debt(current, allowlist = {}) {
  const out = {}
  for (const [file, rules] of Object.entries(current)) {
    for (const [rule, count] of Object.entries(rules)) {
      const over = count - (allowlist[file]?.[rule]?.max ?? 0)
      if (over > 0) {
        out[file] = out[file] ?? {}
        out[file][rule] = over
      }
    }
  }
  return out
}

/** Debt a baseline records that the tree no longer owes. */
export function debtSlack(current, allowlist = {}, baseline = {}) {
  const now = debt(current, allowlist)
  const out = []
  for (const [file, rules] of Object.entries(baseline)) {
    for (const [rule, was] of Object.entries(rules)) {
      const is = now[file]?.[rule] ?? 0
      if (is < was) out.push(`${file} ${rule}: baseline ${was}, now ${is}`)
    }
  }
  return out.sort()
}

export function violations(current, allowlist = {}, baseline = {}) {
  const bad = []
  for (const [file, rules] of Object.entries(current)) {
    for (const [rule, count] of Object.entries(rules)) {
      const a = allowance(file, rule, allowlist, baseline)
      if (count > a.total) bad.push({ file, rule, count, allowed: a.total })
    }
  }
  return bad
}

/** Backwards-compatible name for the baseline-only check. */
export function regressions(current, baseline = {}) {
  return violations(current, {}, baseline)
}

/** Totals for the summary line: defects, decisions, and debt, never merged. */
export function totals(current, allowlist = {}, baseline = {}) {
  let defects = 0
  let decided = 0
  let debt = 0
  for (const [file, rules] of Object.entries(current)) {
    for (const [rule, count] of Object.entries(rules)) {
      const a = allowance(file, rule, allowlist, baseline)
      const usedDecided = Math.min(count, a.decided)
      decided += usedDecided
      debt += Math.min(count - usedDecided, a.debt)
      if (LOCALE_RULES.includes(rule)) defects += Math.max(0, count - a.total)
    }
  }
  return { defects, decided, debt }
}

/** First line of every hit for one file/rule, for a message a person can act on. */
function lineOf(file, rule) {
  const text = readFileSync(join(root, file), 'utf8')
  const patterns = {
    'locale-less-tolocale': LOCALE_LESS_TOLOCALE,
    'hardcoded-tolocale-locale': HARDCODED_TOLOCALE,
    'hardcoded-format-locale': HARDCODED_INTL,
    'direct-intl': DIRECT_INTL,
    'formatnumber-arity': /\bformatNumber\(/g,
  }
  const re = patterns[rule]
  if (!re) return null
  const m = new RegExp(re.source).exec(text)
  if (!m) return null
  return text.slice(0, m.index).split('\n').length
}

const HINT = {
  'tofixed-in-copy':
    'Pass the number to the message and format it with formatAppNumber/formatAppCompact (or the core formatters): toFixed returns a Latin-digit string before the message runs, so the interface numerals never apply.',
  'direct-intl':
    'Use formatAppNumber/formatAppCompact from @/lib/format (or the core formatters), so numerals and the invalid-number dash apply.',
  'number-plus-noun':
    'Put the noun in an ICU plural message and pass the number as an argument; Arabic needs six plural categories.',
  'locale-less-tolocale':
    'Format with formatMoment from @/lib/app-locale (or the core formatters with the active locale): no-argument toLocale* follows the device language, not the app language.',
  'hardcoded-tolocale-locale':
    "Format with formatMoment from @/lib/app-locale; a literal 'en' prints English dates on an Arabic screen. If the value is a key or an export cell rather than text on a screen, record it in scripts/formatting-allowlist.json with its reason.",
  'formatnumber-arity':
    "Pass the numerals preference as formatNumber's fourth argument (currentNumerals() from @/lib/format, or formatAppNumber which applies it for you). With three arguments the locale is honoured and the interface numerals are silently dropped, so the same screen shows Latin digits next to Arabic-Indic ones. If the fixed digits are deliberate, record it in scripts/formatting-allowlist.json with its reason.",
  'hardcoded-format-locale':
    'Format through the core formatters with the active locale. If the fixed locale is deliberate - a field read out of a zone, a date key, a canonical export cell - record it in scripts/formatting-allowlist.json with its reason.',
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const current = countAll()
  const allowlist = loadAllowlist()
  if (process.argv.includes('--update')) {
    // Only the debt above the allowlist goes in the baseline. Recording every finding is what made
    // the two paths disagree: the check allows `allowlist max + baseline`, so an allowlisted site
    // written here as debt was given a second allowance, and no run of --update could be read back
    // as clean by the check that wrote it.
    const sorted = Object.fromEntries(
      Object.entries(debt(current, allowlist))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([file, rules]) => [
          file,
          Object.fromEntries(Object.entries(rules).sort(([a], [b]) => a.localeCompare(b))),
        ]),
    )
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    const total = Object.values(sorted).reduce(
      (a, r) => a + Object.values(r).reduce((x, y) => x + y, 0),
      0,
    )
    console.log(`baseline written: ${Object.keys(sorted).length} files, ${total} findings of debt`)
  } else {
    const baseline = requireBaseline(BASELINE, 'baseline')
    const bad = violations(current, allowlist, baseline)
    if (bad.length) {
      for (const b of bad) {
        const line = lineOf(b.file, b.rule)
        console.error(
          `numbers: ${b.file}${line ? `:${line}` : ''} has ${b.rule} x${b.count}, allowed ${b.allowed}`,
        )
        console.error(`  ${HINT[b.rule]}`)
      }
      process.exit(1)
    }
    if (
      reportSlack({
        gate: 'numbers',
        entries: debtSlack(current, allowlist, baseline),
        command: 'node scripts/check-number-formatting.mjs --update',
        unit: 'baselined site(s)',
      })
    ) {
      process.exit(1)
    }
    const t = totals(current, allowlist, baseline)
    console.log(
      `numbers: ok (${t.defects} locale-following sites, ${t.decided} allowlisted fixed-locale sites, ${t.debt} baselined sites, none above allowance)`,
    )
  }
}

/**
 * A gate's baseline is its memory of what was already wrong. Absent, the gate would compare the
 * tree against nothing and report no findings - "nothing is wrong" and "I have no baseline" would
 * read the same, in the one situation where the baseline matters most. So an absent file is an
 * error naming the file, not an empty baseline. A present file that is empty still means "no debt".
 */
function requireBaseline(file, what) {
  if (!existsSync(file)) {
    console.error(
      `check-number-formatting: no ${what} at ${file} - refusing to report "no findings" against nothing`,
    )
    process.exit(1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
