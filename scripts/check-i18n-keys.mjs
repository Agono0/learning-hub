#!/usr/bin/env node
/**
 * Translation-key existence guard.
 *
 * `check:i18n` proves en and ar agree with each other. It never asks whether a key exists at all,
 * so a component can render `diagnostics.avg-rows` to a user while every gate stays green.
 *
 * This script extracts key-shaped string literals from app and package source, checks each against
 * the catalog, and reports what is missing. Advisory by default; `--strict` exits 1 when the
 * missing count is above the baseline (the ratchet), `--write-baseline` records today's number.
 *
 * Deliberately not attempted here: catalog keys with no caller (a different, noisier question) and
 * keys built from a template literal, which are counted and reported separately as unresolved.
 *
 * This is a runner member, `check:i18n-keys`, and the runner runs it without `--strict`: the census
 * form prints the count and exits 0, so the ratchet bites only when someone runs `--strict` by hand.
 * That is deliberate and explained beside this entry in scripts/run-checks.mjs. It has to
 * run under `tsx`: the catalog it compares against is TypeScript and imports its siblings without an
 * extension, which plain `node` refuses. It reads `LH_GATE_ROOT` like the other gates, so a test can
 * point it at a scratch tree.
 *
 *   npx tsx scripts/check-i18n-keys.mjs
 *   npx tsx scripts/check-i18n-keys.mjs --write-baseline
 *   npx tsx scripts/check-i18n-keys.mjs --strict
 */
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve, relative } from 'node:path'
import { loadTs } from './lib/ts-module.mjs'

const { en: wholeEnglish } = await loadTs(
  '../packages/core/src/i18n/catalogs/en.ts',
  'scripts/check-i18n-keys.mjs',
  import.meta.url,
)
const { ar: wholeArabic } = await loadTs(
  '../packages/core/src/i18n/catalogs/ar.ts',
  'scripts/check-i18n-keys.mjs',
  import.meta.url,
)
import { gateRoot } from './lib/baseline-paths.mjs'

const ROOT = gateRoot(resolve(import.meta.dirname, '..'))
const BASELINE = join(ROOT, 'scripts/i18n-keys-missing-baseline.json')
const strict = process.argv.includes('--strict')
const writeBaseline = process.argv.includes('--write-baseline')

const KEY = /^[a-z][a-z0-9]*(\.[a-z0-9][a-z0-9-]*)+$/
const EXT = /\.(ts|tsx|js|mjs|json|css|md|png|svg|webp|woff2?)$/
const SKIP_DIR = new Set([
  'node_modules',
  'dist',
  '.next',
  'coverage',
  '.turbo',
  'out',
  'build',
  '.git',
])

const catalog = new Set(Object.keys(wholeEnglish))
const arCatalog = new Set(Object.keys(wholeArabic))

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIR.has(name)) continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(name) && !/\.d\.ts$/.test(name)) out.push(p)
  }
  return out
}

const files = [
  ...(existsSync(join(ROOT, 'apps')) ? walk(join(ROOT, 'apps')) : []),
  ...(existsSync(join(ROOT, 'packages')) ? walk(join(ROOT, 'packages')) : []),
]

