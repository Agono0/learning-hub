/**
 * Flattens the two workspace package barrels at the server-side route boundary.
 *
 * Why. `apps/web` route handlers reach `@learning-hub/db` and `@learning-hub/core` through the
 * package index, so every entry that touches either one pulls that package's whole exported surface
 * into its own module closure (see docs/BUILD-MEMORY-CEILING.md). The index is the accumulator, not
 * the modules behind it: a handler that needs one table and the client gets the schema, the client,
 * the migrations, every service and every repo. This rewrites the import specifier to the module
 * that declares the name and changes nothing else.
 *
 * How far it follows. Through barrels that hold nothing but imports and re-exports (a pure barrel
 * has no initialization to skip), and no further. A module that does real work at the top level is
 * kept as the target even when it re-exports the name from somewhere deeper.
 *
 * What it does NOT do, on purpose:
 *   - It never touches a name the package index declares itself, a namespace import, a default
 *     import, a bare side-effect import, a dynamic `import()`, an import with a comment inside its
 *     braces, or a name two modules genuinely declare. Those need the index or need a human, and the
 *     file is reported with its reason instead of being half-rewritten.
 *   - One exception, and it is the only shape change: `export * as x from './m'` is imported as
 *     `import * as x from '<m>'`, the same module object under the same name. It is counted
 *     separately so it can be reviewed as its own change, and `--no-namespace-aliases` turns it off.
 *   - It does not reorder or reformat anything else in the file. Run prettier after a --write.
 *
 *   node scripts/codemod-route-barrels.mjs                 # dry run, prints the report
 *   node scripts/codemod-route-barrels.mjs --write         # rewrite files
 *   node scripts/codemod-route-barrels.mjs --json          # machine-readable report on stdout
 *   node scripts/codemod-route-barrels.mjs --scope apps/web/src/server,apps/web/src/lib
 *   node scripts/codemod-route-barrels.mjs --scope apps/server/src/routes,apps/web/tests/helpers/principal.ts
 *
 * A --scope entry is a directory or a single file.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve as resolvePath } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const WRITE = process.argv.includes('--write')
const AS_JSON = process.argv.includes('--json')
const NAMESPACE_ALIASES = !process.argv.includes('--no-namespace-aliases')

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? (process.argv[i + 1] ?? fallback) : fallback
}

/** The two package indexes this codemod flattens. */
const PACKAGES = [
  { name: '@learning-hub/db', dir: join(ROOT, 'packages/db') },
  { name: '@learning-hub/core', dir: join(ROOT, 'packages/core') },
]
const BY_SPECIFIER = new Map(PACKAGES.map((p) => [p.name, p]))

/** Where route handlers and the server-side modules they reach live. */
const SCOPE = arg('scope', 'apps/web/src/server,apps/web/src/lib').split(',').filter(Boolean)
const SKIP_DIRS = new Set(['node_modules', '.next', '.next-tauri', 'dist', 'build', '.turbo'])

function* walk(dir) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const e of entries) {
    if (SKIP_DIRS.has(e.name)) continue
    const full = join(dir, e.name)
    if (e.isDirectory()) yield* walk(full)
    else if (/\.(ts|tsx|mts|cts)$/.test(e.name) && !e.name.endsWith('.d.ts')) yield full
  }
}

const parsed = new Map()
function sourceOf(file) {
  const hit = parsed.get(file)
  if (hit) return hit
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
  parsed.set(file, source)
  return source
}

