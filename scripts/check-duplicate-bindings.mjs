/**
 * Duplicate top-level bindings: a name imported twice, or an import colliding with a declaration.
 *
 * This is the class esbuild's transform silently accepts: two `import { en as X }` lines in one
 * module are a SyntaxError for Node and a TS2300 for tsc, but esbuild deduplicates them and still
 * emits, so a file with one builds and tests green and then fails the typecheck. Three lane-catalog
 * files carried it on main at 0cc73b81 and two of them threw under Node's loader.
 *
 * Scope, so nobody reads this as covering more than it does:
 * - every .ts/.tsx/.mts/.cts file in the tree, minus .d.ts and the build and dependency
 *   directories - the same extensions `check-esbuild-parses.mjs` transforms, so the two gates
 *   agree on what a source file is. It does not read .js/.mjs/.cjs, where esbuild's own parser
 *   already rejects a repeated import binding.
 * - module scope only: a nested binding that shadows an import is legal and is not reported.
 * - duplicate object keys are NOT this check; that is `check:dupe-keys`.
 * - a name declared twice in the same space, interface merging, and overloads are NOT this check;
 *   that is `check:duplicate-exports`. A type alias beside a value of the same name is legal
 *   TypeScript and is not reported here either - only a pair with an import on one side is.
 *
 * Rules that keep it quiet on legal code:
 * - an inline type modifier binds the name, not the word: `import { type Foo }` binds Foo.
 * - a function declaration with no body is an overload signature, not a binding, so a signature
 *   followed by its implementation is not a duplicate.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
export function duplicateBindings(fileName, text) {
  const sf = ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true,
    fileName.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const bindings = []
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && st.importClause) {
      const clause = st.importClause
      const add = (name, kind) =>
        bindings.push({
          name: name.text,
          kind,
          line: sf.getLineAndCharacterOfPosition(name.getStart(sf)).line + 1,
        })
      if (clause.name) add(clause.name, 'import')
      const named = clause.namedBindings
      if (named && ts.isNamespaceImport(named)) add(named.name, 'import')
      if (named && ts.isNamedImports(named)) for (const el of named.elements) add(el.name, 'import')
      continue
    }
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue // destructuring binds names we do not track
        const line = sf.getLineAndCharacterOfPosition(d.name.getStart(sf)).line + 1
        bindings.push({ name: d.name.text, kind: 'declaration', line })
      }
      continue
    }
    const name = st.name && ts.isIdentifier(st.name) ? st.name : null
    if (!name) continue
    if (ts.isFunctionDeclaration(st) && !st.body) continue // overload signature, not a binding
    const line = sf.getLineAndCharacterOfPosition(name.getStart(sf)).line + 1
    bindings.push({ name: name.text, kind: 'declaration', line })
  }
  const seen = new Map()
  const findings = []
  for (const b of bindings) {
    const first = seen.get(b.name)
    // Two declarations of one name in the same space are check-duplicate-exports' job, and a type
    // alias beside a value of the same name is legal TypeScript. This check owns the import axis.
    if (first && (first.kind === 'import' || b.kind === 'import')) {
      findings.push({
        name: b.name,
        first: first.line,
        again: b.line,
        firstKind: first.kind,
        againKind: b.kind,
      })
    } else if (!first) seen.set(b.name, b)
  }
  return findings
}

/** Every source file in the tree, the same extensions `check-esbuild-parses.mjs` transforms. */
function sourceFiles() {
  const skip = new Set(['node_modules', '.next', 'dist', '.turbo', 'coverage', '.git'])
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (skip.has(name)) continue
      const p = join(dir, name)
      if (statSync(p).isDirectory()) walk(p)
      else if (/\.(ts|tsx|mts|cts)$/.test(name) && !/\.d\.ts$/.test(name)) out.push(p)
    }
  }
  walk('.')
  return out
}

function main() {
  const files = sourceFiles()
  let total = 0
  const perFile = new Map()
  for (const file of files) {
    const hits = duplicateBindings(file, readFileSync(file, 'utf8'))
    if (hits.length) {
      perFile.set(file, hits)
      total += hits.length
    }
  }
  for (const [file, hits] of perFile) {
    console.log(file)
    for (const h of hits) {
      console.log(
        `  ${h.name}: ${h.firstKind} at line ${h.first}, ${h.againKind} again at line ${h.again}`,
      )
    }
  }
  console.log(
    `\nfiles scanned: ${files.length}, files with a duplicate binding: ${perFile.size}, duplicates: ${total}`,
  )
  if (total > 0) {
    console.error(
      `\ncheck-duplicate-bindings: ${total} duplicate binding(s) - a file with one does not compile`,
    )
    process.exitCode = 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main()
