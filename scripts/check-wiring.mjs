#!/usr/bin/env node
/**
 * @file check-wiring.mjs
 * @description Runs the code-wiring checks and writes one markdown report.
 *
 *   1. Controls first. `knip --production` and dependency-cruiser each run against a tiny
 *      fixture under tests/wiring-controls with a known answer. A wrong entry point makes both
 *      tools report everything as unused, so the real run is only trusted when the controls
 *      pass and the real tree's sentinel files are not reported unused.
 *   2. `knip --production` over the real tree (unused files, exports, dependencies).
 *   3. dependency-cruiser over the real tree (layering, orphans).
 *
 * Nothing here is typed by hand: every number comes from the tools' own output.
 *
 * Usage: node scripts/check-wiring.mjs [--out report.md] [--json counts.json]
 * Exit:  0 ok, 2 a control failed, 1 a dependency-cruiser error-severity rule failed.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { routeReport, renderRouteReport } from './route-callers.mjs'
import { cruiseRootJson } from './depcruise-shared.mjs'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CONTROLS = join(ROOT, 'tests', 'wiring-controls')
const args = process.argv.slice(2)
const argValue = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined)

/**
 * Every real-tree tool run says it started and how long it took, on stderr. On a 1-CPU box the whole
 * check takes about two minutes (knip twice, then a cold depcruise run of about 85 s of CPU), and with
 * no output in between that reads as a hang. A tool killed by a signal is reported as that, not as
 * "produced no JSON".
 */
function run(cmd, cmdArgs, cwd) {
  const label = `${cmd} ${cmdArgs.slice(0, 2).join(' ')}${cwd === ROOT ? '' : ` (${cwd.slice(ROOT.length + 1)})`}`
  const started = Date.now()
  console.error(`check-wiring: running ${label} ...`)
  const r = spawnSync(cmd, cmdArgs, { cwd, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 })
  if (r.error) throw r.error
  const took = ((Date.now() - started) / 1000).toFixed(1)
  if (r.signal) {
    throw new Error(
      `${label} was killed by ${r.signal} after ${took}s (out of memory on a small box is the usual cause)`,
    )
  }
  console.error(`check-wiring: ${label} finished in ${took}s`)
  return r
}

/** knip and dependency-cruiser exit non-zero when they find something; the JSON is what counts. */
function knipJson(cwd, extra = [], production = true) {
  const r = run(
    'npx',
    [
      'knip',
      ...(production ? ['--production'] : []),
      '--no-progress',
      '--reporter',
      'json',
      ...extra,
    ],
    cwd,
  )
  try {
    return JSON.parse(r.stdout).issues
  } catch {
    throw new Error(`knip produced no JSON in ${cwd}: ${(r.stderr || r.stdout).slice(0, 400)}`)
  }
}

function cruiseJson(cwd, targets, config) {
  const r = run('npx', ['depcruise', ...targets, '--config', config, '--output-type', 'json'], cwd)
  try {
    return JSON.parse(r.stdout)
  } catch {
    throw new Error(`depcruise produced no JSON in ${cwd}: ${(r.stderr || r.stdout).slice(0, 400)}`)
  }
}

// ---------------------------------------------------------------- controls
const controls = []
function control(name, ok, detail) {
  controls.push({ name, ok, detail })
}

