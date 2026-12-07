#!/usr/bin/env node
/**
 * @file spec-map.mjs
 * @description The spec map: one row per feature, every field a path or a symbol, and a status
 * that is computed from the tree and never typed.
 *
 * Row schema (TSV, docs/spec-map.tsv; list fields separated by `;`):
 *   id  title  spec  symbols  handler  route  ui  tests  reason
 *   symbols = `<module path>#<exported name>`; route = registry path without `/api/`.
 *   reason is only read for UNREACHABLE_BY_DESIGN and is never a status.
 *
 * Status, first match wins:
 *   CITATION_FALSE          a cited path or exported symbol is not in the tree and was never in git
 *   MISSING                 a cited path was in git history and is gone, or the route is not registered
 *   WIRED                   live UI reaches it AND a cited test mentions the symbol or route
 *   CONNECTED_UNPROVEN      live UI reaches it, no cited test or probe exercises it
 *   UNREACHABLE_BY_DESIGN   nothing live reaches it and the row carries a reason
 *   BUILT_NOT_WIRED         code exists and something (route, production importer, cited UI) points at
 *                           it, but no live UI reaches it
 *   DORMANT                 code exists and nothing in production reaches it
 *
 * "Live UI reaches it" means: the cited UI file is not in knip's unused-file list and either calls the
 * route (route-callers.mjs) or imports the symbol. Symbols are resolved with the TypeScript AST.
 *
 * Usage: node scripts/spec-map.mjs [--map docs/spec-map.tsv] [--snapshot docs/spec-map.snapshot.tsv]
 *                                  [--update-snapshot] [--out report.md]
 * Exit:  0 ok, 1 a row regressed, 2 a control failed, 3 malformed map.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { routeReport } from './route-callers.mjs'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
export const STATUSES = [
  'WIRED',
  'CONNECTED_UNPROVEN',
  'UNREACHABLE_BY_DESIGN',
  'BUILT_NOT_WIRED',
  'DORMANT',
  'MISSING',
  'CITATION_FALSE',
]
const RANK = Object.fromEntries(STATUSES.map((s, i) => [s, STATUSES.length - i]))
const COLUMNS = ['id', 'title', 'spec', 'symbols', 'handler', 'route', 'ui', 'tests', 'reason']

const list = (v) =>
  (v ?? '')
    .split(';')
    .map((x) => x.trim())
    .filter((x) => x && x !== '-')

export function parseMap(text) {
  const lines = text.split('\n').filter((l) => l.trim() && !l.startsWith('#'))
  const head = lines.shift()?.split('\t')
  if (!head || head.join() !== COLUMNS.join())
    throw new Error(`spec map header must be: ${COLUMNS.join('\t')}`)
  return lines.map((l, n) => {
    const cells = l.split('\t')
    if (cells.length !== COLUMNS.length)
      throw new Error(
        `spec map row ${n + 1} has ${cells.length} columns, expected ${COLUMNS.length}`,
      )
    const row = Object.fromEntries(
      COLUMNS.map((c, i) => [c, cells[i].trim() === '-' ? '' : cells[i].trim()]),
    )
    return {
      ...row,
      symbols: list(row.symbols).map((s) => {
        const [path, name] = s.split('#')
        return { path, name }
      }),
      handlers: list(row.handler),
      uis: list(row.ui),
      tests: list(row.tests),
      specRefs: list(row.spec),
    }
  })
}

function parseFile(root, rel) {
  return ts.createSourceFile(
    rel,
    readFileSync(join(root, rel), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    rel.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
}

/** Names a module exports, from the AST. `export *` is not followed: cite the defining module. */
export function exportedNames(root, rel) {
  const names = new Set()
  for (const st of parseFile(root, rel).statements) {
    if (ts.isExportDeclaration(st)) {
      if (st.exportClause && ts.isNamedExports(st.exportClause))
        for (const el of st.exportClause.elements) names.add(el.name.text)
      continue
    }
    if (ts.isExportAssignment(st)) {
      names.add('default')
      continue
    }
    const mods = ts.canHaveModifiers(st) ? ts.getModifiers(st) : undefined
    if (!mods?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations)
        if (ts.isIdentifier(d.name)) names.add(d.name.text)
    } else {
      const named = /** @type {{ name?: ts.Node }} */ (st).name
      if (named && ts.isIdentifier(named)) names.add(named.text)
    }
  }
  return names
}

