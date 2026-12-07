// Run: node --test scripts/verify-changed.test.mjs
//
// The command's own gate. Two kinds of case here:
//
//   - the planner's decisions, as plain functions: which file is a gate input, which workspace and
//     partition it lands in, which test covers it, what a line of the partition script means
//   - the whole command, driven end to end against a recorded partition script and a recorded test
//     runner, because the failure this tool exists to prevent is a *reporting* failure: a run the
//     box killed must never come out green
//
// The recorded output strings are the shapes `scripts/project-partition-tsc.sh` prints, taken from
// its own measured runs on a 1993 MiB box. If that script changes its output, these fail, which is
// the point: the parser is the contract between the two.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  buildReport,
  cell,
  escapeForGrep,
  formatTable,
  importedSpecifiers,
  isGateInput,
  errorLinesFrom,
  matchesInclude,
  partitionSpec,
  vitestIncludes,
  joinPath,
  parsePartitionLine,
  parseTscReport,
  parseUnionLine,
  planPartitions,
  resolveSpecifier,
  skipReason,
  summarise,
  testsForFile,
  verdictFor,
  verdictNote,
  workspaceFor,
} from './verify-changed/plan.mjs'

const WORKSPACES = [
  { name: '@learning-hub/core', dir: 'packages/core' },
  { name: '@learning-hub/db', dir: 'packages/db' },
  { name: '@learning-hub/web', dir: 'apps/web' },
]

/** A real line from the partition script: a core partition the box killed at its peak. */
const KILLED =
  'partition=core/src files=1489 program=2911 exit=137 wall=16.0s peakRSS=1689MB (kernel kill: report did-not-fit with this peak)'

/** A real line: a one-component web run that fitted. */
const FITTED =
  'partition=web:src/components/diagnostics files=1 program=2911 exit=0 wall=12.3s peakRSS=1493MB'

/** The line as the script prints it now: `tsc_exit=`, the compiler's code for this partition. */
const RENAMED =
  'partition=web:src/components/diagnostics files=1 program=2911 tsc_exit=0 wall=12.3s peakRSS=1493MB'

/** A real line: a pattern that matched nothing in the project's resolved list. */
const MATCHED_NOTHING = 'partition=ghost files=0 MATCHED-NOTHING pattern=nothing/here'

/** A real line: the union the script prints after its partitions. */
const UNION =
  'union: partitions_sum=1490 distinct=1490 project=7575 missing=6085 duplicate_files=0 max_peak=1689MB compiler=native(Version 7.0.2) heap=inert box_ram=1993MB'

test('a gate input is a source file that is not a dotfile', () => {
  assert.equal(isGateInput('packages/core/src/a.ts'), true)
  assert.equal(isGateInput('apps/web/src/a.tsx'), true)
  assert.equal(isGateInput('scripts/a.mjs'), true)
  assert.equal(isGateInput('scripts/a.cjs'), true)
  assert.equal(
    isGateInput('packages/core/tests/.translator-shape.ts'),
    false,
    'a dotfile fails on purpose',
  )
  assert.equal(isGateInput('docs/a.md'), false)
  assert.equal(isGateInput('package.json'), false)
  assert.equal(isGateInput('node_modules/x/index.ts'), false)
  assert.equal(isGateInput(''), false)
})

test('a skipped file carries the reason it was skipped', () => {
  assert.equal(skipReason('docs/a.md'), 'not a TypeScript or JavaScript file')
  assert.equal(skipReason('packages/core/tests/.translator-shape.ts'), 'dotfile')
  assert.equal(skipReason('node_modules/x/index.ts'), 'installed dependency')
  assert.equal(skipReason('packages/core/src/a.ts'), '')
})

test('a file belongs to the nearest workspace, not the first one that matches', () => {
  const nested = [...WORKSPACES, { name: '@learning-hub/web-e2e', dir: 'apps/web/e2e' }]
  assert.equal(workspaceFor('apps/web/src/a.ts', WORKSPACES).name, '@learning-hub/web')
  assert.equal(workspaceFor('apps/web/e2e/x/a.ts', nested).name, '@learning-hub/web-e2e')
  assert.equal(workspaceFor('scripts/a.mjs', WORKSPACES), null)
})

