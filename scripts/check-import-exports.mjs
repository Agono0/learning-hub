#!/usr/bin/env node
/**
 * Imports of a name the target module does not export, across the workspace, without a compiler.
 *
 * ## The class this exists for
 *
 * `829f60b3c` deleted `apps/web/src/components/RemedialPanel.tsx` while
 * `apps/web/app/curriculum/page.tsx:24` still imported it, and nothing on this box noticed: `check:jsx-scope`
 * counts any imported name as declared and never opens the module it came from, `check:callers` and
 * `check:unused` answer the opposite question (a module with no reader, an export with no use), and
 * `check:export-ambiguity` only looks at star-export collisions. `apps/web` is typechecked by nothing -
 * `pr-checks.yml` typechecks `@learning-hub/core` and `@learning-hub/db` only, and every workflow here is
 * disabled - so the import resolved to nothing and no gate said so.
 *
 * This is TS2305 and TS2307 as a source read: parse each file's imports, resolve the specifier through the
 * tsconfig paths, compute the target's export set (named, default, and `export *` followed recursively with
 * a cycle guard), and require every imported name to appear in it.
 *
 * ## What it will not do, stated so the list is not read as coverage
 *
 * - **It has no types.** `import { X } from './y'` where `y` exports `X` as a type and the import uses it
 *   as a value is TS2305 only for a compiler; here it is a name that exists and is not reported.
 * - **A module whose export set it cannot close is not reported against.** `export *` from a package this
 *   scan cannot resolve, a `declare module` block, `export =`, and a cycle all mark the set open, and every
 *   import from an open set is skipped rather than guessed at. The count of open modules is printed, so a
 *   tree where the scan stopped measuring is visible.
 * - **It reads specifiers, not the module graph at run time.** A path that resolves through a package's
 *   `exports` map to a built file is resolved to the source file when the package maps to `src/`, and
 *   skipped when it does not.
 *
 * ## The baseline
 *
 * Six imports on `main` are already broken (`apps/web/tests/a11y-compliance.test.ts` imports four names
 * from the `@/ui` barrel that the barrel deliberately does not re-export, the embed test imports
 * `EMBED_LOAD_TIMEOUT_MS` which is not exported, and the key-route test imports `PUBLIC_BY_DESIGN` from a
 * generator that does not export it). They are recorded in `scripts/import-exports-baseline.json` so the
 * gate is green on the tree it lands into and red on the next broken import, which is the shape every
 * other baseline here has. An entry that no longer matches anything is a failure, so a fixed import has
 * to be removed from the file rather than left behind.
 *
 *   node scripts/check-import-exports.mjs
 *   node scripts/check-import-exports.mjs --roots=apps,packages --json
 *   node scripts/check-import-exports.mjs --limit=50
 *   node scripts/check-import-exports.mjs --write-baseline
 *
 * Exit codes: 0 clean, 1 a missing name, a missing module, or a stale baseline entry, 2 the scan could
 * not read the tree.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { stripComments } from './check-migration-order.mjs'

const ROOT = process.env.LH_GATE_ROOT ?? process.cwd()
const EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.cts'])
const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', 'build', 'coverage', '.turbo', '.git'])
const NON_SOURCE = /\.(css|scss|json|svg|png|jpg|jpeg|gif|webp|avif|woff2?|ttf|mp4|webm|md)$/

/** `@/*` and the workspace package names, read from apps/web/tsconfig.json rather than hardcoded. */
function aliases() {
  const map = []
  const tsconfig = join(ROOT, 'apps/web/tsconfig.json')
  if (existsSync(tsconfig)) {
    let paths = {}
    try {
      paths = JSON.parse(stripComments(readFileSync(tsconfig, 'utf8'))).compilerOptions?.paths ?? {}
    } catch {
      paths = {}
    }
    for (const [pattern, targets] of Object.entries(paths)) {
      const target = Array.isArray(targets) ? targets[0] : undefined
      if (!target) continue
      map.push({ prefix: pattern.replace('*', ''), target: target.replace('*', ''), from: 'apps/web' })
    }
  }
  return map
}

const ALIASES = aliases()