/** Names a file imports by name (`import { a as b }` gives `a`). */
function importedNames(root, rel) {
  const names = new Set()
  for (const st of parseFile(root, rel).statements)
    if (ts.isImportDeclaration(st) && st.importClause?.namedBindings) {
      const nb = st.importClause.namedBindings
      if (ts.isNamedImports(nb))
        for (const el of nb.elements) names.add((el.propertyName ?? el.name).text)
    }
  return names
}

function inGitHistory(root, rel) {
  const r = spawnSync('git', ['log', '--all', '--oneline', '-n', '1', '--', rel], {
    cwd: root,
    encoding: 'utf8',
  })
  return r.status === 0 && r.stdout.trim() !== ''
}

/**
 * Compute one row's status.
 * @param {string} root repo root
 * @param {object} row parsed row
 * @param {{ unusedFiles: Set<string>, unusedSymbols: Set<string>, routes: { route: string, live: string[], callers: string[] }[] }} ctx
 */
export function verifyRow(root, row, ctx) {
  const errors = []
  const paths = [
    ...row.symbols.map((s) => s.path),
    ...row.handlers,
    ...row.uis,
    ...row.tests,
    ...row.specRefs.filter((s) => s.includes('/')),
  ]
  for (const p of new Set(paths)) {
    if (existsSync(join(root, p))) continue
    errors.push(
      inGitHistory(root, p)
        ? { kind: 'MISSING', what: `path ${p} was in git history and is gone` }
        : {
            kind: 'CITATION_FALSE',
            what: `path ${p} is not in the tree and never was`,
            searched: p,
          },
    )
  }
  for (const s of row.symbols) {
    if (!existsSync(join(root, s.path))) continue
    if (!exportedNames(root, s.path).has(s.name))
      errors.push({
        kind: 'CITATION_FALSE',
        what: `symbol ${s.name} is not exported by ${s.path}`,
        searched: s.path,
        symbol: s.name,
      })
  }
  const routeRow = row.route ? ctx.routes.find((r) => r.route === row.route) : undefined
  if (row.route && !routeRow)
    errors.push({
      kind: 'MISSING',
      what: `route /api/${row.route} is not registered in the hub registry`,
    })
  const fail = errors.find((e) => e.kind === 'CITATION_FALSE') ?? errors[0]
  if (fail) return { status: fail.kind, errors, links: {} }

  const uiLive = row.uis.filter((ui) => {
    if (ctx.unusedFiles.has(ui)) return false
    if (routeRow?.live.includes(ui)) return true
    const imported = importedNames(root, ui)
    return row.symbols.some((s) => imported.has(s.name))
  })
  const mentions = (text) =>
    row.symbols.some((s) => new RegExp(`\\b${s.name}\\b`).test(text)) ||
    (row.route && text.includes(`/api/${row.route}`))
  const tested = row.tests.filter((t) => mentions(readFileSync(join(root, t), 'utf8')))
  const prodUsed = row.symbols.some((s) => !ctx.unusedSymbols.has(`${s.path}#${s.name}`))
  const links = {
    symbolsExported: row.symbols.length,
    productionImporters: prodUsed,
    routeRegistered: Boolean(routeRow),
    routeLiveCallers: routeRow?.live.length ?? 0,
    liveUi: uiLive,
    testsMentioning: tested,
  }
  const notes =
    routeRow && routeRow.live.length === 0 && uiLive.length > 0
      ? [
          `cited route /api/${row.route} has no live browser caller; the UI reaches the symbol directly`,
        ]
      : []
  let status
  if (uiLive.length > 0) status = tested.length > 0 ? 'WIRED' : 'CONNECTED_UNPROVEN'
  else if (row.reason) status = 'UNREACHABLE_BY_DESIGN'
  else if (routeRow || prodUsed || row.uis.length > 0) status = 'BUILT_NOT_WIRED'
  else status = 'DORMANT'
  return { status, errors, links, notes }
}

