/**
 * Barrel-import guard: every name a file imports from a workspace package must be a name that
 * package's barrel actually exports.
 * Run via `npm run check:barrel-imports`.
 *
 * Why it exists: on 2026-12-03 main was unbuildable for about 35 minutes and every gate we had was
 * green. `apps/web/src/components/reading/ReaderBook.tsx` imported `imageOnlyNotice` from
 * `@learning-hub/core`; the symbol is declared in `packages/core/src/reading/epub-fixed.ts` and that
 * module was the one reading module the barrel did not re-export. Nothing looked: no compiler on
 * these boxes finishes `apps/web`, CI was disabled, and no static check asked whether a name imported
 * from a barrel exists. The `check:duplicate-exports` guard covers a single file's own declarations,
 * `check:export-ambiguity` covers a barrel exporting one name from two modules, and neither covers
 * this: a name that reaches the importer and does not exist.
 *
 * It parses with the TypeScript parser and builds no program, so it runs in seconds and needs no
 * build of the packages it reads.
 *
 * Honest by construction, in the safe direction: a name that could come from a star export the
 * checker cannot follow (a package specifier, a path alias) is counted as RESOLVED and reported as
 * "not followed", because a gate that guesses "missing" on a name it cannot see would be turned off
 * within a day. The count is printed on every run, pass or fail, so a green run still says what it
 * looked at and what it could not.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve as resolvePath } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { analyze } from './check-export-ambiguity.mjs'

/** A file that mentions a workspace package is the only one worth parsing for its imports. */
const WORKSPACE_MENTION = /@learning-hub\/[a-z0-9-]+/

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

/**
 * Every workspace package that has a barrel (`src/index.ts`), as name -> barrel path.
 * Read from each workspace's own package.json rather than assumed from the folder name.
 */
export function workspaceBarrels(root) {
  const barrels = new Map()
  for (const group of ['packages', 'apps']) {
    const dir = join(root, group)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) {
      const manifest = join(dir, name, 'package.json')
      const barrel = join(dir, name, 'src', 'index.ts')
      if (!existsSync(manifest) || !existsSync(barrel)) continue
      const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
      if (typeof pkg.name === 'string') barrels.set(pkg.name, barrel)
    }
  }
  return barrels
}

/**
 * The names a barrel exports, plus how many star sources it could not follow. `unfollowed > 0`
 * means a name missing from `names` may still exist at runtime, so the caller must not call it
 * missing on that basis alone.
 */
export function barrelNames(barrel) {
  const { origins, unresolved } = analyze(barrel)
  return { names: new Set(origins.keys()), unfollowed: unresolved.length }
}

/**
 * The file a `@learning-hub/<pkg>/<subpath>` import names, through the package's own `exports` map,
 * or `undefined` when the package does not expose it. A subpath import has the same failure mode as
 * a barrel import - a name that reaches the importer and does not exist - so the same question is
 * asked of the module it resolves to. Before this, every subpath import was counted and skipped,
 * which after the route-barrel codemod was 6,505 imports the guard did not look at.
 */
export function resolveSubpath(pkgDir, subpath) {
  const manifestPath = join(pkgDir, 'package.json')
  if (!existsSync(manifestPath)) return undefined
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const map = manifest.exports && typeof manifest.exports === 'object' ? manifest.exports : {}
  const want = `./${subpath}`
  const target = (value) => {
    if (typeof value === 'string') return value
    if (value && typeof value === 'object') {
      for (const key of ['import', 'module', 'default', 'require', 'types'])
        if (typeof value[key] === 'string') return value[key]
    }
    return undefined
  }
  for (const key of Object.keys(map).sort((a, b) => b.length - a.length)) {
    const value = target(map[key])
    if (!value) continue
    if (key === want) {
      const file = join(pkgDir, value)
      if (existsSync(file)) return file
      continue
    }
    if (!key.includes('*')) continue
    const [prefix, suffix] = key.split('*')
    if (!want.startsWith(prefix) || !want.endsWith(suffix ?? '')) continue
    const star = want.slice(prefix.length, want.length - (suffix ?? '').length)
    const file = join(pkgDir, value.replace('*', star))
    if (existsSync(file)) return file
  }
  // A package with no `exports` map still ships its sources at the same place; the fallback keeps the
  // guard useful in a tree whose manifest has not been written yet.
  for (const candidate of [`src/${subpath}.ts`, `src/${subpath}.tsx`, `src/${subpath}/index.ts`]) {
    const file = join(pkgDir, candidate)
    if (existsSync(file)) return file
  }
  return undefined
}