test('a path is escaped before it becomes a grep pattern', () => {
  assert.equal(
    escapeForGrep('apps/web/app/api/cards/[id]/route.ts'),
    'apps/web/app/api/cards/\\[id\\]/route\\.ts',
  )
  assert.equal(escapeForGrep('a+b/(c).ts'), 'a\\+b/\\(c\\)\\.ts')
})

test('small directories group, big ones do not', () => {
  const files = [
    'apps/web/src/components/diagnostics/a.tsx',
    'apps/web/src/components/diagnostics/b.tsx',
    'packages/core/src/observability/c.ts',
    'packages/core/src/observability/d.ts',
    'packages/core/src/observability/e.ts',
  ]
  const counts = {
    'apps/web/src/components/diagnostics': 2,
    'packages/core/src/observability': 900,
  }
  const { partitions } = planPartitions(files, WORKSPACES, {
    maxGroupFiles: 24,
    countFilesUnder: (dir) => counts[dir] ?? 0,
  })
  const web = partitions.find((partition) => partition.workspace.name === '@learning-hub/web')
  assert.equal(web.files.length, 2, 'two files in a small directory share one run')
  assert.equal(web.grouped, true)
  assert.equal(web.pattern, 'apps/web/src/components/diagnostics/')
  const core = partitions.filter((partition) => partition.workspace.name === '@learning-hub/core')
  assert.equal(core.length, 3, 'a 900-file directory is one run per file, which is what fits')
  assert.equal(core[0].files.length, 1)
  assert.ok(core[0].pattern.endsWith('c\\.ts'), `pattern names the file: ${core[0].pattern}`)
})

test('a file outside every workspace is reported, not silently dropped', () => {
  const { partitions, unowned } = planPartitions(
    ['scripts/x.mjs', 'packages/core/src/a.ts'],
    WORKSPACES,
  )
  assert.deepEqual(unowned, ['scripts/x.mjs'])
  assert.equal(partitions.length, 1)
})

test('paths collapse without touching the filesystem', () => {
  assert.equal(joinPath('apps/web/src', './a.ts'), 'apps/web/src/a.ts')
  assert.equal(joinPath('apps/web/src/components', '../lib/a.ts'), 'apps/web/src/lib/a.ts')
  assert.equal(joinPath('apps/web', '../../packages/core/src'), 'packages/core/src')
})

test('an import resolves through the three forms the repo uses', () => {
  const context = { workspaces: WORKSPACES, aliases: { '@/': 'apps/web/src' } }
  assert.equal(
    resolveSpecifier('../src/observability/a', 'packages/core/tests/a.test.ts', context),
    'packages/core/src/observability/a.ts',
  )
  assert.equal(
    resolveSpecifier('@learning-hub/core/observability/a', 'apps/web/src/page.tsx', context),
    'packages/core/observability/a.ts',
  )
  assert.equal(
    resolveSpecifier('@/components/x', 'apps/web/src/page.tsx', context),
    'apps/web/src/components/x.ts',
  )
  assert.equal(resolveSpecifier('react', 'apps/web/src/page.tsx', context), null)
})

test('every import form the repo writes is found', () => {
  const text = `
    import { a } from './a'
    import './side-effect.css'
    const b = await import('./b')
    const c = require('./c')
  `
  assert.deepEqual(importedSpecifiers(text).sort(), ['./a', './b', './c', './side-effect.css'])
})

test('a test covers a file it imports, and a file it is named after', () => {
  const index = [
    {
      file: 'packages/core/tests/a.test.ts',
      workspace: '@learning-hub/core',
      imports: ['../src/observability/a'],
    },
    {
      file: 'apps/web/tests/spec-registry-view.test.tsx',
      workspace: '@learning-hub/web',
      imports: ['@/components/diagnostics/spec-registry-view'],
    },
    { file: 'apps/web/tests/other.test.ts', workspace: '@learning-hub/web', imports: ['react'] },
    {
      file: 'packages/core/tests/index-shape.test.ts',
      workspace: '@learning-hub/core',
      imports: [],
    },
  ]
  const context = { workspaces: WORKSPACES, aliases: { '@/': 'apps/web/src' } }
  assert.deepEqual(testsForFile('packages/core/src/observability/a.ts', index, context), [
    'packages/core/tests/a.test.ts',
  ])
  assert.deepEqual(
    testsForFile('apps/web/src/components/diagnostics/spec-registry-view.tsx', index, context),
    ['apps/web/tests/spec-registry-view.test.tsx'],
  )
  assert.deepEqual(testsForFile('packages/core/src/nobody.ts', index, context), [])
  assert.deepEqual(testsForFile('apps/web/tests/other.test.ts', index, context), [
    'apps/web/tests/other.test.ts',
  ])
  assert.deepEqual(
    testsForFile('packages/core/src/index.ts', index, context),
    [],
    'a stem every package has identifies nothing: index-… tests are not this index.ts',
  )
})

