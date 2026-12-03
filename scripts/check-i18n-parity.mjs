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
import { CATALOGS } from '../packages/core/src/i18n/index.ts'
import { validateMessage } from '../packages/core/src/i18n/plural.ts'

const started = Date.now()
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
// Every file is read once; the joined text serves both this scan and the
// reverse (used-but-undefined) scan further down.
const files = [...walk(join(root, 'apps/web'), []), ...walk(join(root, 'packages'), [])]
const texts = files.map((f) => readFileSync(f, 'utf8'))
const source = texts.join('\n')

// Aho-Corasick over the key patterns: the source is walked once, not once per
// key. Two patterns per key, at indexes 2i and 2i+1 - the key itself, and its
// namespace prefix opening a template (`prefix.${`), which is how run-time
// built keys appear in source. Substring semantics are identical to the
// String#includes calls this replaces.
const keys = Object.keys(en)
const patterns = []
for (const key of keys) {
  const prefix = key.split('.').slice(0, -1).join('.')
  patterns.push(key, `${prefix}.\${`)
}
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
const matched = new Uint8Array(patterns.length)
let node = 0
for (let i = 0; i < source.length; i++) {
  const c = source.charCodeAt(i)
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
for (let k = 0; k < keys.length; k++) {
  if (matched[2 * k] === 0 && matched[2 * k + 1] === 0) warnings.push(`unused key: ${keys[k]}`)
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
const allSource = source
const missingUsed = new Map()
for (let i = 0; i < files.length; i++) {
  const file = files[i]
  if (!/\.(ts|tsx)$/.test(file)) continue
  const text = texts[i]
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

const elapsed = ((Date.now() - started) / 1000).toFixed(1)
for (const w of warnings.slice(0, 5)) console.warn(`warn: ${w}`)
if (warnings.length > 5) console.warn(`warn: ${warnings.length - 5} more unused keys not shown`)
if (errors.length > 0) {
  for (const e of errors) console.error(`error: ${e}`)
  console.error(`i18n parity failed: ${errors.length} error(s) after ${elapsed}s`)
  process.exit(1)
}
console.log(
  `i18n parity ok: ${keys.length} keys in en and ar, ${warnings.length} unused-key warnings (${elapsed}s)`,
)
