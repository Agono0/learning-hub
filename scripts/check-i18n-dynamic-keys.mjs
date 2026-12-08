#!/usr/bin/env node
/**
 * The dynamic-key ratchet.
 *
 * `gen-surface-catalogs.mjs` builds a surface's subset from the keys its files call, and it can only
 * see a call written as a literal. A key chosen by a ternary, held in a variable, or built by a
 * template is invisible to it: the subset drops the key and the surface paints the raw dotted key,
 * in English as well as Arabic. That class is 1,800+ call sites wide today, so a gate that refuses
 * the whole class would be red on main and ignored. This is a ratchet instead: it counts the class
 * and fails only when the count goes UP.
 *
 *   node scripts/check-i18n-dynamic-keys.mjs            check (exit 1 above the ceiling)
 *   node scripts/check-i18n-dynamic-keys.mjs --update    rewrite the ceiling from this tree
 *
 * A decrease is welcome and needs nothing; the ceiling stays until somebody runs --update. The
 * baseline carries the date and the command that produced its number, because a ceiling with no
 * date cannot be told from a stale one - the same reason check-unused-ratchet.mjs records one.
 *
 * --update rewrites every measured field and carries one forward: `reason`, the sentence saying why
 * the ceiling sits where it does. A rewrite that dropped it would leave a number nobody can argue
 * with. Set I18N_DYNAMIC_KEYS_BASELINE to rewrite a different file, which is how the test exercises
 * this path without touching the repo's baseline.
 *
 * What it is not: a claim that every counted call is broken. `t(config.label)` where the label is
 * plain English is harmless (an unknown key falls back to itself). The count is the population that
 * the generator cannot see, and the ratchet exists so it only shrinks.
 *
 * Exit 2 is this repo's "could not run": a tree with no source files scanned is a broken run, not a
 * tree with zero findings.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findDynamicKeyCalls } from './lib/i18n-key-args.mjs'
import { nextDynamicKeyBaseline } from './lib/i18n-dynamic-keys-baseline.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const ROOTS = ['apps/web/app', 'apps/web/src', 'packages']
const SKIP = new Set(['node_modules', '.next', 'dist', '.git', 'coverage', '.render-preview'])
const BASELINE =
  process.env.I18N_DYNAMIC_KEYS_BASELINE || join(root, 'scripts/i18n-dynamic-keys-baseline.json')
const SOURCE = /\.(tsx?|mts)$/

/** Test files do not ship, so they are not part of the surface-catalog question. */
function isTestFile(path) {
  const rel = relative(root, path).split('\\').join('/')
  return rel.includes('/tests/') || rel.includes('/__tests__/') || /\.test\.[cm]?[jt]sx?$/.test(rel)
}

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (SOURCE.test(name)) out.push(path)
  }
  return out
}

const files = ROOTS.filter((r) => existsSync(join(root, r))).flatMap((r) => walk(join(root, r), []))
const scanned = files.filter((f) => !isTestFile(f))
if (scanned.length === 0) {
  console.error('dynamic keys: no source files found under ' + ROOTS.join(', ') + ' - cannot run')
  process.exit(2)
}

let total = 0
const byShape = {}
const perFile = []
for (const file of scanned) {
  const calls = findDynamicKeyCalls(readFileSync(file, 'utf8'))
  if (calls.length === 0) continue
  total += calls.length
  perFile.push({ file: relative(root, file).split('\\').join('/'), count: calls.length })
  for (const call of calls) byShape[call.shape] = (byShape[call.shape] ?? 0) + 1
}
perFile.sort((a, b) => b.count - a.count)

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null

if (process.argv.includes('--update')) {
  const next = nextDynamicKeyBaseline({
    total,
    byShape,
    filesWithFindings: perFile.length,
    previous: baseline,
    today: new Date().toISOString().slice(0, 10),
    command: 'node scripts/check-i18n-dynamic-keys.mjs --update',
    scope: `${ROOTS.join(', ')} (tests, node_modules, .next, dist and coverage excluded)`,
  })
  writeFileSync(BASELINE, JSON.stringify(next, null, 2) + '\n')
  console.log(
    `dynamic keys: ceiling written at ${total} call(s) in ${perFile.length} file(s)` +
      (next.reason ? '; reason carried forward' : ''),
  )
  process.exit(0)
}

if (!baseline || typeof baseline.ceiling !== 'number') {
  console.error(
    'dynamic keys: no ceiling in scripts/i18n-dynamic-keys-baseline.json - run --update once',
  )
  process.exit(2)
}

const shapes = Object.entries(byShape)
  .sort((a, b) => b[1] - a[1])
  .map(([shape, n]) => `${shape} ${n}`)
  .join(', ')
console.log(
  `dynamic keys: ${total} call(s) in ${perFile.length} file(s) against a ceiling of ${baseline.ceiling} ` +
    `(measured ${baseline.measuredAt}); ${shapes}`,
)

if (total > baseline.ceiling) {
  console.error(
    `dynamic keys: ${total - baseline.ceiling} more than the ceiling. A key the generator cannot see ` +
      "renders as a raw dotted key; write it as a literal t('…'), or teach the generator the shape " +
      'if it is a template namespace (scripts/gen-surface-catalogs.mjs).',
  )
  for (const row of perFile.slice(0, 10)) console.error(`  ${row.count}  ${row.file}`)
  process.exit(1)
}
process.exit(0)
