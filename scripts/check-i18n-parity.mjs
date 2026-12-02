/**
 * Catalog parity guard (I18N-009, FMT-007), run via `npm run check:i18n`.
 *
 * Fails (exit 1) when:
 *  1. the en and ar catalogs do not have the same keys;
 *  2. a value is empty;
 *  3. a template has unbalanced braces or an invalid plural block
 *     (`other` required; Arabic needs all six categories);
 *  4. the `{name}` placeholders of a key differ between en and ar.
 * Warns (non-fatal) for keys that no source file mentions.
 *
 * Needs a TypeScript-aware runner because the catalogs are .ts files: the
 * npm script runs it through tsx.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CATALOGS } from '../packages/core/src/i18n/index.ts'
import { validateMessage } from '../packages/core/src/i18n/plural.ts'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const errors = []
const warnings = []

const en = CATALOGS.en
const ar = CATALOGS.ar

for (const key of Object.keys(en)) if (!(key in ar)) errors.push(`missing in ar: ${key}`)
for (const key of Object.keys(ar)) if (!(key in en)) errors.push(`missing in en: ${key}`)

// ICU-aware placeholder extraction. A naive /\{(\w+)/ match also captures the
// first ASCII word inside a plural branch message ("one {in # day}" -> "in"),
// which then differs from locales whose branch text is non-ASCII. Parse blocks
// with brace nesting instead: record the argument name of every {name} or
// {name, plural|select, ...} block, and recurse only into plural/select branch
// bodies so placeholders nested inside branches are still seen.
const placeholders = (value) => {
  const out = []
  const balancedEnd = (s, open) => {
    let depth = 0
    for (let i = open; i < s.length; i++) {
      if (s[i] === '{') depth++
      else if (s[i] === '}') {
        depth--
        if (depth === 0) return i
      }
    }
    return s.length
  }
  const scan = (s) => {
    let i = 0
    while (i < s.length) {
      const open = s.indexOf('{', i)
      if (open === -1) return
      const close = balancedEnd(s, open)
      const inner = s.slice(open + 1, close)
      const m = /^(\w+)\s*(?:,\s*(plural|select)\s*,)?/.exec(inner)
      if (!m) {
        i = close + 1
        continue
      }
      out.push(m[1])
      if (m[2]) {
        // Branch messages: each selector is followed by a balanced {...} body.
        const body = inner.slice(m[0].length)
        let k = 0
        while (k < body.length) {
          const b = body.indexOf('{', k)
          if (b === -1) break
          const e = balancedEnd(body, b)
          scan(body.slice(b + 1, e))
          k = e + 1
        }
      }
      i = close + 1
    }
  }
  scan(value)
  return out.sort().join(',')
}

for (const [locale, catalog] of [
  ['en', en],
  ['ar', ar],
]) {
  for (const [key, value] of Object.entries(catalog)) {
    if (value.trim() === '') errors.push(`${locale}:${key} is empty`)
    for (const problem of validateMessage(locale, value)) errors.push(`${locale}:${key} ${problem}`)
  }
}
for (const [key, value] of Object.entries(en)) {
  if (key in ar && placeholders(value) !== placeholders(ar[key])) {
    errors.push(`placeholders differ between en and ar: ${key}`)
  }
}

// Unused keys (warning only): a key is "used" when its text appears in any
// source file outside the catalogs. Keys built from a prefix at run time
// (for example settings.language.option.${x}) are matched by prefix.
function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === 'dist' || name.startsWith('.'))
      continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) walk(full, out)
    else if (/\.(ts|tsx|mjs)$/.test(name) && !full.includes(join('i18n', 'catalogs')))
      out.push(full)
  }
  return out
}
const source = [...walk(join(root, 'apps/web'), []), ...walk(join(root, 'packages'), [])]
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n')
for (const key of Object.keys(en)) {
  const prefix = key.split('.').slice(0, -1).join('.')
  if (!source.includes(key) && !source.includes(`${prefix}.\${`))
    warnings.push(`unused key: ${key}`)
}

// Keys used in source that no catalog defines (I18N-009, the other direction).
// A component may keep its own small map beside the code (A11yPanel, HistoryPanel,
// practice-studio/strings.ts), so a key defined anywhere in source counts as
// defined. Keys built at run time (`'prefix.' + kind`) cannot be checked here.
// The baseline lists what was already missing when this check landed; the list
// only shrinks, so a new missing key fails the run.
const baselinePath = join(root, 'scripts/i18n-keys-baseline.json')
const baseline = new Set(JSON.parse(readFileSync(baselinePath, 'utf8')).missing)
const namespaces = new Set(Object.keys(en).map((k) => k.split('.')[0]))
const allSource = source
const missingUsed = new Map()
for (const file of [...walk(join(root, 'apps/web'), []), ...walk(join(root, 'packages'), [])]) {
  if (!/\.(ts|tsx)$/.test(file)) continue
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(/\bt(?:\.t)?\(\s*'([A-Za-z0-9_.\-]+)'(\s*[+,)])/g)) {
    const key = m[1]
    if (!namespaces.has(key.split('.')[0])) continue
    if (m[2].trim() === '+' || m[2].trim() === ',') {
      // A comma only starts the arguments; a concatenation is built at run time.
      if (m[2].trim() === '+') continue
    }
    if (key in en || allSource.includes(`'${key}':`) || allSource.includes(`"${key}":`)) continue
    if (!missingUsed.has(key)) missingUsed.set(key, relative(root, file))
  }
}
for (const [key, file] of [...missingUsed].sort()) {
  if (baseline.has(key)) continue
  errors.push(`used in source but in no catalog: ${key} (${file})`)
}
const fixedFromBaseline = [...baseline].filter((k) => !missingUsed.has(k)).length
if (fixedFromBaseline > 0) {
  console.warn(
    `warn: ${fixedFromBaseline} key(s) in scripts/i18n-keys-baseline.json are now defined or unused; shrink the baseline`,
  )
}

for (const w of warnings.slice(0, 5)) console.warn(`warn: ${w}`)
if (warnings.length > 5) console.warn(`warn: ${warnings.length - 5} more unused keys not shown`)
if (errors.length > 0) {
  for (const e of errors) console.error(`error: ${e}`)
  process.exit(1)
}
console.log(
  `i18n parity ok: ${Object.keys(en).length} keys in en and ar, ${warnings.length} unused-key warnings`,
)
