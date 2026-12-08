#!/usr/bin/env node
/**
 * Every `registerLaneCatalogs({...})` call, checked against the lane modules it names.
 *
 * `registerLaneCatalogs` merges a surface's English lane maps into the one English catalog, and it
 * takes the tag on trust. So a surface can register a lane under a tag that names no lane file, or
 * two surfaces can register the same tag, and nothing notices: the keys merge, the screen prints
 * words, and the per-surface split quietly stops being a split. `scripts/check-surface-lanes.mjs`
 * checks each surface's *manifest*; this checks what the surface actually registers, which is the
 * half that was unguarded.
 *
 * Four findings, all of them silent at runtime:
 *   duplicate-tag    two files register the same lane tag from different sources
 *   unknown-tag      the tag has no `packages/core/src/i18n/catalogs/lanes/<tag>.ts`
 *   mismatched-map   the tag and the module it is registered from name different lanes
 *   orphan-tag       a generated subset registers a tag its own path does not name
 *
 * A generated subset is a projection, not a registration: `apps/web/src/ui/lane-catalogs/subsets/
 * <surface>--<lane>.ts` carries a slice of one lane's catalog and never introduces a tag of its
 * own, so its entries belong to the lane its path names. Counting a projection as a source of its
 * own made every subset look like a second registrant for a tag its lane already owns.
 *
 * Two spellings of one module are one source: `@learning-hub/core/i18n/catalogs/lanes/x` and a
 * relative `../../../packages/core/src/i18n/catalogs/lanes/x` resolve to the same file, so a test
 * that imports a lane by path is not a second source for the tag. Comparing the resolved module is
 * what keeps that rule about divergence rather than about how the import was written.
 *
 * Usage: node scripts/check-lane-registrations.mjs [--json]
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'

const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : process.cwd()
const LANES = 'packages/core/src/i18n/catalogs/lanes'
const SUBSETS = 'apps/web/src/ui/lane-catalogs/subsets/'
const SCAN = ['apps/web', 'packages']
const SKIP = new Set(['node_modules', '.next', 'dist', 'build', '.git', 'coverage'])
/**
 * A test fixture registers a tag that names no lane file on purpose, because that is how the
 * registry's own rules are exercised. The three that do it, and what each one pins:
 *
 *   probe-lane      `apps/web/tests/dom/use-app-translator-lanes.test.tsx:52-57` - a surface renders
 *                   a raw key before anything registers it, then registers the lane and announces
 *                   it, and the key has to become the word. The tag exists only to be registered at
 *                   runtime, which is the recovery path this pins.
 *   conflict-add    `packages/core/tests/i18n-lane-catalog-conflicts.test.ts:17` - the registry adds
 *                   keys, shadows a core key, and refuses a disagreement. Named for the first of the
 *                   three outcomes the file covers.
 *   zz-empty-lane   `packages/core/tests/i18n-lane-empty-map.test.ts:7` - a lane registered with no
 *                   words is not marked loaded (#3802), so its chunk is still fetched.
 *
 * A fixture whose purpose lives only inside its own test is a fixture the next reader deletes, so
 * the reason is here as well. This gate counts fixtures for duplicate detection and never reports
 * them as unknown or orphan.
 */
const TEST_PATH = /(?:^|\/)(?:tests|__tests__|fixtures)\//

/** Every .ts/.tsx under the scan roots, minus the generated lane folder itself. */
function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.tsx?$/.test(entry) && !full.includes(`${LANES}/`)) out.push(full)
  }
  return out
}

/** Skips a string literal starting at `i`, returns the index after it. */
function skipString(src, i) {
  const quote = src[i]
  for (let j = i + 1; j < src.length; j++) {
    if (src[j] === '\\') j++
    else if (src[j] === quote) return j + 1
  }
  return src.length
}

/**
 * Every object literal handed to a `registerLaneCatalogs(` call in `src`, as source text.
 *
 * The first version read `src.indexOf('registerLaneCatalogs(')`, so a file with two calls had its
 * second one checked by nothing.
 */
function registrationLiterals(src) {
  const literals = []
  for (const call of src.matchAll(/registerLaneCatalogs\s*\(/g)) {
    const open = src.indexOf('{', call.index)
    if (open === -1) continue
    let depth = 0
    for (let i = open; i < src.length; i++) {
      const c = src[i]
      if (c === "'" || c === '"' || c === '`') {
        i = skipString(src, i) - 1
        continue
      }
      if (c === '{') depth++
      else if (c === '}') {
        depth--
        if (depth === 0) {
          literals.push(src.slice(open + 1, i))
          break
        }
      }
    }
  }
  return literals
}

/**
 * `{ 'tag': en_x, 'tag': { 'lane.key': 'text' } }` at the literal's own depth, as
 * [tag, identifier or undefined] pairs.
 *
 * The first version kept only a key whose value was a bare identifier, because the identifier is
 * what resolves to a lane module. That dropped every generated subset, which registers the map
 * inline: 549 files and 578 registrations were invisible, and the tag count in the summary was the
 * count of what this function could see rather than the count of what the tree registers.
 */
function entriesOf(literal) {
  const pairs = []
  let depth = 0
  for (let i = 0; i < literal.length; i++) {
    const c = literal[i]
    if (c === "'" || c === '"' || c === '`') {
      const end = skipString(literal, i)
      const key = literal.slice(i + 1, end - 1)
      if (depth === 0 && literal[end] === ':') {
        const rest = literal.slice(end + 1)
        const id = rest.match(/^\s*([A-Za-z_$][\w$]*)/)
        pairs.push([key, id ? id[1] : undefined])
      }
      i = end - 1
      continue
    }
    if (c === '{' || c === '(' || c === '[') depth++
    else if (c === '}' || c === ')' || c === ']') depth--
  }
  return pairs
}

/** The lane a generated subset projects: `<surface>--<lane>.ts`, where a surface slug may end in a dash. */
function subsetLane(file) {
  if (!file.includes(SUBSETS)) return undefined
  const stem = basename(file).replace(/\.ts$/, '')
  const cut = stem.lastIndexOf('--')
  if (cut === -1) return undefined
  return stem.slice(cut).replace(/^-+/, '') || undefined
}

/** `import { en as en_x } from '<path>'` in the same file, identifier -> module specifier. */
function importsOf(src) {
  const map = new Map()
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    const from = m[2]
    for (const part of m[1].split(',')) {
      const named = part.trim().match(/^(?:\w+)\s+as\s+(\w+)$|^(\w+)$/)
      if (named) map.set(named[1] ?? named[2], from)
    }
  }
  return map
}