test('a partition line is read into numbers, not trusted as a whole', () => {
  const killed = parsePartitionLine(KILLED)
  assert.equal(killed.name, 'core/src')
  assert.equal(killed.files, 1489)
  assert.equal(killed.program, 2911)
  assert.equal(killed.exit, 137)
  assert.equal(killed.wall, 16)
  assert.equal(killed.peakRssMb, 1689)
  assert.match(killed.note, /kernel kill/)

  const fitted = parsePartitionLine(FITTED)
  assert.equal(fitted.exit, 0)
  assert.equal(fitted.peakRssMb, 1493)

  const nothing = parsePartitionLine(MATCHED_NOTHING)
  assert.equal(nothing.matchedNothing, true)
  assert.equal(nothing.exit, null)

  assert.equal(parsePartitionLine('some other line'), null)
  // `tsc_exit=` is the field the script prints now; `exit=` is what older logs carry, and both must
  // read the same, or a run recorded before the rename reads as a run that never compiled.
  assert.equal(parsePartitionLine(RENAMED).exit, 0)
  assert.equal(parsePartitionLine(RENAMED).files, 1)
})

test('the union line says what the run did not cover', () => {
  const union = parseUnionLine(UNION)
  assert.equal(union.project, 7575)
  assert.equal(union.distinct, 1490)
  assert.equal(union.missing, 6085)
  assert.equal(union.maxPeakMb, 1689)
  // The whole version, not the half before the space: the gate has to name the compiler it ran.
  assert.equal(union.compiler, 'native(Version 7.0.2)')
  assert.equal(union.heap, 'inert')
  assert.equal(union.boxRam, '1993MB')
  assert.equal(parseUnionLine('partition=core/src files=1'), null)
})

test('a diagnostics block belongs to the partition above it', () => {
  const stdout = [
    'partition=a files=1 program=2 exit=1 wall=1.0s peakRSS=900MB',
    '--- a diagnostics (last 15 lines of /tmp/part-a.log) ---',
    'src/x.ts(3,4): error TS2322: nope',
    'partition=b files=1 program=2 exit=0 wall=1.0s peakRSS=900MB',
    UNION,
  ].join('\n')
  const report = parseTscReport(stdout)
  assert.equal(report.partitions.length, 2)
  assert.deepEqual(report.partitions[0].diagnostics, ['src/x.ts(3,4): error TS2322: nope'])
  assert.deepEqual(report.partitions[1].diagnostics, [])
  assert.equal(report.union.project, 7575)
})

test('a kill is did-not-fit, a timeout is timed-out, an error is fail', () => {
  assert.equal(verdictFor(0), 'pass')
  assert.equal(verdictFor(137), 'did-not-fit')
  assert.equal(verdictFor(134), 'did-not-fit')
  assert.equal(verdictFor(135), 'did-not-fit')
  assert.equal(verdictFor(124), 'timed-out')
  assert.equal(verdictFor(1), 'fail')
  assert.equal(verdictFor(2), 'fail')
  assert.match(verdictNote(137), /did not fit/)
  assert.equal(verdictNote(0), '')
  assert.equal(verdictNote(1, 'exited 1'), 'exited 1')
})

