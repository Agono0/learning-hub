#!/usr/bin/env node
/**
 * check:t-scope - a `t(...)` call in a scope that has no translator.
 *
 * Two studios on main called `t('...')` inside helper components and plain functions that never
 * destructured a translator: 19 call sites across BlueprintStudio.tsx and ExamPrepStudio.tsx, both
 * introduced by the i18n migrations that moved their copy into lane catalogs (1484e3f6, 174e72ed).
 * Nothing in the tree could see it. The parse scan sees valid syntax; the render only throws on the
 * branch nobody renders; the typecheck sees an unresolved name only if the file is in its program.
 * The first two files were found by a closure typecheck run by hand, and the compiler named three
 * sites before it named the other sixteen - which is the argument for a gate rather than a reader.
 *
 * The rule, and what it deliberately does not do:
 *
 *  - a finding is a call whose callee is the identifier `t`, in a file under apps/web, where no
 *    enclosing scope binds `t`: not a parameter, not a `const { t } = useAppTranslator()` (or any
 *    other destructuring that binds `t`), not a `const t = ...`, not a module-level declaration, and
 *    not an import named `t`.
 *  - the scope walk goes up every ancestor, so a call inside a nested arrow is fine when the
 *    component around it has the hook - which is the common shape.
 *  - a call to something else's method (`copy.t(...)`, `props.t(...)`) is not a finding: the callee
 *    is a property access, not the bare identifier.
 *  - a file with a local `function t()` or a `t` imported from another module is not a finding.
 *
 * It cannot see a translator handed down under another name, and it does not try: a component that
 * receives `copy` and calls `copy.t(...)` is outside this rule by construction, because the callee is
 * not the bare identifier.
 *
 *   node scripts/check-t-scope.mjs          # exit 1 on any finding, 2 when nothing was scanned
 *   node scripts/check-t-scope.mjs --list   # print every finding, exit 0
 *
 * Exit 2 is the repo's could-not-run: a scan that read no file compared nothing, and an empty scan is
 * not a pass.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const here = dirname(fileURLToPath(import.meta.url))

/** `LH_GATE_ROOT` points the scan at another tree, the way the other gates do. */
const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : dirname(here)

const ROOTS = ['apps/web/src/', 'apps/web/app/']
const EXTENSIONS = ['.tsx', '.ts']
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.next', '.turbo', 'coverage'])

/** True for a path this gate reads. */
function owned(path) {
  return ROOTS.some((root) => path.startsWith(root)) && EXTENSIONS.some((ext) => path.endsWith(ext))
}

/** Every file this gate reads, relative to the root. */
export function filesUnder(root = ROOT) {
  const found = []
  const walk = (dir) => {
    let entries
    try {
      entries = readdirSync(join(root, dir))
    } catch {
      return
    }
    for (const entry of entries) {
      const path = `${dir}/${entry.name}`
      if (SKIP_DIRS.has(entry.name)) continue
      let stat
      try {
        stat = statSync(join(root, path))
      } catch {
        continue
      }
      if (stat.isDirectory()) walk(path)
      else if (owned(path)) found.push(path)
    }
  }
  for (const dir of ROOTS) walk(dir.replace(/\/$/, ''))
  return found.sort()
}

/** The names a binding pattern binds: `t`, `{ t }`, `{ t: local }`, `[a, t]`. */
function boundNames(name, ts, out = []) {
  if (!name) return out
  if (ts.isIdentifier(name)) out.push(name.text)
  else if (ts.isObjectBindingPattern(name)) {
    for (const element of name.elements) boundNames(element.name, ts, out)
  } else if (ts.isArrayBindingPattern(name)) {
    for (const element of name.elements) {
      if (ts.isBindingElement(element)) boundNames(element.name, ts, out)
    }
  }
  return out
}

/** Whether one declaration statement binds `t`. */
function declaresT(node, ts) {
  if (ts.isVariableStatement(node)) {
    for (const declaration of node.declarationList.declarations) {
      if (boundNames(declaration.name, ts).includes('t')) return true
    }
    return false
  }
  if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) {
    return Boolean(node.name && node.name.text === 't')
  }
  if (ts.isImportDeclaration(node) && node.importClause) {
    const clause = node.importClause
    if (clause.name && clause.name.text === 't') return true
    const bindings = clause.namedBindings
    if (bindings && ts.isNamespaceImport(bindings)) return bindings.name.text === 't'
    if (bindings && ts.isNamedImports(bindings)) {
      return bindings.elements.some((element) => element.name.text === 't')
    }
  }
  return false
}

/** Whether any scope around `node` binds `t`. */
function tIsBound(node, ts) {
  let current = node.parent
  while (current) {
    if (ts.isFunctionLike(current)) {
      for (const parameter of current.parameters ?? []) {
        if (boundNames(parameter.name, ts).includes('t')) return true
      }
    }
    if (
      ts.isBlock(current) ||
      ts.isSourceFile(current) ||
      ts.isModuleBlock(current) ||
      ts.isCaseBlock(current)
    ) {
      for (const statement of current.statements ?? []) {
        if (declaresT(statement, ts)) return true
      }
    }
    if (ts.isForStatement(current) || ts.isForOfStatement(current) || ts.isForInStatement(current)) {
      const initializer = current.initializer
      if (initializer && ts.isVariableDeclarationList(initializer)) {
        for (const declaration of initializer.declarations) {
          if (boundNames(declaration.name, ts).includes('t')) return true
        }
      }
    }
    current = current.parent
  }
  return false
}

/** Every `t(...)` call in `text` whose scope binds no translator: `[{ line, column }]`. */
export function translatorScopeFindings(text, fileName, ts) {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const findings = []
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 't' &&
      !tIsBound(node, ts)
    ) {
      const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source))
      findings.push({ line: line + 1, column: character + 1 })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return findings
}

async function main(argv) {
  const ts = await loadTypeScript()
  const files = filesUnder()
  if (files.length === 0) {
    console.error(
      `t scope: nothing was compared: an empty scan is not a pass - no file under ${ROOTS.join(', ')} in ${ROOT}`,
    )
    return 2
  }
  const findings = []
  let scanned = 0
  for (const file of files) {
    const text = readFileSync(join(ROOT, file), 'utf8')
    if (!text.includes('t(')) continue
    scanned += 1
    for (const finding of translatorScopeFindings(text, file, ts)) findings.push({ file, ...finding })
  }
  if (findings.length === 0) {
    console.log(`t scope: clean, ${scanned} file(s) call t( and every one of them has a translator`)
    return 0
  }
  for (const finding of findings) {
    console.log(
      `${finding.file}:${finding.line}:${finding.column}  t( is called in a scope with no translator: add \`const { t } = useAppTranslator()\` there, or pass t in`,
    )
  }
  if (argv.includes('--list')) return 0
  console.log(
    `\nt scope: ${findings.length} call(s) to t( in a scope that never binds a translator. Each one is a ReferenceError the moment that branch renders.`,
  )
  return 1
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = await main(process.argv.slice(2))
}
