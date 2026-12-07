#!/usr/bin/env node
/**
 * @file route-callers.mjs
 * @description For every route in the hub handler registry, find the browser code that calls it.
 *
 * Static analysis with the TypeScript AST, not regex over text:
 *   - routes come from the `add('<path>', handlers)` calls in the hub registry;
 *   - a call site is any string or template literal that starts with `/api/`, plus calls to a
 *     path builder (a function that puts one of its parameters after `/api/`, like the vault
 *     client's `/api/vault/${path}` or `pagesRequest`) with a literal argument;
 *   - template segments `${...}` match dynamic route segments (`[id]`) but never a literal
 *     route segment, so one fully dynamic call cannot credit every route. Those sites are
 *     counted as "unresolved dynamic sites" instead.
 *
 * Wording is a rule: a route with no caller is "no browser caller", never "unreachable". The hub
 * registry serves every registered route whether or not a browser calls it. A request to a
 * running app is the only proof a route answers; this script does not make one.
 *
 * Usage: node scripts/route-callers.mjs [--root <repo root>] [--unused-files <file with one path per line>]
 */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const REGISTRY = 'apps/web/src/hub/handlers-registry.ts'
const CLIENT_DIRS = ['apps/web/src', 'apps/web/app']
const SKIP =
  /(^|\/)(node_modules|\.next|\.next-tauri|dist|tests?|__tests__)\/|\/src\/server\/handlers\/|\/app\/api\/|\.(test|spec)\.[cm]?[jt]sx?$|\.d\.ts$/

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

const parse = (file, text) =>
  ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )

/** Registry routes: the first string argument of each top-level `add(...)` call. */
export function registryRoutes(root) {
  const file = join(root, REGISTRY)
  const sf = parse(file, readFileSync(file, 'utf8'))
  const routes = []
  for (const st of sf.statements) {
    if (!ts.isExpressionStatement(st) || !ts.isCallExpression(st.expression)) continue
    const call = st.expression
    if (!ts.isIdentifier(call.expression) || call.expression.text !== 'add') continue
    const first = call.arguments[0]
    if (first && ts.isStringLiteralLike(first)) routes.push(first.text)
  }
  return routes
}

/** Route directories that have a Next shim on disk (`app/api/**\/route.ts`). */
export function shimRoutes(root) {
  const base = join(root, 'apps/web/app/api')
  return walk(base)
    .filter((f) => /[\\/]route\.(ts|tsx|js|mjs)$/.test(f))
    .map((f) => relative(base, dirname(f)).split('\\').join('/'))
}

/**
 * Literal text of a string or template expression as call-path segments.
 * `${...}` filling a whole segment becomes '*'. An interpolation glued to a literal
 * (`/api/sync${q}`) ends the path there, like a query string.
 */
function toSegments(node, constants) {
  let text
  if (ts.isStringLiteralLike(node)) text = node.text
  else if (ts.isTemplateExpression(node)) {
    text = node.head.text
    for (const span of node.templateSpans) {
      const inner = ts.isIdentifier(span.expression)
        ? constants.get(span.expression.text)
        : undefined
      text += (inner ?? '\u0000') + span.literal.text
    }
  } else if (ts.isIdentifier(node) && constants.has(node.text)) text = constants.get(node.text)
  else return null
  text = text.split('#')[0]
  const q = text.indexOf('?')
  const glued = text.search(/[^/\u0000]\u0000/)
  if (glued >= 0 && (q < 0 || glued < q)) text = text.slice(0, glued + 1)
  else if (q >= 0) text = text.slice(0, q)
  return text
    .split('/')
    .filter((s) => s !== '')
    .map((s) => (s.includes('\u0000') ? '*' : s))
}