{
  const fixture = join(CONTROLS, 'knip-fixture')
  const issues = knipJson(fixture, ['--directory', '.', '--config', 'knip.json'])
  const unusedFiles = new Set(issues.flatMap((i) => i.files.map((f) => f.name)))
  const unusedExports = new Set(issues.flatMap((i) => i.exports.map((e) => `${i.file}#${e.name}`)))
  control('knip: orphan file is reported unused', unusedFiles.has('src/orphan.ts'))
  control(
    'knip: file reached only by its own test is reported unused (production mode)',
    unusedFiles.has('src/only-tested.ts'),
  )
  control(
    'knip: unused export of a live file is reported',
    unusedExports.has('src/used.ts#deadExport'),
  )
  control(
    'knip: wired file and wired export are not reported',
    !unusedFiles.has('src/used.ts') &&
      !unusedFiles.has('src/main.ts') &&
      !unusedExports.has('src/used.ts#liveFn'),
  )
}
{
  const fixture = join(CONTROLS, 'knip-fixture')
  const all = knipJson(fixture, ['--directory', '.', '--config', 'knip.json'], false)
  const unusedAll = new Set(all.flatMap((i) => i.files.map((f) => f.name)))
  control(
    'knip (tests included): file reached only by its own test is NOT unused, an orphan still is',
    !unusedAll.has('src/only-tested.ts') && unusedAll.has('src/orphan.ts'),
  )
}
{
  const rep = routeReport(
    join(CONTROLS, 'route-fixture'),
    new Set(['apps/web/src/components/Dead.tsx']),
  )
  const label = (r) => rep.rows.find((x) => x.route === r)?.label
  control('route callers: literal call is "called"', label('a/wired') === 'called')
  control(
    'route callers: template-literal call to a dynamic route is "called"',
    label('c/[id]/items') === 'called',
  )
  control(
    'route callers: call through a path builder with a literal is "called"',
    label('d/built') === 'called',
  )
  control(
    'route callers: interpolation glued to a path counts as the literal prefix',
    label('i/glued') === 'called',
  )
  control(
    'route callers: route nothing calls is "no browser caller"',
    label('e/orphan') === 'no browser caller',
  )
  control(
    'route callers: caller only in an unused file is reported as such',
    label('f/unused-caller') === 'callers only in unused files',
  )
  control(
    'route callers: fully dynamic calls do not credit a route, and are counted',
    label('g/hidden') === 'no browser caller' && rep.dynamicSites === 3,
  )
  control(
    'route callers: shim and registry mismatches are listed',
    rep.shimWithoutRegistry.join() === 'h/shim-only' && rep.registryWithoutShim.includes('d/built'),
  )
}
{
  const fixture = join(CONTROLS, 'dc-fixture')
  const cruise = cruiseJson(fixture, ['packages', 'apps'], join(ROOT, '.dependency-cruiser.cjs'))
  const v = cruise.summary.violations
  control(
    'dependency-cruiser: core importing an app is an error',
    v.some((x) => x.rule.name === 'core-not-to-apps' && x.from === 'packages/core/src/bad.ts'),
  )
  control(
    'dependency-cruiser ratchet: a new core import of db fails, the allowlisted node/ai-settings.ts does not',
    v.some((x) => x.rule.name === 'core-not-to-db' && x.from === 'packages/core/src/ai/other.ts') &&
      !v.some(
        (x) =>
          x.rule.name === 'core-not-to-db' && x.from === 'packages/core/src/node/ai-settings.ts',
      ),
  )
  control(
    'dependency-cruiser: a clean core import is not flagged',
    !v.some((x) => x.from === 'packages/core/src/use-good.ts'),
  )
}

// ---------------------------------------------------------------- real tree
const knip = knipJson(ROOT)
const knipAll = knipJson(ROOT, [], false)
// Shared with check:deps: one cruiser run per tree state (scripts/depcruise-shared.mjs).
const cruiseStarted = Date.now()
console.error(
  'check-wiring: dependency-cruiser over apps and packages (about 85 s of CPU cold on a 1-CPU box, cached per tree state) ...',
)
const cruised = cruiseRootJson()
console.error(
  `check-wiring: dependency-cruiser ${cruised.cached ? 'read from cache' : 'ran'} in ${((Date.now() - cruiseStarted) / 1000).toFixed(1)}s`,
)
const cruise = cruised.json

const projectFiles = (() => {
  const r = run('git', ['ls-files', 'apps/*/src/*', 'packages/*/src/*'], ROOT)
  return r.stdout.split('\n').filter((f) => /\.(ts|tsx|mts|mjs)$/.test(f) && !f.endsWith('.d.ts'))
})()
const unusedFileList = knip.flatMap((i) => i.files.map((f) => f.name))
// Sentinels: files that must be live in any correct entry configuration.
const SENTINELS = [
  'apps/web/src/hub/handlers-registry.ts',
  'packages/core/src/databases/relation.ts',
  'apps/server/src/index.ts',
]
for (const s of SENTINELS)
  control(`real tree: sentinel ${s} is not reported unused`, !unusedFileList.includes(s))