// A literal counts as an emission site when it is handed to a translate call or sits in a
// key list. Everything else key-shaped is reported separately: it may be a spec id, a CSS
// token or a database column, and it is not evidence of anything on its own.
const EMIT_CALL = /\b(?:t|translate|tr|tPlural|tCount|message|msg)\s*\(\s*$/
const EMIT_LIST = /(?:([A-Za-z_$][\w$]*)\s*[:=]\s*\[?\s*)$/
const KEYISH_NAME = /(?:^|_)(?:KEY|KEYS)$/
const STORAGE_USE = /(?:localStorage|sessionStorage|indexedDB|document\.cookie)/
const TEMPLATE_KEY = /`[a-z][a-z0-9]*(\.[a-z0-9-]*)*\.\$\{/

const missing = [] // {file, line, key, emission:boolean}
const dynamic = [] // {file, line, sample}
let literalCount = 0
let keyShaped = 0

for (const file of files) {
  const rel = relative(ROOT, file)
  const src = readFileSync(file, 'utf8')
  const lines = src.split('\n')
  const isTest = /(^|\/)(tests?)\//.test(rel) || /\.test\.(ts|tsx)$/.test(rel)

  let keyArray = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const arrDecl =
      /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*KEY[A-Za-z_$]*)\s*(?::[^=]*)?=\s*\[\s*$/.exec(line)
    if (arrDecl || /^\s*(?:keys|key|labelKeys|valueKeys)\s*:\s*\[\s*$/.test(line)) keyArray = true
    if (keyArray && /^\s*\]/.test(line)) keyArray = false
    // import and export-from specifiers are module paths, never keys
    if (/^\s*(import|export)\b/.test(line) && /\bfrom\b/.test(line)) continue
    if (/^\s*\/\//.test(line)) continue

    if (TEMPLATE_KEY.test(line))
      dynamic.push({ file: rel, line: i + 1, sample: line.trim().slice(0, 120) })

    const re = /(['"])((?:[^'"\\]|\\.)*)\1/g
    let m
    while ((m = re.exec(line)) !== null) {
      const lit = m[2]
      literalCount++
      if (!KEY.test(lit) || lit.length > 90 || EXT.test(lit)) continue
      keyShaped++
      if (catalog.has(lit)) continue
      const before = line.slice(Math.max(0, m.index - 80), m.index)
      let emission = false
      if (EMIT_CALL.test(before)) emission = 'call'
      else if (keyArray && /^\s*['"]/.test(line)) emission = 'list'
      else {
        const lm = EMIT_LIST.exec(before)
        if (
          lm &&
          KEYISH_NAME.test(lm[1] ?? '') &&
          !/STORAGE|DEVICE|CACHE|COOKIE/.test(lm[1] ?? '')
        ) {
          const name = lm[1]
          const storageUse =
            new RegExp(`\\.(?:get|set|remove)Item\\(\\s*${name}\\b`).test(src) ||
            /STORAGE|DEVICE|CACHE|COOKIE/.test(name)
          emission = storageUse ? false : 'list'
        }
      }
      const localDef = src.includes("'" + lit + "':") || src.includes('"' + lit + '":')
      missing.push({ file: rel, line: i + 1, key: lit, emission, test: isTest, localDef })
    }
  }
}

const emittedAll = missing.filter((x) => x.emission && !x.test)
const localOnly = emittedAll.filter((x) => x.localDef)
// The ratchet counts only literals handed straight to a translate call: each of those renders
// exactly the key it names, so every unit is real. Keys in a *_KEY list are reported beside it,
// not in it: the list may be consumed through indexed tuples that no static test can follow.
const emitted = emittedAll.filter((x) => !x.localDef && x.emission === 'call')
const listSourced = emittedAll.filter((x) => !x.localDef && x.emission === 'list')
const callSites = emitted.filter((x) => x.emission === 'call')
const listSites = emitted.filter((x) => x.emission === 'list')
const other = missing.filter((x) => !x.emission && !x.test)
const inTests = missing.filter((x) => x.test)
const arOnly = emitted.filter((x) => arCatalog.has(x.key))

const byKey = new Map()
for (const x of emitted) byKey.set(x.key, (byKey.get(x.key) ?? 0) + 1)
const byFile = new Map()
for (const x of emitted) byFile.set(x.file, (byFile.get(x.file) ?? 0) + 1)
const topFiles = [...byFile.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)

console.log(`catalog keys: ${catalog.size}`)
console.log(`files scanned: ${files.length}`)
console.log(`string literals: ${literalCount}   key-shaped: ${keyShaped}`)
console.log(
  `ratcheted (literal passed to a translate call): ${emitted.length} occurrences, ${byKey.size} distinct keys`,
)
console.log(`reported, not ratcheted (literal in a *_KEY list): ${listSourced.length}`)
console.log(`excluded: defined in a local map in the same file, renders today: ${localOnly.length}`)
console.log(`reported but not counted (not at an emission site): ${other.length}`)
console.log(`in test files, excluded: ${inTests.length}`)
console.log(`keys built from a template literal, cannot be checked: ${dynamic.length}`)
if (arOnly.length) console.log(`present in ar but not en: ${arOnly.length}`)

if (emitted.length) {
  console.log('\ndistinct missing keys at emission sites:')
  for (const [k, n] of [...byKey.entries()].sort()) console.log(`  ${k}${n > 1 ? ` (x${n})` : ''}`)
  console.log('\ntop files:')
  for (const [f, n] of topFiles) console.log(`  ${n}  ${f}`)
}

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
if (writeBaseline) {
  writeFileSync(
    BASELINE,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString().slice(0, 10),
        occurrences: emitted.length,
        distinct: byKey.size,
        keys: [...byKey.keys()].sort(),
      },
      null,
      2,
    ) + '\n',
  )
  console.log(`\nbaseline written: ${emitted.length} occurrences, ${byKey.size} distinct`)
} else if (baseline) {
  console.log(`\nbaseline: ${baseline.occurrences} occurrences, ${baseline.distinct} distinct`)
  if (emitted.length > baseline.occurrences) {
    console.log(
      `ratchet: ${emitted.length - baseline.occurrences} new occurrence(s) above the baseline`,
    )
    if (strict) process.exit(1)
  }
} else if (strict) {
  process.exit(emitted.length ? 1 : 0)
}
