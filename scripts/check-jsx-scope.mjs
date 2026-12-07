#!/usr/bin/env node
/**
 * JSX scope check: a component used as a tag, or a hook called, with no import or declaration.
 *
 *   node scripts/check-jsx-scope.mjs [--dir=apps/web/app,apps/web/src] [--limit=N]
 *
 * Why it exists: #1789 shipped `/online` rendering `<InstalledThemesPanel />` without importing it,
 * and two more shipped after it - `useEffect` in planner/NightGuardSheet.tsx and `useQuery` in
 * exam-profiles/ExamHistoryStudio.tsx. All three are valid JavaScript to esbuild and to every
 * bundler: the identifier is undefined at runtime, so the page throws and no gate saw it. tsc
 * reports it as TS2304, but a whole-project tsc run does not fit this box.
 *
 * This reads one file at a time with the TypeScript parser and compares every capitalized JSX tag
 * and every `use[A-Z]...` call against the names the file imports or declares. It is a scope
 * approximation, not a type checker: a tag reached through a namespace (`<ns.Thing />`) is judged by
 * its root name, and a name declared anywhere in the file counts as declared.
 */
import fs from 'node:fs'
import path from 'node:path'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const root = path.resolve(import.meta.dirname, '..')

/**
 * Names a browser bundle provides, so a call to one is not a missing import. Kept deliberately
 * short: a name only belongs here if it exists in the page's own environment.
 */
const GLOBALS = new Set([
  'createImageBitmap',
  'window',
  'document',
  'console',
  'Math',
  'JSON',
  'Object',
  'Array',
  'String',
  'Number',
  'Boolean',
  'Promise',
  'Date',
  'RegExp',
  'Error',
  'TypeError',
  'RangeError',
  'Map',
  'Set',
  'WeakMap',
  'WeakSet',
  'Symbol',
  'BigInt',
  'parseInt',
  'parseFloat',
  'isNaN',
  'isFinite',
  'encodeURIComponent',
  'decodeURIComponent',
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'createImageBitmap',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'queueMicrotask',
  'structuredClone',
  'fetch',
  'alert',
  'confirm',
  'prompt',
  'URL',
  'URLSearchParams',
  'Blob',
  'File',
  'FormData',
  'Response',
  'Request',
  'Headers',
  'AbortController',
  'IntersectionObserver',
  'ResizeObserver',
  'MutationObserver',
  'crypto',
  'localStorage',
  'sessionStorage',
  'navigator',
  'location',
  'history',
  'CustomEvent',
  'Event',
  'EventTarget',
  'HTMLElement',
  'Node',
  'Element',
  'Image',
  'Audio',
  'requestIdleCallback',
  'cancelIdleCallback',
  'atob',
  'btoa',
  'matchMedia',
  'getComputedStyle',
  'require',
  'arguments',
  'super',
  'this',
])

/** Findings for one source file: `{ name, line, kind }`, kind `jsx`, `hook` or `call`. */
export function scopeProblems(source, file = 'file.tsx') {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const declared = new Set()
  const used = new Map() // name -> { line, kind }

  const addBinding = (name) => {
    if (ts.isIdentifier(name)) declared.add(name.text)
  }
  const note = (name, node, kind) => {
    if (used.has(name)) return
    const line = sf.getLineAndCharacterOfPosition(node.getStart()).line + 1
    used.set(name, { line, kind })
  }

  const visit = (node) => {
    if (ts.isImportDeclaration(node)) {
      const c = node.importClause
      if (c) {
        if (c.name) addBinding(c.name)
        if (c.namedBindings) {
          if (ts.isNamespaceImport(c.namedBindings)) addBinding(c.namedBindings.name)
          else for (const el of c.namedBindings.elements) addBinding(el.name)
        }
      }
    } else if (
      ts.isFunctionDeclaration(node) ||
      ts.isClassDeclaration(node) ||
      ts.isVariableDeclaration(node) ||
      ts.isTypeAliasDeclaration(node) ||
      ts.isInterfaceDeclaration(node) ||
      ts.isEnumDeclaration(node)
    ) {
      if (node.name) addBinding(node.name)
    } else if (ts.isParameter(node)) {
      addBinding(node.name)
    } else if (ts.isBindingElement(node)) {
      addBinding(node.name)
    } else if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const name = node.expression.text
      if (/^use[A-Z]/.test(name)) note(name, node, 'hook')
      else if (!GLOBALS.has(name) && !declared.has(name)) note(name, node, 'call')
    } else if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      let n = node.tagName
      while (ts.isPropertyAccessExpression(n)) n = n.expression
      if (ts.isIdentifier(n) && /^[A-Z]/.test(n.text)) note(n.text, node, 'jsx')
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)

  return [...used.entries()]
    .filter(([name]) => !declared.has(name))
    .map(([name, { line, kind }]) => ({ name, line, kind }))
}

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue
      walk(p, out)
    } else if (/\.tsx$/.test(e.name)) out.push(p)
  }
  return out
}

function main() {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const m = a.match(/^--([^=]+)(?:=(.*))?$/)
      return m ? [m[1], m[2] ?? true] : [a, true]
    }),
  )
  const dirs = args.dir ? String(args.dir).split(',') : ['apps/web/app', 'apps/web/src']
  let files = dirs.flatMap((d) => walk(path.join(root, d), []))
  if (args.limit) files = files.slice(0, Number(args.limit))

  const findings = []
  for (const f of files) {
    for (const p of scopeProblems(fs.readFileSync(f, 'utf8'), f)) {
      findings.push({ file: path.relative(root, f), ...p })
    }
  }
  console.log('files scanned', files.length)
  if (findings.length === 0) {
    console.log('jsx scope: clean')
    return 0
  }
  for (const f of findings) console.log(`${f.file}:${f.line}  ${f.kind}  ${f.name}`)
  return 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  process.exitCode = main()
}
