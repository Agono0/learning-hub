/**
 * Star-export ambiguity guard for barrel modules.
 * Run via `npm run check:export-ambiguity`.
 *
 * Fails (exit 1) when one module re-exports the same name from two different
 * modules through `export *` chains. That is TypeScript's TS2308: "Module
 * './x' has already exported a member named 'Y'. Consider explicitly
 * re-exporting to resolve the ambiguity." It is a typecheck error, so it
 * reddens a whole workspace, and until now nothing could see it without a
 * compiler that can finish.
 *
 * What counts, and what does not, follows TypeScript:
 *
 *  - two `export *` sources that bring the same name from two different
 *    declaring modules: error, naming both sources;
 *  - two `export *` sources that bring the same name from the SAME declaring
 *    module (one barrel re-exporting another barrel that re-exports the
 *    original): fine, it is one symbol;
 *  - a local declaration, or `export { x } from './y'`, in the barrel: fine,
 *    that is the explicit re-export TypeScript asks for, and it wins over the
 *    star sources;
 *  - `export * as ns from './y'`: fine, it exports one namespace name.
 *
 * The check is static. It parses with the TypeScript parser (no typecheck, no
 * program build), so it runs in seconds on a box where `tsc` is killed at
 * 2 GB, and it needs no build of the packages it reads.
 *
 * Why it exists: on 2026-12-03 at 01:30 EET CI's last run before it was
 * switched off failed on exactly this, ten names in the core barrels. The
 * duplicate-declaration check (`check:duplicate-exports`) covers a single
 * file's own declarations and says so: a name re-exported from two modules is a
 * module-graph question, not a duplicate declaration. This is that question.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve as resolvePath } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts']

/** A module can only be ambiguous with two or more star exports, so this prefilter is exact. */
const STAR = /export\s*\*\s*from\s*['"]([^'"]+)['"]/g

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (
      name === 'node_modules' ||
      name === '.next' ||
      name === '.next-tauri' ||
      name === 'dist' ||
      name === 'build' ||
      name === '.turbo'
    )
      continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.(ts|tsx|mts|cts)$/.test(name) && !name.endsWith('.d.ts')) out.push(full)
  }
  return out
}

/** Every name a binding pattern introduces (`const { a, b: { c } } = ...`). */
function bindingNames(node, out) {
  if (ts.isIdentifier(node)) out.add(node.text)
  else if (ts.isObjectBindingPattern(node) || ts.isArrayBindingPattern(node)) {
    for (const el of node.elements) {
      if (ts.isBindingElement(el)) bindingNames(el.name, out)
    }
  }
}

/**
 * What one module exports on its own terms: its local names, its explicit
 * re-exports, and the module specifiers it star-exports.
 */
export function moduleInfo(source, fileName = 'module.ts') {
  const scriptKind = fileName.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, scriptKind)
  const locals = new Set()
  const named = []
  const stars = []
  // `export { X }` with no `from` re-exports whatever X is in this module: a local declaration, or a
  // name it imported. Resolving the second case through the import is what keeps `export type { X }`
  // after `import type { X } from './y'` pointing at './y' rather than at this file.
  const imports = new Map()
  for (const stmt of sf.statements) {
    if (!ts.isImportDeclaration(stmt) || !stmt.importClause || !stmt.moduleSpecifier) continue
    const from = ts.isStringLiteral(stmt.moduleSpecifier) ? stmt.moduleSpecifier.text : null
    if (!from) continue
    const bindings = stmt.importClause.namedBindings
    if (bindings && ts.isNamedImports(bindings)) {
      for (const el of bindings.elements)
        imports.set(el.name.text, { from, imported: (el.propertyName ?? el.name).text })
    }
  }
  for (const stmt of sf.statements) {
    if (ts.isExportDeclaration(stmt)) {
      const spec =
        stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier)
          ? stmt.moduleSpecifier.text
          : null
      if (!stmt.exportClause) {
        if (spec) stars.push(spec)
        continue
      }
      if (ts.isNamespaceExport(stmt.exportClause)) {
        locals.add(stmt.exportClause.name.text)
        continue
      }
      if (ts.isNamedExports(stmt.exportClause)) {
        for (const el of stmt.exportClause.elements) {
          const exported = el.name.text
          if (spec)
            named.push({ exported, from: spec, imported: (el.propertyName ?? el.name).text })
          else if (imports.has(exported)) named.push({ exported, ...imports.get(exported) })
          else locals.add(exported)
        }
      }
      continue
    }
    if (ts.isExportAssignment(stmt)) {
      locals.add('default')
      continue
    }
    const modifiers = ts.canHaveModifiers(stmt) ? ts.getModifiers(stmt) : undefined
    if (!modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) bindingNames(decl.name, locals)
    } else if (stmt.name && ts.isIdentifier(stmt.name)) {
      locals.add(stmt.name.text)
    }
  }
  return { locals, named, stars }
}