test('a run that did not finish never adds up to a pass', () => {
  const pass = summarise([{ verdict: 'pass' }, { verdict: 'pass' }])
  assert.equal(pass.verdict, 'pass')
  assert.equal(pass.exitCode, 0)
  assert.equal(pass.verified, true)

  const unverified = summarise([{ verdict: 'pass' }, { verdict: 'did-not-fit' }])
  assert.equal(unverified.verdict, 'did-not-fit')
  assert.equal(
    unverified.exitCode,
    2,
    'a script that only checks for zero must not read this as green',
  )
  assert.equal(unverified.verified, false)

  const notRun = summarise([{ verdict: 'pass' }, { verdict: 'not-run' }])
  assert.equal(notRun.verdict, 'did-not-fit')
  assert.equal(notRun.exitCode, 2)

  const failed = summarise([{ verdict: 'did-not-fit' }, { verdict: 'fail' }])
  assert.equal(failed.verdict, 'fail', 'a code failure outranks a box limit')
  assert.equal(failed.exitCode, 1)
  assert.equal(failed.failed, 1)
  assert.equal(failed.unverified, 1)
})

test('the table cuts a path from the left, so the filename survives', () => {
  assert.equal(cell('abcdefghij', 6, { from: 'end' }), '…fghij')
  assert.equal(cell('ab', 4), 'ab  ')
  const table = formatTable([
    {
      file: 'apps/web/src/components/diagnostics/verify-changed-view.tsx',
      package: '@learning-hub/web',
      partition: 'web:src/components/diagnostics',
      exit: 137,
      peakRssMb: 1692,
      verdict: 'did-not-fit',
    },
    {
      file: 'packages/core/src/observability/spec-honesty.ts',
      package: '@learning-hub/core',
      partition: 'core:src/observability',
      exit: 0,
      peakRssMb: 1493,
      verdict: 'pass',
    },
  ])
  assert.match(table, /file\s+package\s+partition\s+exit\s+peak\s+verdict/)
  assert.match(table, /did-not-fit/)
  assert.match(table, /1692MB/)
  assert.match(table, /verify-changed-view\.tsx/)
  assert.equal(formatTable([]), 'nothing to verify: no changed file is a gate input\n')
})

test('the report says whether the branch was verified at all', () => {
  const report = buildReport({
    base: 'origin/main',
    head: 'HEAD',
    changed: 3,
    rows: [
      {
        file: 'a.ts',
        package: '@learning-hub/core',
        partition: 'core:a',
        exit: 137,
        peakRssMb: 1692,
        verdict: 'did-not-fit',
      },
    ],
    skipped: [{ file: 'docs/x.md', why: 'not a TypeScript or JavaScript file' }],
    union: parseUnionLine(UNION),
    tests: { rows: [], skipped: [], notRun: [] },
    generatedAt: '2026-12-03T00:00:00.000Z',
  })
  assert.equal(report.schema, 'verify-changed/1')
  assert.equal(report.summary.verdict, 'did-not-fit')
  assert.equal(report.summary.verified, false, 'the panel reads this field, not the row colours')
  assert.equal(report.union.project, 7575)
  assert.match(report.limits.join(' '), /duplicate identifier/)
})

/**
 * End to end: the real command, a recorded partition script, a recorded test runner.
 *
 * This is the case that matters. The command's job is to turn a killed run into a `did-not-fit` row
 * and a non-zero exit, and the only way to know it does that is to run it.
 */
function fakeScript(body) {
  const dir = mkdtempSync(join(tmpdir(), 'verify-changed-'))
  const file = join(dir, 'fake-tsc.sh')
  writeFileSync(file, `#!/bin/bash\n${body}\n`, { mode: 0o755 })
  return { dir, file }
}