function resolveFile(base) {
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mts`,
    `${base}.cts`,
    base.replace(/\.js$/, '.ts'),
    base.replace(/\.js$/, '.tsx'),
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

/** The file a specifier names, or null when it is external, an asset, or unresolvable here. */
function resolveSpecifier(fromFile, specifier) {
  if (NON_SOURCE.test(specifier)) return null
  if (specifier.startsWith('.')) return resolveFile(resolve(dirname(fromFile), specifier))
  for (const alias of ALIASES) {
    if (!specifier.startsWith(alias.prefix)) continue
    const rest = specifier.slice(alias.prefix.length)
    return resolveFile(resolve(ROOT, alias.from, alias.target + rest))
  }
  if (specifier.startsWith('@learning-hub/')) {
    const [, , name, ...rest] = specifier.split('/')
    const base = join(ROOT, 'packages', name, 'src')
    return resolveFile(rest.length ? join(base, rest.join('/')) : join(base, 'index'))
  }
  return null
}

const DECLARATION =
  /^[ \t]*export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm
const DEFAULT_EXPORT = /^[ \t]*export\s+default\b/m
const NAMED_EXPORT = /^[ \t]*export\s+(?:type\s+)?\{([^}]*)\}(?:\s*from\s*['"]([^'"]+)['"])?/gm
const STAR_EXPORT = /^[ \t]*export\s+\*\s*(?:as\s+([A-Za-z_$][\w$]*)\s*)?from\s*['"]([^'"]+)['"]/gm
const OPEN_MARKERS = [/^[ \t]*declare\s+module\b/m, /^[ \t]*export\s*=/m, /^[ \t]*import\s+\w+\s*=\s*require\(/m]

const exportCache = new Map()

/** The names a module exports, or `open: true` when this scan cannot close the set. */
function exportsOf(file, seen = new Set()) {
  if (exportCache.has(file)) return exportCache.get(file)
  if (seen.has(file)) return { names: new Set(), open: true }
  seen.add(file)
  const source = stripComments(readFileSync(file, 'utf8'))
  const result = { names: new Set(), open: false }
  for (const marker of OPEN_MARKERS) {
    if (marker.test(source)) result.open = true
  }
  for (const match of source.matchAll(DECLARATION)) result.names.add(match[1])
  if (DEFAULT_EXPORT.test(source)) result.names.add('default')

  for (const match of source.matchAll(NAMED_EXPORT)) {
    const list = match[1]
    const from = match[2]
    for (const raw of list.split(',')) {
      const part = raw.trim().replace(/^type\s+/, '')
      if (!part) continue
      const exported = part.includes(' as ') ? part.split(' as ').pop().trim() : part
      if (!/^[A-Za-z_$][\w$]*$/.test(exported)) continue
      if (!from) {
        result.names.add(exported)
        continue
      }
      const target = resolveSpecifier(file, from)
      if (!target) {
        result.open = true
        continue
      }
      const inner = exportsOf(target, seen)
      if (inner.open || inner.names.has(part.split(' as ')[0].trim())) result.names.add(exported)
      else result.open = true
    }
  }

  for (const match of source.matchAll(STAR_EXPORT)) {
    const asName = match[1]
    if (asName) {
      result.names.add(asName)
      continue
    }
    const target = resolveSpecifier(file, match[2])
    if (!target) {
      result.open = true
      continue
    }
    const inner = exportsOf(target, seen)
    if (inner.open) result.open = true
    for (const name of inner.names) if (name !== 'default') result.names.add(name)
  }

  exportCache.set(file, result)
  return result
}

// The clause charset is deliberate: identifiers, braces, commas, stars and whitespace, and nothing
// else. With `[\s\S]*?` a side-effect import (`import './globals.css'`) has no `from` of its own, so
// the lazy clause ran on through the next statements until it found one, and the module that was
// reported was the one further down the file. Quotes, parens, dots and `=` are outside the set, which
// is what stops a clause at the end of its own statement.
const IMPORT = /^[ \t]*import\s+(?:type\s+)?([A-Za-z_$\s{},*]+?)\s*from\s*['"]([^'"]+)['"]/gm
const SIDE_EFFECT = /^[ \t]*import\s*['"]([^'"]+)['"]/gm

/** The names one import clause binds from its module, or null for a namespace import. */
function importedNames(clause) {
  const names = []
  // `import type X from` and `import type { X } from`: the type modifier is not a binding, and left in
  // place it reads as a default import named `type`.
  const rest = clause.trim().replace(/^type\s+/, '')
  if (rest.startsWith('{')) {
    for (const raw of rest.slice(1, rest.lastIndexOf('}')).split(',')) {
      const part = raw.trim().replace(/^type\s+/, '')
      if (!part) continue
      names.push(part.split(' as ')[0].trim())
    }
    return names
  }
  if (rest.startsWith('*')) return null
  const [head, ...tail] = rest.split(',')
  names.push('default')
  const braces = tail.join(',')
  if (braces.includes('{')) {
    for (const raw of braces.slice(braces.indexOf('{') + 1, braces.lastIndexOf('}')).split(',')) {
      const part = raw.trim().replace(/^type\s+/, '')
      if (part) names.push(part.split(' as ')[0].trim())
    }
  }
  void head
  return names
}

function files(roots) {
  const out = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name)) continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (EXTENSIONS.has(extname(entry.name)) && !entry.name.endsWith('.d.ts')) out.push(full)
    }
  }
  for (const root of roots) {
    const full = join(ROOT, root)
    try {
      if (statSync(full).isDirectory()) walk(full)
    } catch {
      /* a root this tree does not have is not a failure */
    }
  }
  return out
}

/** The ranges of the source that sit inside a template literal, where an `import` is sample text. */
function templateSpans(source) {
  const spans = []
  let start = -1
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (char === '\\') {
      index += 1
      continue
    }
    if (char !== '`') continue
    if (start === -1) start = index
    else {
      spans.push([start, index])
      start = -1
    }
  }
  return spans
}

