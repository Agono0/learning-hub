/**
 * Catalog parity guard (I18N-009, FMT-007), run via `npm run check:i18n`.
 *
 * Fails (exit 1) when:
 *  1. the en and ar catalogs do not have the same keys;
 *  2. a value is empty;
 *  3. a template has unbalanced braces or an invalid plural block
 *     (`other` required; Arabic needs all six categories);
 *  4. the `{name}` placeholders of a key differ between en and ar;
 *  5. an English value is written in Arabic script, outside the few keys where
 *     the Arabic is the subject (see ARABIC_IN_ENGLISH_ALLOWED).
 * Warns (non-fatal) for keys that no product source file mentions or provably reaches (a run-time
 * built key counts only through a stated domain, see lib/i18n-key-domain.mjs), and counts
 * separately the keys only a test mentions.
 *
 * Needs a TypeScript-aware runner because the catalogs are .ts files: the
 * npm script runs it through tsx.
 *
 * Cost note: every source file is read once, and the keys are looked for in a
 * single pass (Aho-Corasick over the joined source) instead of one
 * String#includes per key. On the 2026-12-03 tree the old shape took about
 * 110 s over 44 MB of source and 11576 keys, which is longer than a
 * two-minute window and so read as "did not finish" rather than red; the new
 * shape takes 1.3-1.4 s on the same tree (measured on 4379c46be, 8755 files,
 * 44 058 024 characters). The elapsed time is printed with the result so a
 * reader can see what window the check needs.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
// Every catalog, registered up front: the browser loads a non-English catalog on demand
// (packages/core/src/i18n/catalogs/registry.ts), and this check compares whole catalogs.
import { ar as arabicCatalog } from '../packages/core/src/i18n/catalogs/ar.ts'
import { en as wholeEnglish } from '../packages/core/src/i18n/catalogs/en.ts'
import {
  registerCatalog,
  registerWholeEnglish,
} from '../packages/core/src/i18n/catalogs/registry.ts'
import { CATALOGS } from '../packages/core/src/i18n/index.ts'
import { validateMessage } from '../packages/core/src/i18n/plural.ts'
// Placeholder extraction and the set comparison live in ./i18n-placeholders.mjs so the
// parity rule has a test that can reach it.
import { dynamicKeysFromSource } from './lib/i18n-key-domain.mjs'
import { placeholderDiff } from './i18n-placeholders.mjs'

registerCatalog('ar', arabicCatalog)
registerWholeEnglish(wholeEnglish)

const started = Date.now()
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const errors = []
const warnings = []

// Arabic script in the English catalog is a defect with one shape: the value was
// written for Arabic and pasted into the English lane, so a reader who asked for
// English gets Arabic. It is not a defect where the Arabic is the subject of the
// sentence - the Arabic-Indic digit examples, the Arabic type specimen, and the
// `.ar` variants of the form-estimate lines, which the code picks when the
// reader is on Arabic - so those keys are named here rather than special-cased.
const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/
const ARABIC_IN_ENGLISH_ALLOWED = new Set([
  'settings.language.numerals.arab',
  'editor.prefs.digits.arabic',
  'l6.arabicFonts.preview',
  'l7.forms.estimate.couple.ar',
  'l7.forms.estimate.five.ar',
  'l7.forms.estimate.ten.ar',
  'l7.forms.estimate.over15.ar',
])

const en = CATALOGS.en
const ar = CATALOGS.ar

for (const key of Object.keys(en)) if (!(key in ar)) errors.push(`missing in ar: ${key}`)
for (const key of Object.keys(ar)) if (!(key in en)) errors.push(`missing in en: ${key}`)

for (const [locale, catalog] of [
  ['en', en],
  ['ar', ar],
]) {
  for (const [key, value] of Object.entries(catalog)) {
    if (value.trim() === '') errors.push(`${locale}:${key} is empty`)
    if (locale === 'en' && ARABIC_SCRIPT.test(value) && !ARABIC_IN_ENGLISH_ALLOWED.has(key))
      errors.push(`en:${key} is written in Arabic script`)
    for (const problem of validateMessage(locale, value)) errors.push(`${locale}:${key} ${problem}`)
  }
}
// Sets, not occurrence lists: a counted message repeats its second argument in
// every plural branch, and ar has six branches where en has two, so comparing
// the sorted occurrences made every plural message with a further argument fail
// no matter how the Arabic read. What the guard is about is which arguments a
// message takes, so that is what is compared, and the error names the argument.
for (const [key, value] of Object.entries(en)) {
  if (!(key in ar)) continue
  const diff = placeholderDiff(value, ar[key])
  if (diff.missingInRight.length > 0 || diff.onlyInRight.length > 0) {
    const detail = [
      diff.missingInRight.length > 0 ? `missing in ar: ${diff.missingInRight.join(', ')}` : '',
      diff.onlyInRight.length > 0 ? `only in ar: ${diff.onlyInRight.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('; ')
    errors.push(`placeholders differ between en and ar: ${key} (${detail})`)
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
    else if (/\.(ts|tsx|mjs|html)$/.test(name) && !full.includes(join('i18n', 'catalogs')))
      out.push(full)
  }
  return out
}
// Every file is read once; the joined text serves both this scan and the
// reverse (used-but-undefined) scan further down.
// A test mentioning a key is not the product using it. The two scans are kept apart so
// "used" means the product, and a key only a test names is reported as its own count
// rather than silently counted as alive.
const isTestFile = (f) => /\/(tests?|__tests__)\//.test(f) || /\.(test|spec)\.[cm]?[jt]sx?$/.test(f)
// Every app that ships copy, not only the web app: the extension reads its sentences through
// `data-i18n` attributes and `translate(locale, 'key')` calls, and a scan that never opened its
// files called every key it reads unused - which is how #4684 deleted a lane the popup still reads.
// `.html` is in the walk for the same reason: a `data-i18n` attribute is a key use.
const allFiles = [
  ...walk(join(root, 'apps/web'), []),
  ...walk(join(root, 'apps/extension'), []),
  ...walk(join(root, 'packages'), []),
]
const prodFiles = allFiles.filter((f) => !isTestFile(f))
const testFiles = allFiles.filter(isTestFile)
const prodTexts = prodFiles.map((f) => readFileSync(f, 'utf8'))
const testTexts = testFiles.map((f) => readFileSync(f, 'utf8'))
const prodSource = prodTexts.join('\n')
const testSource = testTexts.join('\n')

// Aho-Corasick over the key patterns: the source is walked once, not once per
// key. One pattern per key, at index i: the key itself. Substring semantics are
// identical to the String#includes calls this replaces.
//
// A key built at run time (`prefix.${x}`) used to count its whole namespace as used, which is a
// guess: the code may never produce most of those keys. It now reaches a key only when the
// variable has a provable domain (a union of string literals, an array literal or `as const`
// tuple of ids) and every member of that domain is a catalog key - see lib/i18n-key-domain.mjs.
// Any other expression reaches nothing, and its keys are reported unused.
const keys = Object.keys(en)
const patterns = [...keys]
const next = [new Map()]
const fail = [0]
const out = [null]
const rootNext = new Int32Array(128).fill(-1)
for (let p = 0; p < patterns.length; p++) {
  const pattern = patterns[p]
  let node = 0
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern.charCodeAt(i)
    let nx = node === 0 && c < 128 && rootNext[c] !== -1 ? rootNext[c] : undefined
    if (nx === undefined) nx = next[node].get(c)
    if (nx === undefined) {
      nx = next.length
      next.push(new Map())
      fail.push(0)
      out.push(null)
      next[node].set(c, nx)
      if (node === 0 && c < 128) rootNext[c] = nx
    }
    node = nx
  }
  if (out[node] === null) out[node] = []
  out[node].push(p)
}
const queue = []
for (const [, n] of next[0]) {
  fail[n] = 0
  queue.push(n)
}
for (let qi = 0; qi < queue.length; qi++) {
  const r = queue[qi]
  for (const [c, u] of next[r]) {
    let f = fail[r]
    while (f !== 0 && !next[f].has(c)) f = fail[f]
    const t = next[f].get(c)
    fail[u] = t !== undefined && t !== u ? t : 0
    queue.push(u)
  }
}
const scan = (text) => {
  const matched = new Uint8Array(patterns.length)
  let node = 0
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    if (c < 128 && node === 0) {
      node = rootNext[c] === -1 ? 0 : rootNext[c]
    } else {
      while (node !== 0 && !next[node].has(c)) node = fail[node]
      const t = next[node].get(c)
      node = t === undefined ? 0 : t
    }
    if (node !== 0) {
      for (let n = node; n !== 0; n = fail[n]) {
        const o = out[n]
        if (o !== null) for (const p of o) matched[p] = 1
      }
    }
  }
  return matched
}
const matchedProd = scan(prodSource)
const matchedTest = scan(testSource)
// Only a file with a key-shaped literal followed by `${` or `+` can hold a key expression.
const KEY_EXPRESSION = /['"`][a-z][A-Za-z0-9]*\.[A-Za-z0-9_.-]*(?:\$\{|['"]\s*\+)/
const keySet = new Set(keys)
/** Every dotted prefix of a catalog key, so a template whose head is none of them is not a key. */
const keyHeads = new Set()
for (const key of keys) {
  const parts = key.split('.')
  for (let n = 1; n < parts.length; n += 1) keyHeads.add(`${parts.slice(0, n).join('.')}.`)
}
const couldStartKey = (head) => [...keyHeads].some((h) => h.startsWith(head) || head.startsWith(h))
function reachedByDomain(files, texts) {
  const reached = new Set()
  const unresolved = []
  const notTranslator = []
  files.forEach((file, i) => {
    if (!KEY_EXPRESSION.test(texts[i])) return
    const found = dynamicKeysFromSource(texts[i], file, (k) => keySet.has(k), couldStartKey)
    for (const k of found.keys) reached.add(k)
    for (const u of found.unresolved) unresolved.push({ file: relative(root, file), ...u })
    for (const u of found.notTranslator ?? [])
      notTranslator.push({ file: relative(root, file), ...u })
  })
  return { reached, unresolved, notTranslator }
}
const prodDynamic = reachedByDomain(prodFiles, prodTexts)
const testDynamic = reachedByDomain(testFiles, testTexts)
let testOnlyCount = 0
for (let k = 0; k < keys.length; k++) {
  const inProd = matchedProd[k] !== 0 || prodDynamic.reached.has(keys[k])
  const inTest = matchedTest[k] !== 0 || testDynamic.reached.has(keys[k])
  if (!inProd && !inTest) warnings.push(`unused key: ${keys[k]}`)
  else if (!inProd) {
    testOnlyCount += 1
    warnings.push(`used only by a test: ${keys[k]}`)
  }
}

