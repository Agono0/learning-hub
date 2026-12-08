#!/usr/bin/env node
/**
 * Every `t(...)` call site either passes a literal key, or a shape the subset generator can resolve,
 * or a specifier whose reachable keys are all in the surface's committed subset.
 *
 * Why this exists. `gen-surface-catalogs.mjs` collects the keys a surface calls by reading literals.
 * A key chosen at run time - `t(MATURITY_CONFIG[band].label)` - is invisible to it, so the key never
 * enters `src/ui/lane-catalogs/subsets/<surface>--<lane>.ts` and the surface paints the raw dotted
 * key, in English as well as Arabic. That shipped: AnchoredInstructionHUD painted four
 * `s54.anchored.band-*-label` keys raw on the Arabic screen while both locales carried them.
 *
 * `check:i18n-dynamic-keys` counts that class and fails only when the count rises, which is the right
 * shape for 1,800 call sites nobody can fix today. It does not answer the question this gate answers:
 * for a call site whose keys ARE knowable, are they in the subset?
 *
 *   node scripts/check-i18n-dynamic-specifiers.mjs               check
 *   node scripts/check-i18n-dynamic-specifiers.mjs --json        same, machine-readable
 *   node scripts/check-i18n-dynamic-specifiers.mjs --write-baseline
 *                                                                record today's unresolvable sites
 *
 * Two verdicts, and only one of them is a failure by default:
 *
 *   - a call site whose keys resolve (same file: an object literal's property, a variable assigned
 *     from one) must have every one of those keys in the surface's committed subset. A missing key
 *     fails. This is the half that catches the bug above.
 *   - a call site whose keys do not resolve is recorded in
 *     `scripts/i18n-dynamic-specifiers-baseline.json` and fails only when the population grows, the
 *     same one-way ratchet as check:i18n-dynamic-keys. Its failure message names the file, the line
 *     and the shape, because "there is a dynamic key somewhere" is not actionable.
 *
 * Shapes the generator already resolves are not counted either way: a template with interpolation
 * whose stem names the family, and a ternary whose branches are literals. `--explain` prints every
 * call site with the verdict, which is how the ratchet's number was audited.
 *
 * Exit 2 is this repo's "could not run": no source files scanned, no lane catalogs, or a missing
 * baseline. A gate that cannot read its inputs must not report a green tree.
 *
 * Not a `run-checks.mjs` member yet, on purpose. It cannot be green on main until its baseline
 * exists, and the baseline has to come from a run of this file. The order is: run it with
 * --write-baseline, review the recorded sites, add its cases, then register it - the same order every
 * other gate in this directory took, and the reason none of them shipped red.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { codeWithoutComments } from './lib/surface-lane-keys.mjs'

const argv = process.argv.slice(2)
const flag = (name) => argv.includes(name)
const value = (name) => {
  const i = argv.indexOf(name)
  return i >= 0 ? argv[i + 1] : undefined
}

const root = value('--root') || process.env.LH_GATE_ROOT || dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = join(root, 'apps/web')
const ROOTS = [join(WEB, 'app'), join(WEB, 'src')]
const LANES = join(root, 'packages/core/src/i18n/catalogs/lanes')
const SUBSETS = join(WEB, 'src/ui/lane-catalogs/subsets')
const BASELINE = value('--baseline') || join(root, 'scripts/i18n-dynamic-specifiers-baseline.json')
const SKIP = new Set(['node_modules', '.next', 'dist', '.git', 'coverage', '.render-preview', 'tests', '__tests__', 'subsets'])
const SOURCE = /\.(tsx?|mts)$/
const MANIFEST = /-lanes\.ts$/
/** The translator call names the tree uses. A new one belongs here with the file that introduced it. */
const CALL = /\b(?:t|tIdle|tShared|tSync)\s*\(/g
const KEY = /^[a-z][A-Za-z0-9_-]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (SOURCE.test(name)) out.push(path)
  }
  return out
}