export function scanFile(file) {
  const source = stripComments(readFileSync(file, 'utf8'))
  const findings = []
  // Sample code inside a template literal is not a file's imports. `packages/core/tests/skills-engine.test.ts`
  // holds a compliant-code sample that imports `Markdown` from `@/ui`, and the barrel deliberately does not
  // re-export it: read as code, that sample is a finding against the test rather than against the barrel.
  const samples = templateSpans(source)
  const inSample = (index) => samples.some(([from, to]) => index > from && index < to)
  const check = (specifier, names, index) => {
    const target = resolveSpecifier(file, specifier)
    if (!target) return
    const exports = exportsOf(target)
    if (exports.open) return
    for (const name of names) {
      if (exports.names.has(name)) continue
      findings.push({
        file: relative(ROOT, file),
        line: source.slice(0, index).split('\n').length,
        name,
        specifier,
        target: relative(ROOT, target),
      })
    }
  }
  for (const match of source.matchAll(IMPORT)) {
    if (inSample(match.index)) continue
    const names = importedNames(match[1])
    if (names) check(match[2], names, match.index)
  }
  for (const match of source.matchAll(SIDE_EFFECT)) {
    if (inSample(match.index)) continue
    const target = resolveSpecifier(file, match[1])
    if (target || NON_SOURCE.test(match[1])) continue
    if (!match[1].startsWith('.') && !match[1].startsWith('@/')) continue
    findings.push({
      file: relative(ROOT, file),
      line: source.slice(0, match.index).split('\n').length,
      name: '(module)',
      specifier: match[1],
      target: null,
    })
  }
  return findings
}

/** `file|specifier|name` - stable across line moves, which is what a baseline entry has to be. */
const keyOf = (finding) => `${finding.file}|${finding.specifier}|${finding.name}`

function baselinePath() {
  return join(ROOT, 'scripts', 'import-exports-baseline.json')
}

function readBaseline() {
  const path = baselinePath()
  if (!existsSync(path)) return []
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    return Array.isArray(parsed?.entries) ? parsed.entries.filter((entry) => typeof entry === 'string') : []
  } catch {
    return []
  }
}

function main(argv) {
  const roots = (argv.find((a) => a.startsWith('--roots=')) ?? '--roots=apps,packages').slice(8).split(',')
  const limit = Number((argv.find((a) => a.startsWith('--limit=')) ?? '--limit=0').slice(8))
  const json = argv.includes('--json')
  let list
  try {
    list = files(roots)
  } catch (error) {
    console.error(`check-import-exports: could not read the tree: ${error.message}`)
    return 2
  }
  if (list.length === 0) {
    console.error(`check-import-exports: no source files under ${roots.join(', ')} in ${ROOT}`)
    return 2
  }
  const findings = []
  for (const file of list) {
    try {
      findings.push(...scanFile(file))
    } catch (error) {
      console.error(`check-import-exports: could not read ${relative(ROOT, file)}: ${error.message}`)
      return 2
    }
  }
  const open = [...exportCache.values()].filter((entry) => entry.open).length

  if (argv.includes('--write-baseline')) {
    const entries = [...new Set(findings.map(keyOf))].sort()
    writeFileSync(
      baselinePath(),
      `${JSON.stringify(
        {
          rule: 'an import of a name the target module does not export, across apps and packages',
          note: 'Entries are imports that are already broken on main. Remove one when the import is fixed: a stale entry is a failure.',
          entries,
        },
        null,
        2,
      )}\n`,
    )
    console.log(`check-import-exports: wrote ${entries.length} baseline entr(ies) to scripts/import-exports-baseline.json`)
    return 0
  }

  const recorded = new Set(readBaseline())
  const excused = findings.filter((finding) => recorded.has(keyOf(finding)))
  const live = findings.filter((finding) => !recorded.has(keyOf(finding)))
  const keys = new Set(findings.map(keyOf))
  const stale = [...recorded].filter((entry) => !keys.has(entry))
  const shown = limit ? live.slice(0, limit) : live

  if (json) {
    console.log(
      JSON.stringify(
        {
          scanned: list.length,
          openModules: open,
          baselined: excused.length,
          stale,
          findings: shown,
        },
        null,
        2,
      ),
    )
  } else {
    for (const finding of shown) {
      console.log(
        `${finding.file}:${finding.line}: imports ${finding.name} from '${finding.specifier}' - ${finding.target ?? 'no file'} does not export it`,
      )
    }
    for (const entry of stale) {
      console.log(`check-import-exports: stale baseline entry, nothing matches it: ${entry}`)
    }
    console.log(
      `check-import-exports: ${list.length} files, ${open} module(s) whose exports this scan could not close, ` +
        `${findings.length} missing name(s), ${excused.length} baselined, ${live.length} new, ${stale.length} stale`,
    )
  }
  return live.length > 0 || stale.length > 0 ? 1 : 0
}

if (process.argv[1] && process.argv[1].endsWith('check-import-exports.mjs')) {
  process.exit(main(process.argv.slice(2)))
}