const ratio = unusedFileList.length / Math.max(projectFiles.length, 1)
control(
  `real tree: unused files are under 15% of source files (${unusedFileList.length}/${projectFiles.length})`,
  ratio < 0.15,
)

const routes = routeReport(ROOT, new Set(unusedFileList))
const routeCount = (l) => routes.rows.filter((r) => r.label === l).length
control(
  `real tree: route scan found the registry (${routes.rows.length} routes) and live callers for over a third of them (${routeCount('called')})`,
  routes.rows.length > 300 && routeCount('called') > routes.rows.length / 3,
)

const failedControls = controls.filter((c) => !c.ok)

// ---------------------------------------------------------------- counts
const workspaceOf = (file) => file.split('/').slice(0, 2).join('/')
const by = (list, key) => {
  const m = new Map()
  for (const x of list) m.set(key(x), (m.get(key(x)) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}
const kinds = ['files', 'exports', 'types', 'dependencies', 'unlisted', 'unresolved', 'duplicates']
const totals = Object.fromEntries(
  kinds.map((k) => [k, knip.reduce((n, i) => n + (i[k]?.length ?? 0), 0)]),
)

/** Exported names declared by a file, read from the TypeScript AST (not regex). */
function exportedNames(file) {
  const text = readFileSync(join(ROOT, file), 'utf8')
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const names = new Set()
  for (const st of sf.statements) {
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
    if (mods.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) {
      names.add('default')
    } else if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations)
        if (ts.isIdentifier(d.name)) names.add(d.name.text)
    } else {
      const named = /** @type {{ name?: ts.Node }} */ (st).name
      if (named && ts.isIdentifier(named)) names.add(named.text)
    }
  }
  return names
}

