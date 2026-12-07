/**
 * Translator-construction gate - run via `npm run check:translators`.
 *
 * Digits in a message come from the stored `language.numerals` preference, and core's
 * `createTranslator` is store-free, so it takes that preference as an input. apps/web therefore
 * builds every translator through apps/web/src/lib/app-translator.ts (createAppTranslator) or its
 * hook (useAppTranslator in use-app-translator.ts). The target is zero, not a ratchet:
 *
 *  1. No call to `createTranslator` anywhere in apps/web outside app-translator.ts, and no value
 *     import of it either: an import nothing calls is dead weight on the file's import list. A type
 *     reference (`ReturnType<typeof createTranslator>`) is not a call, and `import type` or an
 *     `import { type createTranslator }` specifier is a type position, so both are fine.
 *  2. No call to `localeNumberingSystem` in apps/web: a call site never picks its own digits.
 *  3. Server code (apps/web/src/server) has no settings store, so it passes the string literal
 *     'latn' as createAppTranslator's second argument, never a bare variable, and never uses the
 *     hook. The one other shape allowed is the factory's own sanitizer applied to a value the route
 *     was given (`numeralsPreference(record.numerals)`): the runtime route is told the reader's
 *     numerals in the request body, and answering that reader in digits they did not choose is the
 *     same mistake as answering in the wrong language. See {@link numeralsArgument}.
 *  4. A component that calls `t(...)` binds `t` in the file. `FormFieldsEditor` and
 *     `FormSettingsPanel` both bound only `tr` (`const tr = useAppTranslator(locale)`) and called a
 *     bare `t(...)`, so mounting either one threw `ReferenceError: t is not defined` in English as
 *     well as Arabic, and nothing caught it because the only test that mounted the workspace mocked
 *     the component to `null`. A bound name here is any declaration the AST can see: a destructured
 *     `{ t }` (including a props parameter), `const t =`, an import, a function parameter. This is a
 *     file-level rule on purpose - a call that resolves to an outer scope is still bound.
 *
 * Parse-driven (TypeScript AST), so comments and strings that mention these names do not count.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const SKIP = new Set(['node_modules', '.next', 'out', 'tests', 'dist'])
const FACTORY = 'apps/web/src/lib/app-translator.ts'

function* walk(dir) {
  if (!existsSync(dir)) return
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* walk(p)
    else if (/\.(ts|tsx)$/.test(e.name)) yield p
  }
}

/**
 * What a server may hand `createAppTranslator` as its numerals argument.
 *
 * The literal `'latn'` is the ordinary answer: server code has no settings store, so it says which
 * digits it writes. The second shape is the factory's own sanitizer applied to a value the route was
 * given - `numeralsPreference(record.numerals)`. The runtime route is told the reader's preference in
 * the request body and answers that reader, so forcing `'latn'` there would print digits the reader
 * did not choose; the sanitizer is the single place that decides which of those values a translator
 * can act on.
 *
 * The allowance is by callee name and nothing else. A bare variable is still a finding, because that
 * is the shape that hands an unchecked request field straight into copy, and any other call is a
 * finding too.
 */
export function numeralsArgument(arg) {
  if (!arg) return false
  if (ts.isStringLiteralLike(arg)) return arg.text === 'latn'
  return (
    ts.isCallExpression(arg) &&
    ts.isIdentifier(arg.expression) &&
    arg.expression.text === 'numeralsPreference'
  )
}

/** Every name the file declares: destructured bindings, parameters, variables, imports. */
export function boundNames(sf) {
  const bound = new Set()
  const visit = (n) => {
    if (ts.isBindingElement(n) && ts.isIdentifier(n.name)) bound.add(n.name.text)
    else if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name)) bound.add(n.name.text)
    else if (ts.isParameter(n) && ts.isIdentifier(n.name)) bound.add(n.name.text)
    else if (ts.isImportSpecifier(n)) bound.add((n.propertyName ?? n.name).text)
    else if (ts.isImportClause(n) && n.name) bound.add(n.name.text)
    else if (ts.isNamespaceImport(n)) bound.add(n.name.text)
    else if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name)
      bound.add(n.name.text)
    ts.forEachChild(n, visit)
  }
  visit(sf)
  return bound
}

const calleeName = (call) =>
  ts.isIdentifier(call.expression)
    ? call.expression.text
    : ts.isPropertyAccessExpression(call.expression)
      ? call.expression.name.text
      : null

export function scan(rootDir = root) {
  const findings = []
  let files = 0
  for (const dir of ['src', 'app']) {
    for (const file of walk(join(rootDir, 'apps/web', dir))) {
      const rel = relative(rootDir, file).split('\\').join('/')
      const text = readFileSync(file, 'utf8')
      if (!/createTranslator|localeNumberingSystem|createAppTranslator|useAppTranslator/.test(text))
        continue
      files++
      const sf = ts.createSourceFile(
        file,
        text,
        ts.ScriptTarget.Latest,
        true,
        file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      )
      const server = rel.startsWith('apps/web/src/server/')
      const bound = boundNames(sf)
      const at = (n) => `${rel}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`
      const visit = (n) => {
        if (
          ts.isImportDeclaration(n) &&
          rel !== FACTORY &&
          n.importClause &&
          !n.importClause.isTypeOnly &&
          n.importClause.namedBindings &&
          ts.isNamedImports(n.importClause.namedBindings)
        ) {
          for (const el of n.importClause.namedBindings.elements) {
            if (!el.isTypeOnly && (el.propertyName ?? el.name).text === 'createTranslator')
              findings.push({ rule: 'import-of-createTranslator', at: at(el) })
          }
        }
        if (ts.isCallExpression(n)) {
          const name = calleeName(n)
          if (name === 'createTranslator' && rel !== FACTORY)
            findings.push({ rule: 'direct-construction', at: at(n) })
          if (name === 'localeNumberingSystem')
            findings.push({ rule: 'own-numbering-system', at: at(n) })
          if (ts.isIdentifier(n.expression) && n.expression.text === 't' && !bound.has('t'))
            findings.push({ rule: 'unbound-translator-call', at: at(n) })
          if (server && name === 'useAppTranslator')
            findings.push({ rule: 'hook-on-server', at: at(n) })
          if (server && name === 'createAppTranslator') {
            if (!numeralsArgument(n.arguments[1]))
              findings.push({ rule: 'server-numerals-not-latn-literal', at: at(n) })
          }
        }
        ts.forEachChild(n, visit)
      }
      visit(sf)
    }
  }
  return { findings, files }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { findings, files } = scan()
  if (findings.length) {
    for (const f of findings) console.error(`${f.rule}: ${f.at}`)
    console.error(`translators: ${findings.length} finding(s) in ${files} files scanned (target 0)`)
    process.exit(1)
  }
  console.log(`translators: ok (0 findings, ${files} files scanned)`)
}
