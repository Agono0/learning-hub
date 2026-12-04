/**
 * Code-to-catalog guard: every key the source asks for must exist in the catalogs.
 *
 * `check:i18n` compares en against ar, so a key missing from BOTH passes it perfectly - and that
 * is the one failure a person actually sees, a raw `admin.health.row.db` on the screen. This is the
 * opposite direction: collect the literals the code passes to `t(...)` and fail on any key no
 * catalog defines.
 *
 * A key is taken to be a dotted lowercase identifier (`admin.health.row.db`). A `t('Some sentence')`
 * is not a key and is ignored, which is what keeps the walk cheap and the result readable.
 *
 * Usage: node scripts/check-i18n-keys-used.mjs [--list] [--max=50]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { en as wholeEnglish } from '../packages/core/src/i18n/catalogs/en.ts'

const ROOTS = ['apps', 'packages']
const SKIP = new Set([
  'node_modules',
  '.next',
  'dist',
  '.git',
  '.render-preview',
  'coverage',
  '.turbo',
])
const EXT = /\.(ts|tsx|js|jsx|mjs)$/
const KEY = /^[a-z][a-z0-9]*(\.[a-z0-9][a-z0-9_-]*)+$/
const CALL = /\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g
const CALL_DQ = /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g

const args = new Set(process.argv.slice(2))
const max = Number((process.argv.find((a) => a.startsWith('--max=')) || '--max=50').split('=')[1])

function* walk(dir) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return
  }
  for (const name of entries) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    // The sweep runner's gitignored output: generated bundles, not source.
    if (path.endsWith(join('render-preview', 'sweep', 'gen'))) continue
    const stat = statSync(path, { throwIfNoEntry: false })
    if (!stat) continue
    if (stat.isDirectory()) yield* walk(path)
    else if (EXT.test(name)) yield path
  }
}

const defined = new Set(Object.keys(wholeEnglish))
const used = new Map()
for (const root of ROOTS) {
  for (const file of walk(root)) {
    const text = readFileSync(file, 'utf8')
    if (!text.includes('t(')) continue
    for (const re of [CALL, CALL_DQ]) {
      re.lastIndex = 0
      let m
      while ((m = re.exec(text)) !== null) {
        const key = m[1]
        if (!KEY.test(key)) continue
        if (!used.has(key)) used.set(key, new Set())
        used.get(key).add(relative('.', file))
      }
    }
  }
}

const baselinePath = join('scripts', 'i18n-keys-used-baseline.json')
const baseline = new Set(
  existsSync(baselinePath) ? (JSON.parse(readFileSync(baselinePath, 'utf8')).keys ?? []) : [],
)
const allMissing = [...used.entries()].filter(([key]) => !defined.has(key)).sort()
const missing = allMissing.filter(([key]) => !baseline.has(key))
const fixed = [...baseline].filter((key) => defined.has(key) || !used.has(key)).sort()
console.log(`i18n keys used: ${used.size} distinct, defined in the catalogs: ${defined.size}`)
console.log(
  `keys used but not defined: ${allMissing.length} (${missing.length} not in the baseline)`,
)
if (fixed.length > 0) {
  console.log(
    `baseline entries that no longer need to be there: ${fixed.length} - shrink the baseline`,
  )
  for (const key of fixed.slice(0, 10)) console.log(`  ${key}`)
}
for (const [key, files] of missing.slice(0, args.has('--list') ? missing.length : max)) {
  console.log(`  ${key}  <- ${[...files].slice(0, 3).join(', ')}`)
}
if (missing.length > max && !args.has('--list')) {
  console.log(`  ... ${missing.length - max} more (--list for all)`)
}
process.exit(missing.length === 0 ? 0 : 1)