/** `./x` from `fromDir` resolved to a real module file, or null. */
function resolveModule(fromDir, specifier) {
  const base = resolvePath(fromDir, specifier)
  const candidates = [
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mts`,
    `${base}.cts`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]
  for (const candidate of candidates) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {}
  }
  return null
}

/** The deep specifier for a module file inside a package: `@learning-hub/core/blocks/index`. */
function specifierFor(pkg, file) {
  const rel = relative(join(pkg.dir, 'src'), file).replace(/\.(ts|tsx|mts|cts)$/, '')
  return `${pkg.name}/${rel.split('\\').join('/')}`
}

/** The module file a deep specifier names, or null. */
function fileForSpecifier(pkg, spec) {
  if (!spec.startsWith(`${pkg.name}/`)) return null
  return resolveModule(join(pkg.dir, 'src'), `./${spec.slice(pkg.name.length + 1)}`)
}

const hasExportModifier = (stmt) =>
  (ts.getModifiers(stmt) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword)

function* bindingNames(node) {
  if (ts.isIdentifier(node)) yield node.text
  else if (ts.isObjectBindingPattern(node) || ts.isArrayBindingPattern(node)) {
    for (const el of node.elements) if (ts.isBindingElement(el)) yield* bindingNames(el.name)
  }
}

/** Does this statement declare `name` at the top level (and export it)? */
function declares(stmt, name) {
  if (!hasExportModifier(stmt)) return false
  if (ts.isVariableStatement(stmt)) {
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isIdentifier(decl.name)) {
        if (decl.name.text === name) return true
      } else for (const n of bindingNames(decl.name)) if (n === name) return true
    }
    return false
  }
  return Boolean(stmt.name && ts.isIdentifier(stmt.name) && stmt.name.text === name)
}

/** Every name a module exports, following its own re-exports. Cached: the graph is walked once. */
const exportsCache = new Map()
function exportsOf(file, seen = new Set()) {
  if (exportsCache.has(file)) return exportsCache.get(file)
  if (seen.has(file)) return new Set()
  seen.add(file)
  const source = sourceOf(file)
  const names = new Set()
  for (const stmt of source.statements) {
    if (ts.isExportDeclaration(stmt)) {
      if (!stmt.moduleSpecifier) {
        for (const el of stmt.exportClause?.elements ?? [])
          names.add((el.name ?? el.propertyName).text)
        continue
      }
      if (!ts.isStringLiteral(stmt.moduleSpecifier)) continue
      const target = resolveModule(dirname(file), stmt.moduleSpecifier.text)
      if (!target) continue
      const clause = stmt.exportClause
      if (!clause) for (const n of exportsOf(target, seen)) names.add(n)
      else if (ts.isNamespaceExport(clause)) names.add(clause.name.text)
      else if (ts.isNamedExports(clause)) for (const el of clause.elements) names.add(el.name.text)
      continue
    }
    if (!hasExportModifier(stmt)) continue
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (ts.isIdentifier(decl.name)) names.add(decl.name.text)
        else for (const n of bindingNames(decl.name)) names.add(n)
      }
    } else if (stmt.name && ts.isIdentifier(stmt.name)) names.add(stmt.name.text)
    if ((ts.getModifiers(stmt) ?? []).some((m) => m.kind === ts.SyntaxKind.DefaultKeyword))
      names.add('default')
  }
  if (seen.size === 1) exportsCache.set(file, names)
  return names
}

/** A barrel that holds nothing but imports and re-exports: skipping it skips no initialization. */
function isPureBarrel(file) {
  return sourceOf(file).statements.every(
    (s) => ts.isImportDeclaration(s) || ts.isExportDeclaration(s),
  )
}

/**
 * Where a name imported from the package index really lives: the module that declares it, reached
 * through pure barrels only. Returns null when the index does not export the name at all.
 */
function locate(pkg, name, file, seen = new Set()) {
  if (seen.has(file)) return null
  seen.add(file)
  // The package index is the barrel this codemod exists to remove, so it is skippable even though
  // it computes one exported value of its own; every other module has to be a pure barrel.
  const skippable = file === resolveModule(pkg.dir, './src/index') || isPureBarrel(file)
  const source = sourceOf(file)
  const candidates = []
  let namespaceTarget = null
  let declaredHere = false

  for (const stmt of source.statements) {
    if (ts.isExportDeclaration(stmt)) {
      if (!stmt.moduleSpecifier) {
        for (const el of stmt.exportClause?.elements ?? []) {
          if ((el.name ?? el.propertyName).text === name) declaredHere = true
        }
        continue
      }
      if (!ts.isStringLiteral(stmt.moduleSpecifier)) continue
      const target = resolveModule(dirname(file), stmt.moduleSpecifier.text)
      if (!target) continue
      const clause = stmt.exportClause
      if (!clause) {
        candidates.push(target)
      } else if (ts.isNamespaceExport(clause)) {
        if (clause.name.text === name) namespaceTarget = target
      } else if (ts.isNamedExports(clause)) {
        for (const el of clause.elements) {
          if (el.name.text !== name) continue
          // `export { a as b }`: only this module exports `b`, so it is the target.
          if (el.propertyName && el.propertyName.text !== name) declaredHere = true
          else candidates.push(target)
        }
      }
      continue
    }
    if (declares(stmt, name)) declaredHere = true
  }

  if (declaredHere) return { spec: specifierFor(pkg, file), kind: 'declared' }

  if (namespaceTarget) {
    // `export * as x from './m'` in a pure barrel: the leaf module, imported as a namespace.
    return {
      spec: skippable ? specifierFor(pkg, namespaceTarget) : specifierFor(pkg, file),
      kind: 'namespace',
    }
  }

  for (const target of candidates) {
    const inner = locate(pkg, name, target, seen)
    if (!inner) continue
    if (skippable) return inner
    return { spec: specifierFor(pkg, file), kind: 'barrel' }
  }
  return null
}

/** What the package index itself declares, and which names more than one module feeds it. */
function indexFacts(pkg) {
  const indexFile = resolveModule(pkg.dir, './src/index')
  if (!indexFile) throw new Error(`no index for ${pkg.name}`)
  const source = sourceOf(indexFile)
  const seenBy = new Map()
  const local = new Set()
  for (const stmt of source.statements) {
    if (
      ts.isExportDeclaration(stmt) &&
      stmt.moduleSpecifier &&
      ts.isStringLiteral(stmt.moduleSpecifier)
    ) {
      const target = resolveModule(dirname(indexFile), stmt.moduleSpecifier.text)
      if (!target) continue
      const spec = specifierFor(pkg, target)
      const clause = stmt.exportClause
      const names = !clause
        ? [...exportsOf(target)]
        : ts.isNamedExports(clause)
          ? clause.elements.map((el) => el.name.text)
          : ts.isNamespaceExport(clause)
            ? [clause.name.text]
            : []
      for (const name of names) {
        if (!seenBy.has(name)) seenBy.set(name, new Set())
        seenBy.get(name).add(spec)
      }
      continue
    }
    if (ts.isExportDeclaration(stmt) && !stmt.moduleSpecifier) {
      for (const el of stmt.exportClause?.elements ?? [])
        local.add((el.name ?? el.propertyName).text)
      continue
    }
    if (!hasExportModifier(stmt)) continue
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (ts.isIdentifier(decl.name)) local.add(decl.name.text)
        else for (const n of bindingNames(decl.name)) local.add(n)
      }
    } else if (stmt.name && ts.isIdentifier(stmt.name)) local.add(stmt.name.text)
  }
  return { indexFile, seenBy, local }
}

const FACTS = new Map(PACKAGES.map((pkg) => [pkg.name, indexFacts(pkg)]))

/**
 * A name two index hops both export is only a real ambiguity when they declare it twice. Two paths
 * to the same declaration are the ordinary shape here (a repo re-exported by two barrels), so the
 * declaring module decides it.
 */
function resolveShared(pkg, name) {
  const specs = FACTS.get(pkg.name).seenBy.get(name)
  if (!specs) return null
  const declared = new Set()
  for (const spec of specs) {
    const file = fileForSpecifier(pkg, spec)
    if (!file) return null
    const found = locate(pkg, name, file)
    if (!found || found.kind === 'barrel') return null
    declared.add(found.spec)
  }
  return declared.size === 1 ? { spec: [...declared][0], kind: 'declared' } : null
}

const report = {
  filesScanned: 0,
  filesChanged: 0,
  filesUnchanged: 0,
  filesLeftAlone: [],
  changedFiles: [],
  statementsRewritten: 0,
  namesMoved: 0,
  namesKeptOnBarrel: 0,
  namespaceAliases: 0,
  selfCheckFailures: [],
  specifiers: {},
  keptOnBarrel: {},
  outOfScope: {},
}

function elementText(el, typeOnlyStatement = false) {
  const property = el.propertyName ? `${el.propertyName.text} as ` : ''
  // When the statement itself is `import type { ... }`, a per-specifier `type` would emit
  // `import type { type X }`. The statement keyword carries the modifier; the element must not.
  const modifier = el.isTypeOnly && !typeOnlyStatement ? 'type ' : ''
  return `${modifier}${property}${el.name.text}`
}

function processFile(file) {
  const text = readFileSync(file, 'utf8')
  const source = sourceOf(file)
  const edits = []
  const leftAlone = new Map()
  const note = (reason, what) => leftAlone.set(reason, [...(leftAlone.get(reason) ?? []), what])
  let statements = 0
  let moved = 0
  let kept = 0
  let namespace = 0

  for (const stmt of source.statements) {
    if (!ts.isImportDeclaration(stmt) && !ts.isExportDeclaration(stmt)) continue
    if (!stmt.moduleSpecifier || !ts.isStringLiteral(stmt.moduleSpecifier)) continue
    const pkg = BY_SPECIFIER.get(stmt.moduleSpecifier.text)
    if (!pkg) continue
    const { local } = FACTS.get(pkg.name)

    if (ts.isImportDeclaration(stmt) && !stmt.importClause) {
      note('bare side-effect import', pkg.name)
      continue
    }
    const clause = ts.isImportDeclaration(stmt) ? stmt.importClause : stmt.exportClause
    if (!clause) continue
    let statementTypeOnly = false
    let elements = []
    if (ts.isImportDeclaration(stmt)) {
      statementTypeOnly = Boolean(clause.isTypeOnly)
      if (!clause.namedBindings) {
        note('default import', pkg.name)
        continue
      }
      if (ts.isNamespaceImport(clause.namedBindings)) {
        note('namespace import', pkg.name)
        continue
      }
      elements = clause.namedBindings.elements
    } else if (ts.isNamedExports(clause)) {
      statementTypeOnly = Boolean(stmt.isTypeOnly)
      elements = clause.elements
    } else {
      note('namespace export', pkg.name)
      continue
    }
    if (elements.length === 0) continue

    // A comment inside the braces would be lost by rewriting the statement: leave it for a hand edit.
    if (/\/\/|\/\*/.test(text.slice(stmt.getStart(source), stmt.getEnd()))) {
      note('comment inside the import', pkg.name)
      continue
    }

    const groups = new Map()
    const keptElements = []
    for (const el of elements) {
      const name = (el.propertyName ?? el.name).text
      if (local.has(name)) {
        keptElements.push(el)
        kept += 1
        report.keptOnBarrel[name] = (report.keptOnBarrel[name] ?? 0) + 1
        continue
      }
      let found = locate(pkg, name, FACTS.get(pkg.name).indexFile)
      if (!found) found = resolveShared(pkg, name)
      if (!found || found.spec === `${pkg.name}/index`) {
        note('not exported by the package index', `${pkg.name}: ${name}`)
        continue
      }
      if (found.kind === 'namespace' && !NAMESPACE_ALIASES) {
        note(
          'namespace alias, left on the barrel by --no-namespace-aliases',
          `${pkg.name}: ${name}`,
        )
        continue
      }
      // The rewrite is only as good as this: the name must exist in the module being named.
      const targetFile = fileForSpecifier(pkg, found.spec)
      // A namespace alias becomes a namespace import, so the module has to exist but need not
      // export the alias name itself.
      const nameIsThere =
        found.kind === 'namespace' || (targetFile && exportsOf(targetFile).has(name))
      if (!targetFile || !nameIsThere) {
        report.selfCheckFailures.push(`${relative(ROOT, file)}: ${name} -> ${found.spec}`)
        note('self-check failed', `${pkg.name}: ${name}`)
        continue
      }
      const key = `${found.kind === 'namespace' ? 'namespace ' : ''}${found.spec}`
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(el)
      moved += 1
      if (found.kind === 'namespace') namespace += 1
    }

    if (groups.size === 0) continue

    const keyword = ts.isImportDeclaration(stmt) ? 'import' : 'export'
    const lines = []
    for (const key of [...groups.keys()].sort()) {
      const isNamespace = key.startsWith('namespace ')
      const spec = isNamespace ? key.slice('namespace '.length) : key
      const parts = groups.get(key)
      report.specifiers[spec] = (report.specifiers[spec] ?? 0) + 1
      if (isNamespace) {
        lines.push(
          `${keyword}${statementTypeOnly ? ' type' : ''} * as ${parts[0].name.text} from '${spec}'`,
        )
        continue
      }
      const allTyped = parts.every((p) => p.isTypeOnly)
      const typeOnlyLine = statementTypeOnly || allTyped
      lines.push(
        `${keyword}${typeOnlyLine ? ' type' : ''} { ${parts.map((p) => elementText(p, typeOnlyLine)).join(', ')} } from '${spec}'`,
      )
    }
    if (keptElements.length > 0) {
      lines.push(`${keyword} { ${keptElements.map(elementText).join(', ')} } from '${pkg.name}'`)
    }
    edits.push({ start: stmt.getStart(source), end: stmt.getEnd(), text: lines.join('\n') })
    statements += 1
  }

  // Dynamic imports keep their lazy boundary on purpose; they are reported, not rewritten.
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [first] = node.arguments
      if (first && ts.isStringLiteral(first) && BY_SPECIFIER.has(first.text))
        note('dynamic import()', first.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)

  if (edits.length > 0) {
    let next = text
    for (const edit of edits.sort((a, b) => b.start - a.start)) {
      next = next.slice(0, edit.start) + edit.text + next.slice(edit.end)
    }
    if (WRITE) writeFileSync(file, next)
    report.changedFiles.push(file)
    report.filesChanged += 1
    report.statementsRewritten += statements
    report.namesMoved += moved
    report.namesKeptOnBarrel += kept
    report.namespaceAliases += namespace
  }
  if (leftAlone.size > 0) {
    report.filesLeftAlone.push({
      file: relative(ROOT, file),
      reasons: [...leftAlone].map(([reason, names]) => ({ reason, names })),
    })
  }
}

for (const entry of SCOPE) {
  const target = join(ROOT, entry)
  // An entry is a directory to sweep or a single file. The migration also touches files outside a
  // boundary directory - a package-internal barrel import, a test helper, one test - and naming
  // those one by one keeps the change reviewable.
  const files = statSync(target).isFile() ? [target] : walk(target)
  for (const file of files) {
    report.filesScanned += 1
    const before = report.filesChanged
    processFile(file)
    if (report.filesChanged === before) report.filesUnchanged += 1
  }
}

// What the scope left out, so the report says what this did not look at.
for (const dir of ['apps/web/src/components', 'apps/web/app']) {
  let count = 0
  for (const file of walk(join(ROOT, dir))) {
    if (/from '@learning-hub\/(db|core)'/.test(readFileSync(file, 'utf8'))) count += 1
  }
  report.outOfScope[dir] = count
}

// The rewrite emits one import per line and lets prettier wrap it, so a --write leaves the tree in
// the shape `format:check` expects instead of needing a second, easily-forgotten command.
if (WRITE && report.changedFiles.length > 0) {
  const prettier = join(ROOT, 'node_modules/.bin/prettier')
  if (!existsSync(prettier)) {
    console.error('prettier is not installed here: run it over the changed files before committing')
    process.exitCode = 1
  } else {
    const res = spawnSync(prettier, ['--write', ...report.changedFiles], {
      encoding: 'utf8',
      maxBuffer: 1 << 28,
    })
    if (res.status !== 0) {
      console.error('prettier failed on the rewritten files')
      console.error(res.stderr || res.stdout)
      process.exitCode = 1
    }
  }
}
delete report.changedFiles

if (AS_JSON) {
  console.log(JSON.stringify(report, null, 2))
} else {
  const s = report
  console.log(
    `${WRITE ? 'rewrote' : 'would rewrite'} ${s.filesChanged} of ${s.filesScanned} files in ${SCOPE.join(', ')}`,
  )
  console.log(`  import statements rewritten: ${s.statementsRewritten}`)
  console.log(`  names moved to a deep specifier: ${s.namesMoved}`)
  console.log(`  of those, a namespace alias imported as a namespace: ${s.namespaceAliases}`)
  console.log(`  names kept on the barrel (the index declares them): ${s.namesKeptOnBarrel}`)
  console.log(`  files unchanged: ${s.filesUnchanged}`)
  console.log(`  files with something left alone: ${s.filesLeftAlone.length}`)
  const byReason = new Map()
  for (const entry of s.filesLeftAlone) {
    for (const { reason, names } of entry.reasons)
      byReason.set(reason, (byReason.get(reason) ?? 0) + names.length)
  }
  for (const [reason, n] of [...byReason].sort((a, b) => b[1] - a[1]))
    console.log(`    ${String(n).padStart(5)}  ${reason}`)
  const specs = Object.entries(s.specifiers).sort((a, b) => b[1] - a[1])
  console.log(`  distinct deep specifiers: ${specs.length}`)
  for (const [spec, n] of specs.slice(0, 12)) console.log(`    ${String(n).padStart(5)}  ${spec}`)
  if (specs.length > 12) console.log(`    ... ${specs.length - 12} more`)
  console.log(`  self-check failures: ${s.selfCheckFailures.length}`)
  for (const failure of s.selfCheckFailures.slice(0, 10)) console.log(`    ${failure}`)
  console.log(`  out of scope, files still importing a barrel: ${JSON.stringify(s.outOfScope)}`)
  if (!WRITE) console.log('\ndry run: pass --write to apply')
}

if (report.selfCheckFailures.length > 0) process.exitCode = 1