function segMatch(routeSeg, callSeg) {
  if (/^\[\[?\.\.\./.test(routeSeg)) return 'rest'
  if (/^\[.+\]$/.test(routeSeg)) return true
  return routeSeg === callSeg
}

export function routeMatches(route, segments) {
  const parts = route.split('/').filter(Boolean)
  for (let i = 0; i < parts.length; i += 1) {
    if (i >= segments.length) return /^\[\[\.\.\./.test(parts[i])
    const m = segMatch(parts[i], segments[i])
    if (m === 'rest') return true
    if (!m) return false
  }
  return parts.length === segments.length
}

/** Path builders: functions that place one of their parameters right after `/api/<prefix>`. */
function findBuilders(sf) {
  const found = []
  const visit = (node) => {
    const isFn =
      ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node)
    if (isFn) {
      const params = node.parameters.map((p) => (ts.isIdentifier(p.name) ? p.name.text : ''))
      let name = node.name?.text
      if (!name && ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name))
        name = node.parent.name.text
      const inner = (n) => {
        if (ts.isTemplateExpression(n) && n.head.text.startsWith('/api/')) {
          const first = n.templateSpans[0]
          if (first && ts.isIdentifier(first.expression)) {
            const at = params.indexOf(first.expression.text)
            const prefix = n.head.text.slice('/api/'.length)
            // `/api/${path}` or `/api/vault/${path}`; the parameter fills the next segment(s).
            if (at >= 0 && name && (prefix === '' || prefix.endsWith('/')))
              found.push({ name, paramIndex: at, prefix })
          }
        }
        ts.forEachChild(n, inner)
      }
      inner(node)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return found
}

/** String constants declared in a file (`const X = '...'`), one level, for argument resolution. */
function fileConstants(sf) {
  const m = new Map()
  for (const st of sf.statements)
    if (ts.isVariableStatement(st) && st.declarationList.flags & ts.NodeFlags.Const)
      for (const d of st.declarationList.declarations)
        if (ts.isIdentifier(d.name) && d.initializer && ts.isStringLiteralLike(d.initializer))
          m.set(d.name.text, d.initializer.text)
  return m
}

/**
 * Walk the client code. Returns every resolved call as { file, segments } and the sites that
 * hit `/api/` or a builder with an argument that cannot be resolved.
 */
export function clientCalls(root) {
  const files = CLIENT_DIRS.flatMap((d) => walk(join(root, d)))
    .map((f) => relative(root, f).split('\\').join('/'))
    .filter((f) => /\.(ts|tsx)$/.test(f) && !SKIP.test(f))
  const parsed = files.map((f) => {
    const sf = parse(f, readFileSync(join(root, f), 'utf8'))
    return { file: f, sf, constants: fileConstants(sf), builders: findBuilders(sf) }
  })
  // Builders are shared by name across files only when exported (a local `url` helper stays local).
  const shared = new Map()
  for (const p of parsed)
    for (const b of p.builders)
      if (
        new RegExp(`export\\s+(async\\s+)?(function\\s+${b.name}\\b|const\\s+${b.name}\\b)`).test(
          p.sf.text,
        )
      )
        shared.set(b.name, b)
  const calls = []
  const dynamic = []
  for (const p of parsed) {
    const local = new Map(p.builders.map((b) => [b.name, b]))
    const visit = (node) => {
      if (
        (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) &&
        !ts.isImportDeclaration(node.parent)
      ) {
        const head = ts.isTemplateExpression(node) ? node.head.text : node.text
        if (head.startsWith('/api/')) {
          const segs = toSegments(node, p.constants)?.slice(1)
          // `/api/${x}` is a dynamic site (counted below), never a call that matches routes.
          if (segs && segs.length > 0 && segs[0] !== '*')
            calls.push({ file: p.file, segments: segs })
        }
      }
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const b = local.get(node.expression.text) ?? shared.get(node.expression.text)
        const arg = b && node.arguments[b.paramIndex]
        if (b && arg) {
          const rest = toSegments(arg, p.constants)
          const pre = b.prefix.split('/').filter(Boolean)
          if (rest === null || rest[0] === '*' || rest.length === 0)
            dynamic.push({ file: p.file, builder: b.name })
          else calls.push({ file: p.file, segments: [...pre, ...rest] })
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(p.sf)
    // Direct `/api/${var}` template: whole path is dynamic.
    const scan = (n) => {
      if (ts.isTemplateExpression(n) && n.head.text === '/api/')
        dynamic.push({ file: p.file, builder: '(template)' })
      ts.forEachChild(n, scan)
    }
    scan(p.sf)
  }
  return { calls, dynamic }
}

/**
 * Classify every registry route.
 * @param {string} root
 * @param {Set<string>} unusedFiles files `knip --production` reports as unused (callers there do not count)
 */
export function routeReport(root, unusedFiles = new Set()) {
  const routes = registryRoutes(root)
  const { calls, dynamic } = clientCalls(root)
  const rows = routes.map((route) => {
    const callers = [
      ...new Set(calls.filter((c) => routeMatches(route, c.segments)).map((c) => c.file)),
    ].sort()
    const live = callers.filter((f) => !unusedFiles.has(f))
    const label =
      live.length > 0
        ? 'called'
        : callers.length > 0
          ? 'callers only in unused files'
          : 'no browser caller'
    return { route, label, callers, live }
  })
  const registered = new Set(routes)
  const shims = new Set(shimRoutes(root))
  return {
    rows,
    dynamicSites: dynamic.length,
    shimWithoutRegistry: [...shims].filter((s) => !registered.has(s)).sort(),
    registryWithoutShim: [...registered].filter((s) => !shims.has(s)).sort(),
  }
}

export function renderRouteReport(rep) {
  const count = (l) => rep.rows.filter((r) => r.label === l).length
  const out = [
    '## Routes and their browser callers',
    '',
    `Registry routes: ${rep.rows.length}. Called by live browser code: ${count('called')}. ` +
      `Callers only in unused files: ${count('callers only in unused files')}. ` +
      `No browser caller: ${count('no browser caller')}. Unresolved dynamic call sites: ${rep.dynamicSites}.`,
    '',
    '"No browser caller" is not "unreachable": the hub registry serves every registered route whether or not ' +
      'a browser calls it (CLI, MCP, native shell, other devices and tests can). This report does not send a ' +
      'request to a running app, so it does not prove a route answers.',
    '',
    `Next shim on disk with no registry entry: ${rep.shimWithoutRegistry.length}. ` +
      `Registry entry with no Next shim: ${rep.registryWithoutShim.length}.`,
    '',
  ]
  for (const p of rep.shimWithoutRegistry) out.push(`- shim without registry entry: ${p}`)
  for (const p of rep.registryWithoutShim) out.push(`- registry entry without shim: ${p}`)
  for (const label of ['no browser caller', 'callers only in unused files']) {
    out.push('', `### ${label} (${count(label)})`, '')
    for (const r of rep.rows.filter((x) => x.label === label))
      out.push(`- /api/${r.route}${r.callers.length ? ` (${r.callers.join(', ')})` : ''}`)
  }
  return out.join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2)
  const val = (f) => (a.includes(f) ? a[a.indexOf(f) + 1] : undefined)
  const root = resolve(val('--root') ?? join(dirname(fileURLToPath(import.meta.url)), '..'))
  const uf = val('--unused-files')
  const unused = new Set(uf ? readFileSync(uf, 'utf8').split('\n').filter(Boolean) : [])
  process.stdout.write(`${renderRouteReport(routeReport(root, unused))}\n`)
}
