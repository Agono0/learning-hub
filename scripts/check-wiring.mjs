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
import ts from 'typescript'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CONTROLS = join(ROOT, 'tests', 'wiring-controls')
const args = process.argv.slice(2)
const argValue = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined)

function run(cmd, cmdArgs, cwd) {
  const r = spawnSync(cmd, cmdArgs, { cwd, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 })
  if (r.error) throw r.error
  return r
}

/** knip and dependency-cruiser exit non-zero when they find something; the JSON is what counts. */
function knipJson(cwd, extra = []) {
  const r = run(
    'npx',
    ['knip', '--production', '--no-progress', '--reporter', 'json', ...extra],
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
  const fixture = join(CONTROLS, 'dc-fixture')
  const cruise = cruiseJson(fixture, ['packages', 'apps'], join(ROOT, '.dependency-cruiser.cjs'))
  const v = cruise.summary.violations
  control(
    'dependency-cruiser: core importing an app is an error',
    v.some((x) => x.rule.name === 'core-not-to-apps' && x.from === 'packages/core/src/bad.ts'),
  )
  control(
    'dependency-cruiser: a clean core import is not flagged',
    !v.some((x) => x.from === 'packages/core/src/use-good.ts'),
  )
}

// ---------------------------------------------------------------- real tree
const knip = knipJson(ROOT)
const cruise = cruiseJson(ROOT, ['apps', 'packages'], '.dependency-cruiser.cjs')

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
