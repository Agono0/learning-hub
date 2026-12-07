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
import { analyze } from './check-export-ambiguity.mjs'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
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

/** The export targets a package's `exports` map gives for a subpath, exact keys first, then patterns. */
function exportTargets(exportsMap, key) {
  const pick = (v) => (typeof v === 'string' ? v : (v?.types ?? v?.default ?? null))
  if (exportsMap[key] !== undefined) {
    const t = pick(exportsMap[key])
    return t ? [t] : []
  }
  const targets = []
  for (const [pattern, value] of Object.entries(exportsMap)) {
    const star = pattern.indexOf('*')
    if (star < 0) continue
    const prefix = pattern.slice(0, star)
    const suffix = pattern.slice(star + 1)
    if (key.length < prefix.length + suffix.length) continue
    if (!key.startsWith(prefix) || !key.endsWith(suffix)) continue
    const captured = key.slice(prefix.length, key.length - suffix.length)
    const t = pick(value)
    if (t) targets.push(t.replace('*', captured))
  }
  return targets
}

/**
 * The module file a `@learning-hub/<pkg>/<subpath>` import reaches, read through the package's own
 * `exports` map (for example `./*` -> `./src/*.ts`). A directory module resolves to its `index.ts`.
 * Null when the map cannot reach a file: the caller then counts the import as not checked.
 */
export function subpathFile(spec, barrels) {
  const parts = spec.split('/')
  if (parts.length < 3) return null
  const barrel = barrels.get(parts.slice(0, 2).join('/'))
  if (!barrel) return null
  const pkgDir = dirname(dirname(barrel))
  const manifest = join(pkgDir, 'package.json')
  if (!existsSync(manifest)) return null
  const exportsMap = JSON.parse(readFileSync(manifest, 'utf8')).exports ?? {}
  for (const target of exportTargets(exportsMap, `./${parts.slice(2).join('/')}`)) {
    const candidates = [join(pkgDir, target)]
    if (target.endsWith('.ts')) candidates.push(join(pkgDir, target.slice(0, -3), 'index.ts'))
    const found = candidates.find((p) => existsSync(p) && statSync(p).isFile())
    if (found) return found
  }
  return null
}

