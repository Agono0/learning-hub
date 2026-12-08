/**
 * Moves `createTranslator(locale)` call sites in apps/web onto the one translator factory
 * (apps/web/src/lib/use-app-translator.ts). Parse-driven, not textual: a call is rewritten only
 * when it is a hook-safe position, meaning the statement holding it sits directly in the body of a
 * component or hook (a function named in PascalCase or `useX`), with no callback, condition or loop
 * between. Everything else is listed with its reason and left alone for a hand edit.
 *
 *   node scripts/codemod-app-translator.mjs            # dry run, prints the report
 *   node scripts/codemod-app-translator.mjs --write    # rewrite files
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const WRITE = process.argv.includes('--write')
const SKIP = new Set(['node_modules', '.next', 'out', 'tests', 'dist'])
const HOOK_FILE = '@/lib/use-app-translator'
const STORED = /^useStoredSetting<string>\(\s*'language\.locale'\s*\)$/

function* walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* walk(p)
    else if (/\.(ts|tsx)$/.test(e.name)) yield p
  }
}

const isFn = (n) =>
  ts.isFunctionDeclaration(n) ||
  ts.isFunctionExpression(n) ||
  ts.isArrowFunction(n) ||
  ts.isMethodDeclaration(n)

function fnName(fn) {
  if (fn.name && ts.isIdentifier(fn.name)) return fn.name.text
  let p = fn.parent
  // forwardRef(() => ...) / memo(() => ...)
  while (
    p &&
    ts.isCallExpression(p) &&
    ts.isIdentifier(p.expression) &&
    /^(memo|forwardRef)$/.test(p.expression.text)
  )
    p = p.parent
  if (p && ts.isParenthesizedExpression(p)) p = p.parent
  if (p && ts.isVariableDeclaration(p) && ts.isIdentifier(p.name)) return p.name.text
  return null
}

function classify(call, _sf) {
  if (call.arguments.length !== 1) return { skip: 'more than one argument (custom catalogs)' }
  let target = call
  // useMemo(() => createTranslator(x), [..]) becomes the hook itself
  let up = call.parent
  if (ts.isParenthesizedExpression(up)) up = up.parent
  if (
    up &&
    ts.isArrowFunction(up) &&
    up.body !== call &&
    !(up.body && ts.isParenthesizedExpression(up.body))
  )
    up = null
  const memoCall =
    up &&
    ts.isArrowFunction(up) &&
    ts.isCallExpression(up.parent) &&
    ts.isIdentifier(up.parent.expression) &&
    up.parent.expression.text === 'useMemo' &&
    up.parent.arguments[0] === up
      ? up.parent
      : null
  if (memoCall) target = memoCall
  // walk up to the nearest function
  let n = target.parent
  let stmt = null
  while (n && !isFn(n)) {
    if (
      ts.isConditionalExpression(n) ||
      ts.isIfStatement(n) ||
      ts.isForStatement(n) ||
      ts.isForOfStatement(n) ||
      ts.isForInStatement(n) ||
      ts.isWhileStatement(n) ||
      ts.isTryStatement(n) ||
      ts.isSwitchStatement(n) ||
      ts.isCatchClause(n)
    )
      return { skip: 'conditional or loop between the call and its function' }
    if (
      ts.isBinaryExpression(n) &&
      [
        ts.SyntaxKind.AmpersandAmpersandToken,
        ts.SyntaxKind.BarBarToken,
        ts.SyntaxKind.QuestionQuestionToken,
      ].includes(n.operatorToken.kind)
    )
      return { skip: 'short-circuit between the call and its function' }
    if (ts.isArrowFunction(n)) break
    if (ts.isStatement(n) && !stmt) stmt = n
    n = n.parent
  }
  if (!n || !isFn(n)) return { skip: 'no enclosing function' }
  if (!n.body || !ts.isBlock(n.body)) return { skip: 'expression-bodied function' }
  if (!stmt || stmt.parent !== n.body) return { skip: 'not a top-level statement of the function' }
  const name = fnName(n)
  if (!name) return { skip: 'enclosing function has no name' }
  if (!/^([A-Z]|use[A-Z])/.test(name))
    return { skip: `enclosing function "${name}" is not a component or hook` }
  return { target }
}

const report = { converted: 0, files: 0, skipped: [] }
for (const dir of ['src', 'app']) {
  for (const file of walk(join(root, 'apps/web', dir))) {
    const rel = relative(root, file)
    if (rel === 'apps/web/src/lib/app-translator.ts') continue
    let text = readFileSync(file, 'utf8')
    if (!text.includes('createTranslator(')) continue
    const sf = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    )
    // A hook cannot run in a server component. Only a file that is a client module, or that already
    // calls hooks of its own (so it can only run on the client), is rewritten.
    const clientFile =
      sf.statements.some(
        (st) =>
          ts.isExpressionStatement(st) &&
          ts.isStringLiteral(st.expression) &&
          st.expression.text === 'use client',
      ) || /\buse(StoredSetting|State|Effect|Memo|Ref|Callback|Context|Reducer)\b/.test(text)
    const edits = []
    const visit = (node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'createTranslator'
      ) {
        const c = clientFile
          ? classify(node, sf)
          : { skip: 'not a client module (a hook cannot run in a server component)' }
        if (c.skip) {
          report.skipped.push({
            file: rel,
            line: sf.getLineAndCharacterOfPosition(node.getStart()).line + 1,
            reason: c.skip,
          })
        } else {
          const argText = node.arguments[0].getText(sf)
          const arg = STORED.test(argText) ? '' : argText
          edits.push({
            start: c.target.getStart(sf),
            end: c.target.getEnd(),
            text: `useAppTranslator(${arg})`,
          })
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(sf)
    if (!edits.length) continue
    edits.sort((a, b) => b.start - a.start)
    for (const e of edits) text = text.slice(0, e.start) + e.text + text.slice(e.end)
    // imports
    const sf2 = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    )
    const used = (id) => {
      let count = 0
      const v = (n) => {
        if (ts.isIdentifier(n) && n.text === id && !ts.isImportSpecifier(n.parent)) count++
        ts.forEachChild(n, v)
      }
      v(sf2)
      return count
    }
    const imports = sf2.statements.filter(ts.isImportDeclaration)
    const imp = []
    for (const d of imports) {
      const nb = d.importClause?.namedBindings
      if (!nb || !ts.isNamedImports(nb)) continue
      const drop = new Set()
      if (used('createTranslator') === 0) drop.add('createTranslator')
      if (used('useStoredSetting') === 0) drop.add('useStoredSetting')
      const keep = nb.elements.filter((el) => !drop.has(el.name.text))
      if (keep.length === nb.elements.length) continue
      if (keep.length === 0 && !d.importClause.name)
        imp.push({ start: d.getFullStart(), end: d.getEnd(), text: '' })
      else {
        const t = keep.map((el) => el.getText(sf2)).join(', ')
        imp.push({ start: nb.getStart(sf2), end: nb.getEnd(), text: `{ ${t} }` })
      }
    }
    imp.sort((a, b) => b.start - a.start)
    for (const e of imp) text = text.slice(0, e.start) + e.text + text.slice(e.end)
    // add the hook import after the last import
    const sf3 = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    )
    const last = sf3.statements.filter(ts.isImportDeclaration).pop()
    const line = `import { useAppTranslator } from '${HOOK_FILE}'\n`
    if (last)
      text = text.slice(0, last.getEnd()) + '\n' + line.trimEnd() + text.slice(last.getEnd())
    else text = line + text
    report.converted += edits.length
    report.files++
    if (WRITE) writeFileSync(file, text)
  }
}
console.log(
  JSON.stringify(
    {
      mode: WRITE ? 'write' : 'dry-run',
      converted: report.converted,
      files: report.files,
      skipped: report.skipped.length,
    },
    null,
    0,
  ),
)
const byReason = {}
for (const s of report.skipped) byReason[s.reason] = (byReason[s.reason] ?? 0) + 1
console.log(JSON.stringify(byReason, null, 2))
writeFileSync('/tmp/codemod-skipped.json', JSON.stringify(report.skipped, null, 1))