/** The text of the first argument, from the index of the call's `(`. */
function firstArgument(code, open) {
  let depth = 0
  let quote = null
  for (let i = open; i < code.length; i++) {
    const ch = code[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch
    else if (ch === '(') depth++
    else if (ch === ')') {
      depth--
      if (depth === 0) return code.slice(open + 1, i)
    } else if (ch === ',' && depth === 1) return code.slice(open + 1, i)
  }
  return null
}

const LITERAL = /^'(?:[^'\\]|\\.)*'$|^"(?:[^"\\]|\\.)*"$/
const TEMPLATE = /^`[^`]*\$\{/
const TERNARY_LITERALS = /^[^?]+\?\s*(?:'[^']*'|"[^"]*")\s*:\s*(?:'[^']*'|"[^"]*")$/
const MAP_FIELD = /^([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)$/
const MAP_INDEX = /^([A-Za-z_$][\w$]*)\[[^\]]+\](?:\.([A-Za-z_$][\w$]*))?$/
const IDENT = /^[A-Za-z_$][\w$]*$/

/** The shape name used in every message, so a failure says which kind of call site it is. */
function shapeOf(expression) {
  const arg = expression.trim()
  if (LITERAL.test(arg)) return 'literal'
  if (TEMPLATE.test(arg)) return 'template'
  if (TERNARY_LITERALS.test(arg)) return 'ternary-literal'
  if (MAP_INDEX.test(arg)) return 'map.index'
  if (MAP_FIELD.test(arg)) return 'map.field'
  if (IDENT.test(arg)) return 'variable'
  return 'other'
}

/** The string literals a property holds across the members of an object literal in this file. */
function literalsAtProperty(code, objectName, property) {
  const decl = new RegExp(`\\b(?:const|let|var)\\s+${objectName}\\s*(?::[^=]+)?=\\s*\\{`).exec(code)
  if (!decl) return []
  let depth = 0
  let start = -1
  for (let i = decl.index + decl[0].length - 1; i < code.length; i++) {
    if (code[i] === '{') {
      depth++
      if (depth === 1) start = i + 1
    } else if (code[i] === '}') {
      depth--
      if (depth === 0) {
        const body = code.slice(start, i)
        const pattern = property
          ? new RegExp(`\\b${property}\\s*:\\s*(?:'([^']+)'|"([^"]+)")`, 'g')
          : /(?:'([^']+)'|"([^"]+)")/g
        const found = []
        for (const match of body.matchAll(pattern)) found.push(match[1] ?? match[2])
        return found.filter((key) => KEY.test(key))
      }
    }
  }
  return []
}

/** The keys a non-literal argument can reach, following one local assignment. */
function keysReachable(code, expression, hops = 0) {
  const arg = expression.trim()
  if (hops > 3) return []
  const field = MAP_FIELD.exec(arg)
  if (field) return literalsAtProperty(code, field[1], field[2])
  const index = MAP_INDEX.exec(arg)
  if (index) return literalsAtProperty(code, index[1], index[2])
  if (IDENT.test(arg)) {
    const decl = new RegExp(`\\b(?:const|let|var)\\s+${arg}\\s*(?::[^=]+)?=\\s*([^\\n;]+)`).exec(code)
    if (!decl) return []
    return keysReachable(code, decl[1], hops + 1)
  }
  return []
}

/** key -> lane, from the committed lane catalogs. */
function keyLanes() {
  const map = new Map()
  if (!existsSync(LANES)) return map
  for (const name of readdirSync(LANES)) {
    if (!name.endsWith('.ts') || name.endsWith('.ar.ts')) continue
    const lane = name.slice(0, -3)
    if (['files', 'index', 'registry', 'types'].includes(lane)) continue
    for (const match of readFileSync(join(LANES, name), 'utf8').matchAll(/'([^'\\\n]+)'/g)) {
      const key = match[1]
      if (!KEY.test(key)) continue
      if (!map.has(key)) map.set(key, [])
      const lanes = map.get(key)
      if (!lanes.includes(lane)) lanes.push(lane)
    }
  }
  return map
}

const files = ROOTS.flatMap((dir) => walk(dir))
if (files.length === 0) {
  console.error(`check:i18n-dynamic-specifiers: could not run: no source files under ${ROOTS.join(', ')}`)
  process.exit(2)
}
if (!existsSync(LANES)) {
  console.error(`check:i18n-dynamic-specifiers: could not run: no lane catalogs at ${LANES}`)
  process.exit(2)
}

const manifests = files.filter((file) => MANIFEST.test(file.split(/[\\/]/).pop() ?? ''))
const manifestDirs = new Set(manifests.map((file) => dirname(file)))
const owner = (file) => {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    if (manifestDirs.has(dir)) return dir
    const next = dirname(dir)
    if (next === dir || dir === WEB) return undefined
  }
}
const slug = (dir) => relative(WEB, dir).split(/[\\/]/).join('-')
const lanes = keyLanes()