// Keys used in source that no catalog defines (I18N-009, the other direction).
// A component may keep its own small map beside the code (A11yPanel, HistoryPanel,
// practice-studio/strings.ts), so a key defined anywhere in source counts as
// defined. Keys built at run time (`'prefix.' + kind`) cannot be checked here.
// The baseline lists what was already missing when this check landed; the list
// only shrinks, so a new missing key fails the run.
const baselinePath = join(root, 'scripts/i18n-keys-baseline.json')
const baseline = new Set(JSON.parse(readFileSync(baselinePath, 'utf8')).missing)
const namespaces = new Set(keys.map((k) => k.split('.')[0]))
const allSource = prodSource
const missingUsed = new Map()
for (let i = 0; i < prodFiles.length; i++) {
  const file = prodFiles[i]
  if (!/\.(ts|tsx)$/.test(file)) continue
  const text = prodTexts[i]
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

// A sentence ends in one full stop. A screen that appends its own "." after
// interpolating a message that already ends in one ships a double stop, and two
// screens did exactly that before this check existed (settings platform-runtime,
// and the saved-source line). The catalogs are the only place it can be caught
// once, so it is caught here rather than in each screen's test.
const doubleStopFiles = []
// walk() above deliberately skips the catalogs, so the catalog tree needs its own
// listing. Without this the check below read no files and passed by doing nothing.
const listCatalogs = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) listCatalogs(full)
    else if (full.endsWith('.ts')) doubleStopFiles.push(full)
  }
}
listCatalogs(join(root, 'packages/core/src/i18n/catalogs'))
for (const file of doubleStopFiles) {
  if (!file.endsWith('.ts')) continue
  const src = readFileSync(file, 'utf8')
  for (const m of src.matchAll(/(['"`])([^'"`\n]*[^.'"`\n])\.\.\1/g)) {
    errors.push(`copy ends in two full stops: ...${m[2].slice(-40)} (${relative(root, file)})`)
  }
}

const elapsed = ((Date.now() - started) / 1000).toFixed(1)
for (const w of warnings.slice(0, 5)) console.warn(`warn: ${w}`)
if (warnings.length > 5) console.warn(`warn: ${warnings.length - 5} more not shown`)
if (errors.length > 0) {
  for (const e of errors) console.error(`error: ${e}`)
  console.error(`i18n parity failed: ${errors.length} error(s) after ${elapsed}s`)
  process.exit(1)
}
const unresolvedExpressions = [...prodDynamic.unresolved, ...testDynamic.unresolved]
const notTranslatorExpressions = [...prodDynamic.notTranslator, ...testDynamic.notTranslator]
const reachedByDomainCount = new Set([...prodDynamic.reached, ...testDynamic.reached]).size
console.log(
  `i18n key expressions: ${reachedByDomainCount} key(s) reached through a provable domain, ${unresolvedExpressions.length} expression(s) with none (their keys stay unreferenced)`,
  `i18n key expressions not passed to a translator: ${notTranslatorExpressions.length} (a storage key, a template id or an error code is not a key use)`,
  ...notTranslatorExpressions.slice(0, 20).map((u) => `  not translated: ${u.file}:${u.line} ${u.text}`),
)
if (process.argv.includes('--list-expressions'))
  for (const u of unresolvedExpressions)
    console.log(`  ${u.file}:${u.line}  ${u.text}  (${u.reason})`)
console.log(
  `i18n parity ok: ${keys.length} keys in en and ar, ${warnings.length - testOnlyCount} unused, ${testOnlyCount} used only by a test (${elapsed}s)`,
)