function runCli(args) {
  const out = execFileSync('node', ['scripts/verify-changed.mjs', ...args], {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return out
}

test('end to end: a killed partition exits 2 and says not verified', () => {
  const fake = fakeScript(`echo '${KILLED}'\necho '${UNION}'`)
  const dir = mkdtempSync(join(tmpdir(), 'verify-changed-report-'))
  const report = join(dir, 'report.json')
  let status = 0
  let stdout = ''
  try {
    stdout = runCli([
      '--files',
      'packages/core/src/observability/spec-honesty.ts',
      '--tsc-script',
      fake.file,
      '--skip-tests',
      '--no-uncommitted',
      '--report',
      report,
    ])
  } catch (error) {
    status = error.status
    stdout = error.stdout
  }
  assert.equal(status, 2, 'a killed run must not exit 0')
  assert.match(stdout, /NOT VERIFIED/)
  assert.match(stdout, /did-not-fit/)
  const written = JSON.parse(readFileSync(report, 'utf8'))
  assert.equal(written.summary.verified, false)
  assert.equal(written.rows[0].verdict, 'did-not-fit')
  assert.equal(written.rows[0].peakRssMb, 1689)
})

test('end to end: a clean partition exits 0 and says verified', () => {
  const fake = fakeScript(`echo '${FITTED}'\necho '${UNION}'`)
  const dir = mkdtempSync(join(tmpdir(), 'verify-changed-report-'))
  const report = join(dir, 'report.json')
  const stdout = runCli([
    '--files',
    'packages/core/src/observability/spec-honesty.ts',
    '--tsc-script',
    fake.file,
    '--skip-tests',
    '--no-uncommitted',
    '--report',
    report,
  ])
  assert.match(stdout, /PASS/)
  const written = JSON.parse(readFileSync(report, 'utf8'))
  assert.equal(written.summary.verified, true)
  assert.equal(written.rows[0].verdict, 'pass')
})

test('end to end: a type error exits 1 and prints the compiler line', () => {
  const fake = fakeScript(
    [
      `echo 'partition=core:src files=1 program=2 exit=1 wall=1.0s peakRSS=900MB'`,
      `echo '--- core:src diagnostics (last 15 lines of /tmp/part-core.log) ---'`,
      `echo 'src/x.ts(3,4): error TS2322: Type string is not assignable to type number.'`,
      `echo '${UNION}'`,
    ].join('\n'),
  )
  const dir = mkdtempSync(join(tmpdir(), 'verify-changed-report-'))
  const report = join(dir, 'report.json')
  let status = 0
  let stdout = ''
  try {
    stdout = runCli([
      '--files',
      'packages/core/src/observability/spec-honesty.ts',
      '--tsc-script',
      fake.file,
      '--skip-tests',
      '--no-uncommitted',
      '--report',
      report,
    ])
  } catch (error) {
    status = error.status
    stdout = error.stdout
  }
  assert.equal(status, 1)
  assert.match(stdout, /FAIL/)
  assert.match(stdout, /error TS2322/)
  const written = JSON.parse(readFileSync(report, 'utf8'))
  assert.equal(written.rows[0].verdict, 'fail')
  assert.equal(written.summary.verified, false)
})

test('end to end: a dry run prints the plan and runs nothing', () => {
  const stdout = runCli([
    '--files',
    'packages/core/src/observability/spec-honesty.ts,apps/web/src/components/diagnostics/spec-registry-view.tsx',
    '--dry-run',
    '--no-uncommitted',
  ])
  assert.match(stdout, /dry run/)
  assert.match(stdout, /partition core:src\/observability/)
  assert.match(stdout, /project-partition-tsc\.sh packages\/core/)
})

test('end to end: a script that could not compile anything is not-run, never green', () => {
  const fake = fakeScript(
    `echo 'no tsc binary at node_modules/@typescript/typescript-linux-x64/lib/tsc' >&2\nexit 2`,
  )
  const dir = mkdtempSync(join(tmpdir(), 'verify-changed-report-'))
  const report = join(dir, 'report.json')
  let status = 0
  let stdout = ''
  try {
    stdout = runCli([
      '--files',
      'packages/core/src/observability/spec-honesty.ts',
      '--tsc-script',
      fake.file,
      '--skip-tests',
      '--no-uncommitted',
      '--report',
      report,
    ])
  } catch (error) {
    status = error.status
    stdout = error.stdout
  }
  assert.equal(status, 2)
  assert.match(stdout, /NOT VERIFIED/)
  const written = JSON.parse(readFileSync(report, 'utf8'))
  assert.equal(written.rows[0].verdict, 'not-run')
  assert.match(written.rows[0].note, /did not compile anything/)
})

test('end to end: a script outside every workspace pulls no tests', () => {
  const stdout = runCli([
    '--files',
    'scripts/verify-changed/plan.mjs,packages/core/src/observability/spec-honesty.ts',
    '--dry-run',
    '--json',
    '--no-uncommitted',
  ])
  const plan = JSON.parse(stdout)
  assert.equal(plan.gated, 2)
  assert.deepEqual(
    plan.coverage.map((entry) => entry.file),
    ['packages/core/src/observability/spec-honesty.ts'],
    'plan.mjs is unowned: its stem means nothing across the repo',
  )
  assert.match(
    plan.skipped.map((entry) => entry.file).join(','),
    /scripts\/verify-changed\/plan\.mjs/,
  )
})

test('the partition name handed to the script has no slash or colon', () => {
  const spec = partitionSpec({ name: 'core:src/capture', pattern: 'packages/core/src/capture/' })
  assert.equal(spec, 'core_src_capture=packages/core/src/capture/')
})

test('a vitest include is read, and a path is matched against it', () => {
  const globs = vitestIncludes(`export default { test: { include: ['tests/**/*.test.ts'], x: 1 } }`)
  assert.deepEqual(globs, ['tests/**/*.test.ts'])
  assert.equal(matchesInclude('tests/a.test.ts', globs), true)
  assert.equal(matchesInclude('tests/deep/a.test.ts', globs), true)
  assert.equal(matchesInclude('tests/a.test.tsx', globs), false)
  assert.equal(matchesInclude('src/a.test.ts', globs), false)
})

test('end to end: the script gets a name=pattern argument and a missing exit is not-run', () => {
  // Behaves like the real script: a name with a slash in it crashes before compiling and prints a
  // partition line with no exit. A fake that echoes a fixed line cannot catch that.
  const fake = fakeScript(
    `case "$2" in\n  [A-Za-z0-9._-]*=*) ;;\n  *) echo 'partition=bad files=1 program= ' ; exit 1 ;;\nesac\ncase "$2" in\n  *[/:]*=*) echo 'partition=bad files=1 program= ' ; exit 1 ;;\nesac\necho '${FITTED}'\necho '${UNION}'`,
  )
  const report = join(mkdtempSync(join(tmpdir(), 'verify-changed-report-')), 'report.json')
  runCli([
    '--files',
    'packages/core/src/observability/spec-honesty.ts',
    '--tsc-script',
    fake.file,
    '--skip-tests',
    '--no-uncommitted',
    '--report',
    report,
  ])
  assert.equal(JSON.parse(readFileSync(report, 'utf8')).rows[0].verdict, 'pass')

  const bare = fakeScript(`echo 'partition=x files=1 program= '\nexit 1`)
  let stdout = ''
  try {
    runCli([
      '--files',
      'packages/core/src/observability/spec-honesty.ts',
      '--tsc-script',
      bare.file,
      '--skip-tests',
      '--no-uncommitted',
      '--report',
      report,
    ])
  } catch (error) {
    stdout = error.stdout
  }
  assert.match(stdout, /not-run/)
  const written = JSON.parse(readFileSync(report, 'utf8'))
  assert.equal(written.rows[0].verdict, 'not-run')
  assert.equal(written.summary.verified, false)
})

test('end to end: the union line carries the highest peak of every partition, not the last', () => {
  const fake = fakeScript(
    `case "$2" in\n  *capture*) peak=218 ;;\n  *) peak=14 ;;\nesac\necho 'partition=p files=1 program=9 exit=0 wall=1.0s peakRSS='$peak'MB'\necho 'union: partitions_sum=1 distinct=1 project=9 missing=8 duplicate_files=0 max_peak='$peak'MB compiler=native(Version 7.0.2) heap=inert box_ram=1993MB'`,
  )
  const report = join(mkdtempSync(join(tmpdir(), 'verify-changed-report-')), 'report.json')
  const stdout = runCli([
    '--files',
    'packages/core/src/observability/spec-honesty.ts,packages/core/src/capture/mail-address.ts',
    '--tsc-script',
    fake.file,
    '--skip-tests',
    '--no-uncommitted',
    '--report',
    report,
  ])
  assert.match(stdout, /max peak 218MB/)
})

test('end to end: a test the runner will not load is not-run, not a failure', () => {
  const fake = fakeScript(`echo '${FITTED}'\necho '${UNION}'`)
  const report = join(mkdtempSync(join(tmpdir(), 'verify-changed-report-')), 'report.json')
  const stdout = runCli([
    '--files',
    'apps/web/tests/verify-changed-view.test.tsx',
    '--tsc-script',
    fake.file,
    '--no-uncommitted',
    '--report',
    report,
  ])
  const written = JSON.parse(readFileSync(report, 'utf8'))
  assert.equal(written.tests.rows.length, 0)
  assert.equal(written.tests.notRun.length, 1)
  assert.match(written.tests.notRun[0].why, /outside the runner's include/)
  assert.match(stdout, /tests not run/)
})

test('end to end: a failed partition shows the compiler errors, not the tail of the file list', () => {
  const fake = fakeScript(
    `name="\${2%%=*}"\nprintf 'src/a.ts(1,1): error TS2308: dup name\\n/x/y.d.ts\\n/x/z.d.ts\\n' > /tmp/part-$name.log\necho 'partition='$name' files=1 program=3 exit=1 wall=0.1s peakRSS=9MB'\necho '--- '$name' diagnostics (last 15 lines) ---'\necho /x/z.d.ts\necho '${UNION}'`,
  )
  const report = join(mkdtempSync(join(tmpdir(), 'verify-changed-report-')), 'report.json')
  let stdout = ''
  try {
    runCli([
      '--files',
      'packages/core/src/observability/spec-honesty.ts',
      '--tsc-script',
      fake.file,
      '--skip-tests',
      '--no-uncommitted',
      '--report',
      report,
    ])
  } catch (error) {
    stdout = error.stdout
  }
  assert.match(stdout, /error TS2308: dup name/)
  assert.doesNotMatch(stdout, /z\.d\.ts/)
  assert.equal(errorLinesFrom('a\nb.ts(1,1): error TS1: x\nc').length, 1)
  rmSync('/tmp/part-core_src_observability.log', { force: true })
})

test('end to end: errors from an older run of the same partition are never shown (stale log, different name)', () => {
  const log = '/tmp/part-core_src_observability.log'
  writeFileSync(log, 'src/old.ts(1,1): error TS9999: from an earlier run\n')
  const old = new Date(Date.now() - 3600_000)
  utimesSync(log, old, old)
  const fake = fakeScript(
    `echo 'partition=core_src_observability files=1 program=3 exit=1 wall=0.1s peakRSS=9MB'\necho 'real diagnostic line'`,
  )
  const report = join(mkdtempSync(join(tmpdir(), 'verify-changed-report-')), 'report.json')
  let stdout = ''
  try {
    runCli([
      '--files',
      'packages/core/src/observability/spec-honesty.ts',
      '--tsc-script',
      fake.file,
      '--skip-tests',
      '--no-uncommitted',
      '--report',
      report,
    ])
  } catch (error) {
    stdout = error.stdout
  }
  assert.doesNotMatch(stdout, /TS9999/)
  rmSync(log, { force: true })
})

test('end to end: each run names its partition log differently, so two runs cannot share one', () => {
  const seen = join(mkdtempSync(join(tmpdir(), 'verify-changed-names-')), 'names.txt')
  const fake = fakeScript(`echo "$2" >> ${seen}\necho '${FITTED}'\necho '${UNION}'`)
  const args = [
    '--files',
    'packages/core/src/observability/spec-honesty.ts',
    '--tsc-script',
    fake.file,
    '--skip-tests',
    '--no-uncommitted',
  ]
  runCli(args)
  runCli(args)
  const names = readFileSync(seen, 'utf8')
    .trim()
    .split('\n')
    .map((line) => line.split('=')[0])
  assert.equal(names.length, 2)
  assert.notEqual(names[0], names[1])
  assert.match(names[0], /^core_src_observability-\d+-\d+$/)
})

test('end to end: a run leaves no partition log behind, whatever its verdict', () => {
  const seen = join(mkdtempSync(join(tmpdir(), 'verify-changed-logs-')), 'logs.txt')
  const fake = fakeScript(
    `name="\${2%%=*}"\necho /tmp/part-$name.log >> ${seen}\necho x > /tmp/part-$name.log\necho '${FITTED}'\necho '${UNION}'`,
  )
  runCli([
    '--files',
    'packages/core/src/observability/spec-honesty.ts',
    '--tsc-script',
    fake.file,
    '--skip-tests',
    '--no-uncommitted',
  ])
  const logs = readFileSync(seen, 'utf8').trim().split('\n')
  assert.equal(logs.length, 1)
  assert.equal(existsSync(logs[0]), false, `${logs[0]} was left behind by a passing run`)
})