/** The file a relative specifier names, trying the extensions and index files Node and TS both use. */
export function resolveSpecifier(fromFile, spec) {
  if (!spec.startsWith('.')) return null
  const base = resolvePath(dirname(fromFile), spec)
  const candidates = [
    base,
    ...EXTENSIONS.map((e) => base + e),
    ...EXTENSIONS.map((e) => join(base, `index${e}`)),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

/**
 * Every name a module exports, mapped to the module that DECLARES it, plus the
 * ambiguities found on the way and the star sources it could not resolve.
 *
 * Tracking the declaring module rather than the re-exporting one is what keeps
 * two barrels over the same original symbol from being reported: TypeScript
 * resolves that to one symbol and does not complain.
 */
export function analyze(file, cache = new Map(), stack = new Set()) {
  const cached = cache.get(file)
  if (cached) return cached
  if (stack.has(file)) return { origins: new Map(), ambiguities: [], unresolved: [] }
  stack.add(file)
  const info = moduleInfo(readFileSync(file, 'utf8'), file)
  const origins = new Map()
  for (const name of info.locals) origins.set(name, file)
  // An explicit re-export resolves a star collision: that is exactly what TypeScript's message asks
  // for ("Consider explicitly re-exporting to resolve the ambiguity"), so these names are settled.
  const explicit = new Set([...info.locals, ...info.named.map((re) => re.exported)])
  const ambiguities = []
  const unresolved = []
  for (const re of info.named) {
    const target = resolveSpecifier(file, re.from)
    if (!target) {
      unresolved.push({ spec: re.from, name: re.exported })
      if (!origins.has(re.exported)) origins.set(re.exported, file)
      continue
    }
    const inner = analyze(target, cache, stack)
    origins.set(re.exported, inner.origins.get(re.imported) ?? target)
  }
  for (const spec of info.stars) {
    const target = resolveSpecifier(file, spec)
    if (!target) {
      unresolved.push({ spec, name: null })
      continue
    }
    const inner = analyze(target, cache, stack)
    for (const [name, origin] of inner.origins) {
      if (name === 'default') continue
      if (explicit.has(name)) continue
      const seen = origins.get(name)
      if (seen === undefined) {
        origins.set(name, origin)
        continue
      }
      if (seen === origin) continue
      if (!ambiguities.some((a) => a.name === name))
        ambiguities.push({ name, origins: [seen, origin] })
    }
  }
  stack.delete(file)
  const result = { origins, ambiguities, unresolved }
  cache.set(file, result)
  return result
}

/**
 * Every ambiguity under a set of source roots. Only modules with two or more
 * star exports are analyzed, because no other module can carry one.
 */
export function findAmbiguities(files, { cache = new Map() } = {}) {
  const findings = []
  let barrels = 0
  const unresolved = new Set()
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    const starCount = [...source.matchAll(STAR)].length
    if (starCount < 2) continue
    barrels++
    const { ambiguities, unresolved: skipped } = analyze(file, cache)
    for (const s of skipped) unresolved.add(s.spec)
    for (const a of ambiguities) findings.push({ file, name: a.name, origins: a.origins })
  }
  return { findings, barrels, unresolved: [...unresolved] }
}

function main() {
  // `--root=<dir>` points the check at another tree, which is how it is proven against a commit that
  // a compiler already failed on.
  const rootArg = process.argv.find((a) => a.startsWith('--root='))
  const root = rootArg
    ? resolvePath(rootArg.slice('--root='.length))
    : dirname(dirname(fileURLToPath(import.meta.url)))
  const files = [...walk(join(root, 'apps')), ...walk(join(root, 'packages'))]
  const { findings, barrels, unresolved } = findAmbiguities(files)
  for (const f of findings) {
    const [a, b] = f.origins.map((o) => relative(root, o))
    console.error(`error: ${relative(root, f.file)} re-exports ${f.name} from both ${a} and ${b}`)
  }
  if (unresolved.length > 0) {
    console.error(
      `note: ${unresolved.length} star re-export(s) name a package rather than a file and were not resolved: ${unresolved
        .sort()
        .slice(0, 5)
        .join(', ')}${unresolved.length > 5 ? ', ...' : ''}`,
    )
  }
  if (findings.length > 0) {
    console.error(
      `export ambiguity: ${findings.length} in ${barrels} barrels (of ${files.length} files)`,
    )
    process.exit(1)
  }
  console.log(`export ambiguity: 0 in ${barrels} barrels (of ${files.length} files)`)
}

if (process.argv[1] && resolvePath(process.argv[1]) === resolvePath(fileURLToPath(import.meta.url)))
  main()