/**
 * Every named import (and re-export) from a workspace barrel, or from the module a subpath import
 * names, that names something that module does not export. `subpaths` counts the imports whose
 * subpath could not be resolved to a file, which are the ones this check still cannot judge.
 */
export function checkImports(files, barrels, { root = process.cwd() } = {}) {
  const exportsByBarrel = new Map()
  let unfollowed = 0
  for (const [name, barrel] of barrels) {
    const entry = barrelNames(barrel)
    exportsByBarrel.set(name, entry)
    unfollowed += entry.unfollowed
  }
  const missing = []
  let imports = 0
  let names = 0
  let subpaths = 0
  let subpathChecked = 0
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    if (!WORKSPACE_MENTION.test(source)) continue
    const sf = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    )
    for (const stmt of sf.statements) {
      let spec = null
      let bindings = null
      if (ts.isImportDeclaration(stmt) && stmt.importClause?.namedBindings) {
        if (!ts.isStringLiteral(stmt.moduleSpecifier)) continue
        spec = stmt.moduleSpecifier.text
        if (ts.isNamedImports(stmt.importClause.namedBindings))
          bindings = stmt.importClause.namedBindings
      } else if (
        ts.isExportDeclaration(stmt) &&
        stmt.moduleSpecifier &&
        ts.isStringLiteral(stmt.moduleSpecifier)
      ) {
        if (stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
          spec = stmt.moduleSpecifier.text
          bindings = stmt.exportClause
        }
      }
      if (!spec || !bindings) continue
      let entry = exportsByBarrel.get(spec)
      if (spec.startsWith('@learning-hub/')) {
        const parts = spec.split('/')
        if (parts.length > 2) {
          const pkgName = parts.slice(0, 2).join('/')
          const barrel = barrels.get(pkgName)
          const pkgDir = barrel ? dirname(dirname(barrel)) : undefined
          const file = pkgDir ? resolveSubpath(pkgDir, parts.slice(2).join('/')) : undefined
          if (!file) {
            subpaths++
            continue
          }
          entry = exportsByBarrel.get(file)
          if (!entry) {
            entry = barrelNames(file)
            exportsByBarrel.set(file, entry)
            unfollowed += entry.unfollowed
          }
          subpathChecked++
        }
      }
      if (!entry) continue
      imports++
      for (const el of bindings.elements) {
        const imported = (el.propertyName ?? el.name).text
        names++
        if (entry.names.has(imported)) continue
        if (entry.unfollowed > 0) continue
        const { line, character } = sf.getLineAndCharacterOfPosition(el.getStart())
        missing.push({
          file: relative(root, file),
          line: line + 1,
          column: character + 1,
          from: spec,
          name: imported,
        })
      }
    }
  }
  return { missing, imports, names, subpaths, subpathChecked, unfollowed }
}

function main() {
  const rootArg = process.argv.find((a) => a.startsWith('--root='))
  const root = rootArg
    ? resolvePath(rootArg.slice('--root='.length))
    : dirname(dirname(fileURLToPath(import.meta.url)))
  const files = [...walk(join(root, 'apps')), ...walk(join(root, 'packages'))]
  const barrels = workspaceBarrels(root)
  const { missing, imports, names, subpaths, subpathChecked, unfollowed } = checkImports(files, barrels, {
    root,
  })
  for (const m of missing) {
    console.error(
      `error: ${m.file}:${m.line}:${m.column} imports ${m.name} from ${m.from}, which does not export it`,
    )
  }
  const summary =
    `${names} names in ${imports} barrel imports across ${files.length} files, ` +
    `${barrels.size} barrels; ${subpathChecked} subpath imports checked, ` +
    `${subpaths} subpath imports not resolved, ` +
    `${unfollowed} star sources not followed`
  if (missing.length > 0) {
    console.error(`barrel imports: ${missing.length} missing of ${summary}`)
    process.exit(1)
  }
  console.log(`barrel imports: 0 missing of ${summary}`)
}

if (process.argv[1] && resolvePath(process.argv[1]) === resolvePath(fileURLToPath(import.meta.url)))
  main()
