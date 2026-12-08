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
 * Three findings, all of them silent at runtime:
 *   duplicate-tag    two files register the same lane tag
 *   unknown-tag      the tag has no `packages/core/src/i18n/catalogs/lanes/<tag>.ts`
 *   mismatched-map   the tag and the module it is registered from name different lanes
 *
 * Two spellings of one module are one source: `@learning-hub/core/i18n/catalogs/lanes/x` and a
 * relative `../../../packages/core/src/i18n/catalogs/lanes/x` resolve to the same file, so a test
 * that imports a lane by path is not a second source for the tag. Comparing the resolved module is
 * what keeps that rule about divergence rather than about how the import was written.
 *
 * Usage: node scripts/check-lane-registrations.mjs [--json]
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : process.cwd()
const LANES = 'packages/core/src/i18n/catalogs/lanes'
const SCAN = ['apps/web', 'packages']
const SKIP = new Set(['node_modules', '.next', 'dist', 'build', '.git', 'coverage'])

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

/** The object literal handed to the first `registerLaneCatalogs(` call in `src`, as source text. */
function registrationLiteral(src) {
  const call = src.indexOf('registerLaneCatalogs(')
  if (call === -1) return undefined
  const open = src.indexOf('{', call)
  if (open === -1) return undefined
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
      if (depth === 0) return src.slice(open + 1, i)
    }
  }
  return undefined
}

/** `{ 'tag': en_x, ... }` at the literal's own depth, as [tag, identifier] pairs. */
function entriesOf(literal) {
  const pairs = []
  let depth = 0
  let i = 0
  while (i < literal.length) {
    const c = literal[i]
    if (c === "'" || c === '"' || c === '`') {
      i = skipString(literal, i)
      continue
    }
    if (c === '{' || c === '(' || c === '[') depth++
    else if (c === '}' || c === ')' || c === ']') depth--
    else if (depth === 0 && (c === "'" || c === '"')) {
      /* handled above */
    }
    if (depth === 0 && (c === "'" || c === '"')) {
      /* unreachable */
    }
    i++
  }
  // Second pass: quoted key at depth 0 followed by ':' and an identifier.
  depth = 0
  for (let j = 0; j < literal.length; j++) {
    const ch = literal[j]
    if (ch === "'" || ch === '"') {
      const end = skipString(literal, j)
      const key = literal.slice(j + 1, end - 1)
      if (depth === 0 && literal[end] === ':') {
        const rest = literal.slice(end + 1)
        const id = rest.match(/^\s*([A-Za-z_$][\w$]*)/)
        if (id) pairs.push([key, id[1]])
      }
      j = end - 1
      continue
    }
    if (ch === '{' || ch === '(' || ch === '[') depth++
    else if (ch === '}' || ch === ')' || ch === ']') depth--
  }
  return pairs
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

for (const file of SCAN.flatMap((d) => walk(join(ROOT, d)))) {
  const src = readFileSync(file, 'utf8')
  if (!src.includes('registerLaneCatalogs(')) continue
  const literal = registrationLiteral(src)
  if (!literal) continue
  const imports = importsOf(src)
  for (const [tag, id] of entriesOf(literal)) {
    const spec = imports.get(id)
    const where = relative(ROOT, file)
    if (!laneFiles.has(tag)) findings.push({ kind: 'unknown-tag', where, tag })
    if (spec) {
      const moduleName = spec
        .split('/')
        .pop()
        ?.replace(/\.(tsx?|mts|cts)$/, '')
      if (moduleName && moduleName !== tag) {
        findings.push({ kind: 'mismatched-map', where, tag, module: spec })
      }
    }
    const seen = byTag.get(tag) ?? []
    seen.push({ where, from: spec ? resolveSpecifier(spec, file) : 'inline' })
    byTag.set(tag, seen)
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
  console.log(JSON.stringify({ findings, tags: byTag.size }, null, 2))
} else if (findings.length === 0) {
  console.log(`lane registrations: ${byTag.size} tags, no findings`)
} else {
  for (const f of findings) {
    if (f.kind === 'duplicate-tag')
      console.log(`duplicate-tag ${f.tag}: ${f.sources.join(' vs ')} (${f.files.join(', ')})`)
    else if (f.kind === 'unknown-tag') console.log(`unknown-tag ${f.tag} in ${f.where}`)
    else console.log(`mismatched-map ${f.tag} in ${f.where}: registers ${f.module}`)
  }
  console.log(`\n${findings.length} finding(s) across ${byTag.size} tags`)
  process.exitCode = 1
}