export function verifyMap(root, rows, ctx) {
  return rows.map((row) => ({ row, ...verifyRow(root, row, ctx) }))
}

/** Diff against the last committed snapshot (id<TAB>status per line). */
export function diffSnapshot(results, snapshotText) {
  const prev = new Map(
    snapshotText
      .split('\n')
      .filter(Boolean)
      .map((l) => l.split('\t')),
  )
  const changes = []
  for (const r of results) {
    const before = prev.get(r.row.id)
    if (before === undefined)
      changes.push({ id: r.row.id, before: null, after: r.status, regressed: false })
    else if (before !== r.status)
      changes.push({
        id: r.row.id,
        before,
        after: r.status,
        regressed: (RANK[r.status] ?? 0) < (RANK[before] ?? 0),
      })
  }
  return changes
}

// ------------------------------------------------------------------ controls
function runControls(controlsRoot) {
  const out = []
  const check = (name, ok) => out.push({ name, ok })
  const fx = join(controlsRoot, 'spec-fixture')
  const base = {
    title: '',
    spec: '',
    handler: '',
    route: '',
    reason: '',
    symbols: [],
    handlers: [],
    uis: [],
    tests: [],
    specRefs: [],
  }
  const sym = (name) => [{ path: 'packages/core/src/feature.ts', name }]
  const routes = [
    {
      route: 'a/wired',
      callers: ['apps/web/src/components/Live.tsx'],
      live: ['apps/web/src/components/Live.tsx'],
    },
    { route: 'e/orphan', callers: [], live: [] },
  ]
  const ctx = {
    unusedFiles: new Set(['apps/web/src/components/Dead.tsx']),
    unusedSymbols: new Set(['packages/core/src/feature.ts#dormantFn']),
    routes,
  }
  const live = 'apps/web/src/components/Live.tsx'
  const rows = {
    wired: {
      ...base,
      id: 'wired',
      symbols: sym('usedFn'),
      route: 'a/wired',
      uis: [live],
      tests: ['apps/web/tests/feature.test.ts'],
    },
    unproven: { ...base, id: 'unproven', symbols: sym('usedFn'), route: 'a/wired', uis: [live] },
    bnw: {
      ...base,
      id: 'bnw',
      symbols: sym('usedFn'),
      route: 'e/orphan',
      uis: ['apps/web/src/components/Dead.tsx'],
    },
    dormant: { ...base, id: 'dormant', symbols: sym('dormantFn') },
    byDesign: {
      ...base,
      id: 'byDesign',
      symbols: sym('usedFn'),
      route: 'e/orphan',
      reason: 'deliberately not wired in this control',
    },
    falsePath: {
      ...base,
      id: 'falsePath',
      symbols: sym('usedFn'),
      uis: ['apps/web/src/components/NeverExisted.tsx'],
    },
    falseSymbol: { ...base, id: 'falseSymbol', symbols: sym('noSuchSymbol') },
    noRoute: { ...base, id: 'noRoute', symbols: sym('usedFn'), route: 'z/not-registered' },
  }
  const get = (k) => verifyRow(fx, rows[k], ctx)
  check('spec map: wired feature with a test is WIRED', get('wired').status === 'WIRED')
  check(
    'spec map: wired feature with no test is CONNECTED_UNPROVEN',
    get('unproven').status === 'CONNECTED_UNPROVEN',
  )
  check(
    'spec map: handler and route with no live caller is BUILT_NOT_WIRED',
    get('bnw').status === 'BUILT_NOT_WIRED',
  )
  check(
    'spec map: code nothing in production reaches is DORMANT',
    get('dormant').status === 'DORMANT',
  )
  check(
    'spec map: not wired plus a reason is UNREACHABLE_BY_DESIGN',
    get('byDesign').status === 'UNREACHABLE_BY_DESIGN',
  )
  const fp = get('falsePath')
  check(
    'spec map: a cited path that never existed is CITATION_FALSE and names the path',
    fp.status === 'CITATION_FALSE' &&
      fp.errors[0].searched === 'apps/web/src/components/NeverExisted.tsx',
  )
  const fs_ = get('falseSymbol')
  check(
    'spec map: a symbol the module does not export is CITATION_FALSE and names symbol and path',
    fs_.status === 'CITATION_FALSE' &&
      fs_.errors[0].symbol === 'noSuchSymbol' &&
      fs_.errors[0].searched === 'packages/core/src/feature.ts',
  )
  check('spec map: an unregistered route is MISSING', get('noRoute').status === 'MISSING')
  // MISSING for a path that existed: a throwaway git repo with a committed then deleted file.
  const tmp = mkdtempSync(join(tmpdir(), 'spec-map-control-'))
  try {
    const git = (...a) =>
      spawnSync('git', ['-c', 'user.name=c', '-c', 'user.email=c@x', ...a], { cwd: tmp })
    git('init', '-q')
    mkdirSync(join(tmp, 'src'))
    writeFileSync(join(tmp, 'src/gone.ts'), 'export const gone = 1\n')
    git('add', '-A')
    git('commit', '-q', '-m', 'add')
    rmSync(join(tmp, 'src/gone.ts'))
    git('add', '-A')
    git('commit', '-q', '-m', 'remove')
    const r = verifyRow(
      tmp,
      { ...base, id: 'gone', symbols: [{ path: 'src/gone.ts', name: 'gone' }] },
      ctx,
    )
    check('spec map: a path that was in git history and is gone is MISSING', r.status === 'MISSING')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  return out
}

// ------------------------------------------------------------------ main
function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const a = process.argv.slice(2)
  const val = (f) => (a.includes(f) ? a[a.indexOf(f) + 1] : undefined)
  const mapFile = join(root, val('--map') ?? 'docs/spec-map.tsv')
  const snapFile = join(root, val('--snapshot') ?? 'docs/spec-map.snapshot.tsv')

  const controls = runControls(join(root, 'tests', 'wiring-controls'))
  const failed = controls.filter((c) => !c.ok)
  const lines = [
    '# Spec map report',
    '',
    `Controls: ${controls.length - failed.length}/${controls.length} passed.`,
    '',
  ]
  for (const c of controls) lines.push(`- ${c.ok ? 'PASS' : 'FAIL'} ${c.name}`)
  lines.push('')
  if (failed.length > 0) {
    lines.push('**A control failed. The statuses below were not computed.**')
    finish(lines, val('--out'))
    process.exit(2)
  }

  let rows
  try {
    rows = parseMap(readFileSync(mapFile, 'utf8'))
  } catch (e) {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`)
    process.exit(3)
  }
  const k = spawnSync('npx', ['knip', '--production', '--no-progress', '--reporter', 'json'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
  })
  const issues = JSON.parse(k.stdout).issues
  const unusedFiles = new Set(issues.flatMap((i) => i.files.map((f) => f.name)))
  const unusedSymbols = new Set(
    issues.flatMap((i) => [...i.exports, ...i.types].map((e) => `${i.file}#${e.name}`)),
  )
  const routes = routeReport(root, unusedFiles).rows
  const results = verifyMap(root, rows, { unusedFiles, unusedSymbols, routes })

  const counts = STATUSES.map((s) => [s, results.filter((r) => r.status === s).length])
  lines.push(
    '## Legend and limits',
    '',
    'WIRED means a live UI file reaches the feature and a cited test file mentions the symbol or route. It is a ' +
      'string match: it does not mean the test runs the chain and it does not mean the feature works. CONNECTED_UNPROVEN ' +
      'is the same chain without that mention, so the gap between the two is one test mention, not a missing feature.',
    '',
    'Known limit: no route probe exists yet, so nothing here can reach WIRED on evidence of execution, only on evidence ' +
      'of mention. The probe is the next version.',
    '',
    'Reachability: "live" comes from `knip --production`, which walks the import graph from the real entry points, so a ' +
      'file imported only by another unused file is unused too (transitive). Two limits: packages/core/src/index.ts is an ' +
      'entry, so every core file counts as reachable and a core symbol used only by a dormant core module still reads as ' +
      'production-used (that can show BUILT_NOT_WIRED where the chain is dormant); and the check that a cited UI file ' +
      'imports the symbol is one hop, the UI file itself. DORMANT is the reliable reading: no importer anywhere.',
    '',
    'Spec ids: doc paths are checked to exist. Bare ids (ENC-161, ARE-017, ARE-044, KNW-249/250, DBS-120, ADX-003, ADX-006) ' +
      'are not resolved against the spec folder, and ARE-044 and ADX-003/006 come from code comments, not from a tracker. ' +
      'Do not read them as authority.',
    '',
  )
  if (
    spawnSync('git', ['rev-parse', '--is-shallow-repository'], {
      cwd: root,
      encoding: 'utf8',
    }).stdout.trim() === 'true'
  )
    lines.push(
      'WARNING: this is a shallow clone. Git history is truncated, so a path that was deleted long ago reads as ' +
        'CITATION_FALSE instead of MISSING.',
      '',
    )
  lines.push('## Counts', '', ...counts.map(([s, n]) => `- ${s}: ${n}`), '')
  const prevText = existsSync(snapFile) ? readFileSync(snapFile, 'utf8') : ''
  const changes = diffSnapshot(results, prevText)
  lines.push('## Changes since the last snapshot', '')
  if (changes.length === 0) lines.push('None.')
  for (const c of changes)
    lines.push(`- ${c.regressed ? 'REGRESSED ' : ''}${c.id}: ${c.before ?? '(new)'} -> ${c.after}`)
  lines.push('')
  for (const s of STATUSES) {
    const group = results.filter((r) => r.status === s)
    if (group.length === 0) continue
    lines.push(`## ${s} (${group.length})`, '')
    for (const r of group) {
      lines.push(`### ${r.row.id}: ${r.row.title}`)
      lines.push(`spec: ${r.row.spec || '-'}`)
      for (const e of r.errors)
        lines.push(
          `- ERROR [spec entry ${r.row.id}] ${e.what}${e.searched ? ` (searched ${e.searched})` : ''}`,
        )
      if (r.errors.length === 0)
        lines.push(
          `- production importers: ${r.links.productionImporters ? 'yes' : 'none'}; route registered: ${r.links.routeRegistered ? 'yes' : 'n/a or no'}; live route callers: ${r.links.routeLiveCallers}; live UI: ${r.links.liveUi.join(', ') || 'none'}; tests mentioning it: ${r.links.testsMentioning.join(', ') || 'none'}`,
        )
      for (const n of r.notes ?? []) lines.push(`- NOTE ${n}`)
      if (s === 'UNREACHABLE_BY_DESIGN') lines.push(`- reason (from the map): ${r.row.reason}`)
      lines.push('')
    }
  }
  if (a.includes('--update-snapshot'))
    writeFileSync(snapFile, `${results.map((r) => `${r.row.id}\t${r.status}`).join('\n')}\n`)
  finish(lines, val('--out'))
  if (changes.some((c) => c.regressed)) process.exit(1)
}

function finish(lines, outFile) {
  const text = `${lines.join('\n')}\n`
  if (outFile) writeFileSync(outFile, text)
  else process.stdout.write(text)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