/**
 * Every named import (and re-export) from a workspace barrel that names something the barrel does
 * not export. A subpath import (`@learning-hub/<pkg>/<subpath>`) is checked against the module
 * file its package's `exports` map reaches. `subpaths` counts every such import, `subpathsChecked`
 * the ones whose file was found; the rest are printed as not checked.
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
  let subpathsChecked = 0
  const moduleEntries = new Map()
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
    // Collect references first so every import shape uses the same resolution and verdict path.
    const references = []
    const namespaceBindings = new Map()
    const importSpecifier = (node) => {
      while (node && (ts.isAwaitExpression(node) || ts.isParenthesizedExpression(node)))
        node = node.expression
      return node &&
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        node.arguments.length === 1 &&
        ts.isStringLiteral(node.arguments[0])
        ? node.arguments[0].text
        : null
    }
    const addBindings = (spec, bindings) => {
      for (const el of bindings.elements) {
        if (ts.isOmittedExpression(el) || el.dotDotDotToken) continue
        const name = el.propertyName ?? el.name
        if (ts.isIdentifier(name) || ts.isStringLiteral(name))
          references.push({ spec, imported: name.text, node: name })
      }
    }
    const collect = (node) => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const bindings = node.importClause?.namedBindings
        if (bindings && ts.isNamedImports(bindings))
          addBindings(node.moduleSpecifier.text, bindings)
        if (bindings && ts.isNamespaceImport(bindings))
          namespaceBindings.set(bindings.name, node.moduleSpecifier.text)
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        node.exportClause &&
        ts.isNamedExports(node.exportClause)
      ) {
        addBindings(node.moduleSpecifier.text, node.exportClause)
      } else if (ts.isVariableDeclaration(node) && node.initializer) {
        const spec = importSpecifier(node.initializer)
        if (spec && ts.isObjectBindingPattern(node.name)) addBindings(spec, node.name)
        if (spec && ts.isIdentifier(node.name)) namespaceBindings.set(node.name, spec)
      } else if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument) &&
        ts.isStringLiteral(node.argument.literal) &&
        node.qualifier
      ) {
        let name = node.qualifier
        while (ts.isQualifiedName(name)) name = name.left
        references.push({ spec: node.argument.literal.text, imported: name.text, node: name })
      }
      ts.forEachChild(node, collect)
    }
    collect(sf)
    if (namespaceBindings.size) {
      // Bind only this source file. No package graph or library is loaded. Symbol identity avoids
      // false positives when a local parameter shadows an imported namespace in a nested scope.
      const host = {
        getSourceFile: (name) => (name === file ? sf : undefined),
        getDefaultLibFileName: () => '',
        writeFile: () => {},
        getCurrentDirectory: () => root,
        getDirectories: () => [],
        fileExists: (name) => name === file,
        readFile: () => undefined,
        getCanonicalFileName: (name) => name,
        useCaseSensitiveFileNames: () => true,
        getNewLine: () => '\n',
      }
      const checker = ts
        .createProgram([file], { noResolve: true, noLib: true }, host)
        .getTypeChecker()
      const namespaces = new Map(
        [...namespaceBindings].map(([node, spec]) => [checker.getSymbolAtLocation(node), spec]),
      )
      const members = (node) => {
        if (
          ts.isPropertyAccessExpression(node) ||
          ts.isElementAccessExpression(node) ||
          ts.isQualifiedName(node)
        ) {
          const object = ts.isQualifiedName(node) ? node.left : node.expression
          if (ts.isIdentifier(object)) {
            const spec = namespaces.get(checker.getSymbolAtLocation(object))
            const name = ts.isQualifiedName(node)
              ? node.right
              : ts.isPropertyAccessExpression(node)
                ? node.name
                : node.argumentExpression
            if (
              spec &&
              name &&
              ((ts.isIdentifier(name) && !ts.isElementAccessExpression(node)) ||
                ts.isStringLiteral(name))
            )
              references.push({ spec, imported: name.text, node: name })
          }
        }
        ts.forEachChild(node, members)
      }
      members(sf)
    }
    const countedImports = new Set()
    for (const { spec, imported, node } of references) {
      let declaration = node
      while (
        declaration.parent &&
        !ts.isSourceFile(declaration.parent) &&
        !ts.isBlock(declaration.parent)
      )
        declaration = declaration.parent
      const firstInDeclaration = !countedImports.has(declaration)
      countedImports.add(declaration)
      let entry
      if (spec.startsWith('@learning-hub/') && spec !== spec.split('/').slice(0, 2).join('/')) {
        if (firstInDeclaration) subpaths++
        const target = subpathFile(spec, barrels)
        if (!target) continue
        if (!moduleEntries.has(target)) moduleEntries.set(target, barrelNames(target))
        entry = moduleEntries.get(target)
        if (firstInDeclaration) subpathsChecked++
      } else {
        entry = exportsByBarrel.get(spec)
        if (!entry) continue
      }
      if (firstInDeclaration) imports++
      names++
      if (entry.names.has(imported) || entry.unfollowed > 0) continue
      const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart())
      missing.push({
        file: relative(root, file),
        line: line + 1,
        column: character + 1,
        from: spec,
        name: imported,
      })
    }
  }
  return { missing, imports, names, subpaths, subpathsChecked, unfollowed }
}

function main() {
  const rootArg = process.argv.find((a) => a.startsWith('--root='))
  const root = rootArg
    ? resolvePath(rootArg.slice('--root='.length))
    : dirname(dirname(fileURLToPath(import.meta.url)))
  const files = [...walk(join(root, 'apps')), ...walk(join(root, 'packages'))]
  const barrels = workspaceBarrels(root)
  const { missing, imports, names, subpaths, subpathsChecked, unfollowed } = checkImports(
    files,
    barrels,
    { root },
  )
  for (const m of missing) {
    console.error(
      `error: ${m.file}:${m.line}:${m.column} imports ${m.name} from ${m.from}, which does not export it`,
    )
  }
  const summary =
    `${names} names in ${imports} barrel imports across ${files.length} files, ` +
    `${barrels.size} barrels; ${subpathsChecked} of ${subpaths} subpath imports checked ` +
    `(the rest are not resolvable through the package's exports map), ` +
    `${unfollowed} star sources not followed`
  if (missing.length > 0) {
    console.error(`barrel imports: ${missing.length} missing of ${summary}`)
    process.exit(1)
  }
  console.log(`barrel imports: 0 missing of ${summary}`)
}

if (process.argv[1] && resolvePath(process.argv[1]) === resolvePath(fileURLToPath(import.meta.url)))
  main()