/**
 * The module a specifier names, as a repo-relative path without an extension, so two spellings of
 * one file compare equal. `@learning-hub/core/*` maps to `packages/core/src/*` (the package exports
 * map), a relative specifier resolves against the file that wrote it, and anything else is left as
 * written: a bare package name is the same source wherever it appears.
 */
function resolveSpecifier(spec, fromFile) {
  let path
  if (spec.startsWith('@learning-hub/core/'))
    path = join('packages/core/src', spec.slice('@learning-hub/core/'.length))
  else if (spec.startsWith('.')) path = relative(ROOT, resolve(dirname(fromFile), spec))
  else return spec
  return path.replace(/\.(tsx?|mts|cts)$/, '')
}

const laneFiles = new Set(
  readdirSync(join(ROOT, LANES))
    .filter(
      (f) =>
        f.endsWith('.ts') &&
        !f.endsWith('.ar.ts') &&
        !f.endsWith('.d.ts') &&
        f !== 'index.ts' &&
        f !== 'ar.ts' &&
        f !== 'files.ts' &&
        f !== 'lane-loaders.ts' &&
        f !== 'en-lanes.ts' &&
        f !== 'ar-lanes.ts',
    )
    .map((f) => f.slice(0, -3)),
)

const findings = []
const byTag = new Map()
const checkedTags = new Set()

for (const file of SCAN.flatMap((d) => walk(join(ROOT, d)))) {
  const src = readFileSync(file, 'utf8')
  if (!src.includes('registerLaneCatalogs(')) continue
  const literals = registrationLiterals(src)
  if (literals.length === 0) continue
  const imports = importsOf(src)
  const where = relative(ROOT, file)
  const projection = subsetLane(file)
  const fixture = TEST_PATH.test(where)
  for (const literal of literals) {
    for (const [tag, id] of entriesOf(literal)) {
      const spec = id ? imports.get(id) : undefined
      // A projection is not a source: a generated subset carries a slice of one lane's catalog and
      // never introduces a tag of its own, so its entries belong to the lane its path names. Count
      // them against that lane and `inline` stops being a source, which is what kept every subset
      // looking like a second registrant for a tag its own lane already owns.
      const from = projection
        ? `${LANES}/${projection}`
        : spec
          ? resolveSpecifier(spec, file)
          : 'inline'
      if (!fixture) {
        checkedTags.add(tag)
        if (projection && tag !== projection)
          findings.push({ kind: 'orphan-tag', where, tag, lane: projection })
        else if (!laneFiles.has(tag)) findings.push({ kind: 'unknown-tag', where, tag })
        if (spec && !projection) {
          const moduleName = spec
            .split('/')
            .pop()
            ?.replace(/\.(tsx?|mts|cts)$/, '')
          if (moduleName && moduleName !== tag) {
            findings.push({ kind: 'mismatched-map', where, tag, module: spec })
          }
        }
      }
      const seen = byTag.get(tag) ?? []
      seen.push({ where, from })
      byTag.set(tag, seen)
    }
  }
}

for (const [tag, seen] of byTag) {
  // The same lane registered by several surfaces is fine while they all register the lane module
  // itself: the maps are identical, so the second merge is a no-op. Two *different* sources for one
  // tag is the divergence, and that is what the runtime guard refuses.
  const sources = [...new Set(seen.map((s) => s.from))]
  if (sources.length > 1) {
    findings.push({
      kind: 'duplicate-tag',
      tag,
      sources,
      files: [...new Set(seen.map((s) => s.where))],
    })
  }
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ findings, tags: checkedTags.size }, null, 2))
} else if (findings.length === 0) {
  console.log(`lane registrations: ${checkedTags.size} tags, no findings`)
} else {
  for (const f of findings) {
    if (f.kind === 'duplicate-tag')
      console.log(`duplicate-tag ${f.tag}: ${f.sources.join(' vs ')} (${f.files.join(', ')})`)
    else if (f.kind === 'orphan-tag')
      console.log(`orphan-tag ${f.tag} in ${f.where}: the subset path names ${f.lane}`)
    else if (f.kind === 'unknown-tag') console.log(`unknown-tag ${f.tag} in ${f.where}`)
    else console.log(`mismatched-map ${f.tag} in ${f.where}: registers ${f.module}`)
  }
  console.log(`\n${findings.length} finding(s) across ${checkedTags.size} tags`)
  process.exitCode = 1
}