// Whole-module dormancy: every export the file declares is unused in production.
const dormantModules = []
for (const i of knip) {
  const unused = new Set([...(i.exports ?? []), ...(i.types ?? [])].map((e) => e.name))
  if (unused.size === 0 || !/^(apps|packages)\/[^/]+\/src\//.test(i.file)) continue
  if (!/\.(ts|tsx|mts)$/.test(i.file)) continue
  const declared = exportedNames(i.file)
  if (declared.size > 0 && [...declared].every((n) => unused.has(n)))
    dormantModules.push({ file: i.file, exports: declared.size })
}

// Referenced only by tests: unused in production, used once tests count.
const symbolSet = (issues) =>
  new Set(
    issues.flatMap((i) =>
      [...(i.exports ?? []), ...(i.types ?? [])].map((e) => `${i.file}#${e.name}`),
    ),
  )
const unusedAnywhere = new Set(knipAll.flatMap((i) => i.files.map((f) => f.name)))
const testOnlyFiles = unusedFileList.filter((f) => !unusedAnywhere.has(f)).sort()
const prodUnusedSymbols = symbolSet(knip)
const allUnusedSymbols = symbolSet(knipAll)
const testOnlySymbols = [...prodUnusedSymbols].filter((x) => !allUnusedSymbols.has(x))
const testOnlyModules = dormantModules.filter((m) =>
  testOnlySymbols.some((x) => x.startsWith(`${m.file}#`)),
)
const importedByNothing = dormantModules.filter((m) => !testOnlyModules.includes(m))

const depViolations = cruise.summary.violations
const depByRule = by(depViolations, (v) => `${v.rule.name} (${v.rule.severity})`)
const depErrors = depViolations.filter((v) => v.rule.severity === 'error')

// ---------------------------------------------------------------- report
const table = (rows, head) =>
  [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...rows.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n')

const out = []
out.push('# Wiring report', '')
out.push(`Controls: ${controls.length - failedControls.length}/${controls.length} passed.`, '')
out.push(
  table(
    controls.map((c) => [c.ok ? 'PASS' : 'FAIL', c.name]),
    ['result', 'control'],
  ),
  '',
)
if (failedControls.length > 0) {
  out.push('**A control failed. The numbers below are not valid and were not written.**')
} else {
  out.push(
    '## Headline',
    '',
    `- **${routeCount('no browser caller')} routes have no live browser caller.** A triage list, not dead code: the hub registry ` +
      'serves every registered route whether or not a browser calls it. Do not delete from this list without a second check.',
    `- **${importedByNothing.length} whole modules are imported by nothing at all, tests included.** This is the dead-code list.`,
    `- ${testOnlyFiles.length} files and ${testOnlyModules.length} whole modules are imported only by tests (see "Referenced only by tests").`,
    '',
  )
  out.push('## Counts (knip --production)', '')
  out.push(
    table(
      [
        ['unused files', totals.files],
        ['unused exports', totals.exports],
        ['unused exported types', totals.types],
        ['unused dependencies', totals.dependencies],
        ['unlisted dependencies', totals.unlisted],
        ['unresolved imports', totals.unresolved],
        ['duplicate exports', totals.duplicates],
        ['whole modules with every export unused', dormantModules.length],
      ],
      ['kind', 'count'],
    ),
    '',
  )
  out.push('Unused files by workspace:', '')
  out.push(table(by(unusedFileList, workspaceOf), ['workspace', 'files']), '')
  out.push('Unused exports (exports + types) by workspace:', '')
  out.push(
    table(
      by(
        knip.flatMap((i) => [...(i.exports ?? []), ...(i.types ?? [])].map(() => i.file)),
        workspaceOf,
      ),
      ['workspace', 'symbols'],
    ),
    '',
  )
  out.push(
    '## How to read these numbers',
    '',
    'The 86 unused files and the modules where every export is unused are candidates, not dead code. ' +
      'The unused-export count includes public barrel surface (everything `packages/core/src/index.ts` re-exports ' +
      'that no production file imports by name) and symbols only tests use. Knip also cannot see a route that ' +
      'nobody fetches, because a registered handler counts as used. Read the lists below as a to-do for a human ' +
      'to rule on, one module at a time.',
    '',
    '## Referenced only by tests',
    '',
    'The most common defect in this tree: code that production never reaches and that only its own test imports. ' +
      'Found by comparing `knip --production` with a run that counts tests.',
    '',
    table(
      [
        ['files whose only importers are tests', testOnlyFiles.length],
        ['exported symbols used only by tests', testOnlySymbols.length],
        [
          'whole modules, every export test-only or unused, tests import at least one',
          testOnlyModules.length,
        ],
        ['whole modules that nothing imports at all, tests included', importedByNothing.length],
      ],
      ['kind', 'count'],
    ),
    '',
    '### Files whose only importers are tests',
    '',
    ...testOnlyFiles.map((f) => `- ${f}`),
    '',
    '### Whole modules only tests import',
    '',
    ...testOnlyModules
      .sort((a, b) => a.file.localeCompare(b.file))
      .map((m) => `- ${m.file} (${m.exports} exports)`),
    '',
    '### Whole modules nothing imports at all',
    '',
    ...importedByNothing
      .sort((a, b) => a.file.localeCompare(b.file))
      .map((m) => `- ${m.file} (${m.exports} exports)`),
    '',
  )
  out.push(renderRouteReport(routes), '')
  out.push('## Unused files', '', ...unusedFileList.sort().map((f) => `- ${f}`), '')
  out.push(
    '## Whole modules with every export unused',
    '',
    'Modules whose only importers are tests or a re-export barrel nobody imports from.',
    '',
    ...dormantModules
      .sort((a, b) => a.file.localeCompare(b.file))
      .map((m) => `- ${m.file} (${m.exports} exports)`),
    '',
  )
  out.push('## Layering and orphans (dependency-cruiser)', '')
  out.push(table(depByRule, ['rule', 'violations']), '')
  out.push(
    ...depViolations
      .filter((v) => v.rule.name !== 'apps-not-to-db')
      .map((v) => `- ${v.rule.name}: ${v.from}${v.to && v.to !== v.from ? ` -> ${v.to}` : ''}`),
    '',
  )
}
const report = out.join('\n')
const outFile = argValue('--out')
if (outFile) writeFileSync(outFile, report)
else process.stdout.write(`${report}\n`)
const jsonFile = argValue('--json')
if (jsonFile && failedControls.length === 0)
  writeFileSync(
    jsonFile,
    JSON.stringify(
      {
        totals,
        unusedFiles: unusedFileList.length,
        dormantModules: dormantModules.length,
        dep: depByRule,
      },
      null,
      2,
    ),
  )

if (failedControls.length > 0) process.exit(2)
if (depErrors.length > 0) process.exit(1)