const findings = []
const unresolved = []
let scanned = 0

for (const file of files) {
  if (MANIFEST.test(file)) continue
  const text = readFileSync(file, 'utf8')
  const code = codeWithoutComments(text)
  const surface = owner(file)
  for (const match of code.matchAll(CALL)) {
    const argument = firstArgument(code, match.index + match[0].length - 1)
    if (argument === null) continue
    const shape = shapeOf(argument)
    if (shape === 'literal' || shape === 'template' || shape === 'ternary-literal') continue
    scanned++
    const line = text.slice(0, match.index).split('\n').length
    const where = `${relative(root, file)}:${line}`
    const keys = keysReachable(code, argument)
    if (keys.length === 0) {
      unresolved.push({ site: `${relative(root, file)}|${shape}|${argument.trim()}`, where, shape })
      continue
    }
    if (!surface) {
      findings.push(`${where}  ${shape}  no surface manifest above this file, so no subset can carry its keys`)
      continue
    }
    const surfaceSlug = slug(surface)
    for (const key of keys) {
      const keyLane = (lanes.get(key) ?? [])[0]
      if (!keyLane) {
        findings.push(`${where}  ${shape}  ${key} is in no lane catalog, so no subset can carry it`)
        continue
      }
      const subsetPath = join(SUBSETS, `${surfaceSlug}--${keyLane}.ts`)
      if (!existsSync(subsetPath)) {
        findings.push(`${where}  ${shape}  ${key} needs ${relative(root, subsetPath)}, which does not exist`)
        continue
      }
      const subset = readFileSync(subsetPath, 'utf8')
      if (!subset.includes(`'${key}'`) && !subset.includes(`"${key}"`)) {
        findings.push(`${where}  ${shape}  ${key} is missing from ${relative(root, subsetPath)} and paints raw`)
      }
    }
  }
}

if (flag('--explain')) {
  console.log(`check:i18n-dynamic-specifiers: ${scanned} non-literal call sites`)
  for (const item of unresolved) console.log(`  unresolved  ${item.where}  ${item.shape}`)
}

if (flag('--write-baseline')) {
  const sites = unresolved.map((item) => item.site).sort()
  writeFileSync(
    BASELINE,
    `${JSON.stringify(
      {
        note: 'Non-literal t() call sites whose keys this gate cannot resolve. One-way ratchet: a site may only leave. `node scripts/check-i18n-dynamic-specifiers.mjs --write-baseline` records the current set.',
        count: sites.length,
        sites,
      },
      null,
      2,
    )}\n`,
  )
  console.log(`check:i18n-dynamic-specifiers: recorded ${sites.length} unresolved call sites in ${relative(root, BASELINE)}`)
}

if (!existsSync(BASELINE)) {
  console.error(
    `check:i18n-dynamic-specifiers: could not run: no baseline at ${relative(root, BASELINE)}. Run node scripts/check-i18n-dynamic-specifiers.mjs --write-baseline and review the file before registering this gate.`,
  )
  process.exit(2)
}

const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'))
const known = new Set(baseline.sites ?? [])
const grown = unresolved.filter((item) => !known.has(item.site))
const shrank = [...known].filter((site) => !unresolved.some((item) => item.site === site))

if (flag('--json')) {
  console.log(
    JSON.stringify(
      {
        scanned,
        unresolved: unresolved.length,
        ceiling: baseline.count ?? known.size,
        findings,
        grown: grown.map((item) => `${item.where}  ${item.shape}`),
        shrank,
      },
      null,
      2,
    ),
  )
} else {
  for (const finding of findings) console.error(`  ${finding}`)
  for (const item of grown) {
    console.error(`  ${item.where}  ${item.shape}  a non-literal call site this gate cannot resolve, and it is not in the baseline`)
  }
  for (const site of shrank) console.error(`  stale baseline entry: ${site}  (no call site matches it any more; remove it)`)
  if (findings.length === 0 && grown.length === 0) {
    console.log(
      `check:i18n-dynamic-specifiers: every resolvable dynamic key is in its surface subset; ${unresolved.length} call sites unresolved, ceiling ${baseline.count ?? known.size}`,
    )
  }
}

process.exitCode = findings.length > 0 || grown.length > 0 ? 1 : 0
