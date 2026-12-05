#!/usr/bin/env node
/**
 * One command for "does my branch hold up": the typecheck and the tests that cover what it changed.
 *
 * Run via `npm run verify:changed`, or `node scripts/verify-changed.mjs --base origin/main`.
 *
 * Why this exists. Every lane on this repo has had to rebuild the same scaffolding by hand: a
 * scratch tsconfig for the files it touched, the discovery that `NODE_OPTIONS=--max-old-space-size`
 * is inert with the native compiler, a hunt for `scripts/project-partition-tsc.sh`, and a temporary
 * test harness inside another package because the web app's vitest run dies with SIGBUS on a small
 * box. That is hours per lane, repeated, and the scratch configs that came out of it should never
 * have been written down, let alone shipped.
 *
 * What it does, in order:
 *   1. reads the files the branch changed (merge-base against --base, plus uncommitted work)
 *   2. maps each to its workspace and groups them into partitions
 *   3. runs `scripts/project-partition-tsc.sh` once per partition, as it is, never a copy
 *   4. finds the test files that cover the changed files and runs those, through the workspace's
 *      own vitest
 *   5. prints one table - file, partition, exit, peak RSS, verdict - and writes the same thing as
 *      JSON for the `/diagnostics/verify` panel
 *
 * What it refuses to do:
 *   - print a false green. A run the box killed (137, 134, 135) is `did-not-fit`; a run that never
 *     finished is `timed-out`; a test command that could not start is `not-run`. None of those is a
 *     pass, none of them exits 0, and the report carries `verified: false`.
 *   - trust the partition script's exit code. A changed-file run is always a partial run, and that
 *     script exits 1 on a partial run by design because its union line reports the project files no
 *     partition covered. The per-partition `exit=` lines are the verdict; the exit code is not.
 *   - edit anything. It writes one file, `.verify-changed/report.json`, which is gitignored.
 *
 * Usage:
 *   node scripts/verify-changed.mjs [--base <ref>] [--head <ref>] [--files a,b]
 *                                   [--no-uncommitted] [--skip-tests] [--dry-run]
 *                                   [--json] [--report <path>] [--max-group-files 24]
 *                                   [--max-tests 40] [--timeout-minutes 20]
 *                                   [--tsc-script <path>] [--test-runner <command>]
 *
 * `--tsc-script` and `--test-runner` exist so the command's own tests can drive it with recorded
 * output instead of a compiler; the defaults are the real script and `npx vitest run`.
 */
import { execFileSync, spawn } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { readWorkspaces } from './ci-changes.mjs'
import {
  GATE_EXTENSION,
  TEST_FILE,
  buildReport,
  formatTable,
  isGateInput,
  errorLinesFrom,
  matchesInclude,
  partitionSpec,
  vitestIncludes,
  planPartitions,
  skipReason,
  summarise,
  testsForFile,
  verdictFor,
  verdictNote,
  importedSpecifiers,
  parseTscReport,
  workspaceFor,
} from './verify-changed/plan.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const REPORT_PATH = '.verify-changed/report.json'
const MAX_OUTPUT_LINES = 15

function parseArgs(argv) {
  const args = {
    base: 'origin/main',
    head: 'HEAD',
    uncommitted: true,
    skipTests: false,
    dryRun: false,
    json: false,
    report: REPORT_PATH,
    maxGroupFiles: 24,
    maxTests: 40,
    timeoutMinutes: 20,
    tscScript: 'scripts/project-partition-tsc.sh',
    testRunner: 'npx vitest run',
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--base') args.base = argv[++i]
    else if (a === '--head') args.head = argv[++i]
    else if (a === '--files')
      args.files = argv[++i]
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean)
    else if (a === '--no-uncommitted') args.uncommitted = false
    else if (a === '--skip-tests') args.skipTests = true
    else if (a === '--dry-run') args.dryRun = true
    else if (a === '--json') args.json = true
    else if (a === '--report') args.report = argv[++i]
    else if (a === '--max-group-files') args.maxGroupFiles = Number(argv[++i])
    else if (a === '--max-tests') args.maxTests = Number(argv[++i])
    else if (a === '--timeout-minutes') args.timeoutMinutes = Number(argv[++i])
    else if (a === '--tsc-script') args.tscScript = argv[++i]
    else if (a === '--test-runner') args.testRunner = argv[++i]
    else throw new Error(`unknown argument: ${a}`)
  }
  return args
}

/** The files the branch changed: what the merge-base diff says, plus work that is not committed. */
export function changedFiles({ base, head, uncommitted, files }) {
  if (files) return [...new Set(files)]
  const diff = (from, to) =>
    execFileSync('git', ['diff', '--name-only', '--no-renames', '--diff-filter=ACMR', from, to], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
      .split('\n')
      .filter(Boolean)
  const out = new Set()
  let baseRef = base
  try {
    baseRef = execFileSync('git', ['merge-base', base, head], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim()
  } catch {
    // No usable base (a shallow clone, a branch that never met main): fall back to the given ref so
    // the run is slow and correct rather than fast and empty.
    baseRef = base
  }
  for (const file of diff(baseRef, head)) out.add(file)
  if (uncommitted) {
    try {
      const dirty = execFileSync(
        'git',
        ['diff', '--name-only', '--no-renames', '--diff-filter=ACMR', 'HEAD'],
        {
          cwd: ROOT,
          encoding: 'utf8',
          maxBuffer: 64 * 1024 * 1024,
        },
      )
        .split('\n')
        .filter(Boolean)
      for (const file of dirty) out.add(file)
    } catch {
      // Nothing staged or unstaged, or no HEAD yet: the committed diff above is the answer.
    }
    try {
      const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], {
        cwd: ROOT,
        encoding: 'utf8',
      })
        .split('\n')
        .filter(Boolean)
      for (const file of untracked) out.add(file)
    } catch {
      // Not a repository we can ask: the diff above is still the answer.
    }
  }
  return [...out].filter((file) => existsSync(join(ROOT, file)))
}

/** How many source files a directory holds, for the grouping rule. */
function countFilesUnder(dir) {
  let count = 0
  const walk = (current, depth) => {
    if (depth > 8) return
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
      const full = join(current, entry.name)
      if (entry.isDirectory()) walk(full, depth + 1)
      else if (GATE_EXTENSION.test(entry.name)) count += 1
    }
  }
  walk(join(ROOT, dir), 0)
  return count
}

/** `@/*` and friends, read from each workspace's own tsconfig so the resolver matches the compiler. */
function loadAliases(workspaces) {
  const aliases = {}
  for (const workspace of workspaces) {
    const file = join(ROOT, workspace.dir, 'tsconfig.json')
    if (!existsSync(file)) continue
    let config
    try {
      config = JSON.parse(
        readFileSync(file, 'utf8')
          .replace(/^\s*\/\/.*$/gm, '')
          .replace(/\/\*[\s\S]*?\*\//g, ''),
      )
    } catch {
      continue
    }
    for (const [prefix, targets] of Object.entries(config.compilerOptions?.paths ?? {})) {
      const target = targets?.[0]
      if (!target || !prefix.endsWith('/*')) continue
      const dir = join(workspace.dir, target.replace(/^\.\//, '').replace(/\/\*$/, ''))
      aliases[prefix.slice(0, -1)] = dir
    }
  }
  return aliases
}

/** The error lines of a failed partition, read from the script's own log. Null when there are none. */
function compilerErrors(partition, exit, startedAtMs, runId) {
  const name = partitionSpec(partition, runId).split('=')[0]
  const log = `/tmp/part-${name}.log`
  try {
    // Only a failed run has errors to show. A log older than this run belongs to an earlier run of
    // the same partition and is never shown.
    if (!exit || exit >= 128 || statSync(log).mtimeMs < startedAtMs - 1000) return null
    const lines = errorLinesFrom(readFileSync(log, 'utf8'))
    return lines.length ? lines : null
  } catch {
    return null
  } finally {
    // The name is unique to this run, so nothing else will read it: a pass or a kill must not leave it.
    rmSync(log, { force: true })
  }
}

/** Every test file in a workspace, with the specifiers it imports. */
function buildTestIndex(workspaces) {
  const index = []
  for (const workspace of workspaces) {
    const walk = (dir, depth) => {
      if (depth > 8) return
      let entries
      try {
        entries = readdirSync(join(ROOT, dir), { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
        const full = `${dir}/${entry.name}`
        if (entry.isDirectory()) {
          walk(full, depth + 1)
          continue
        }
        if (!TEST_FILE.test(entry.name)) continue
        let imports = []
        try {
          imports = importedSpecifiers(readFileSync(join(ROOT, full), 'utf8'))
        } catch {
          imports = []
        }
        index.push({ file: full, workspace: workspace.name, imports })
      }
    }
    walk(workspace.dir, 0)
  }
  return index
}

/**
 * Run one child process and report its exit, wall time and peak RSS.
 *
 * Peak RSS is sampled from `/proc/<pid>/status` for the child and every descendant, because the
 * number that decides fit is the whole process tree, not the wrapper: `vitest` runs workers, and
 * the compiler is spawned by a shell. `/usr/bin/time` is not installed on the box this is for.
 */
function runChild(command, argv, { cwd, timeoutMinutes }) {
  return new Promise((resolve) => {
    const started = Date.now()
    const child = spawn(command, argv, { cwd, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    let peakKb = 0
    const timer = setInterval(() => {
      peakKb = Math.max(peakKb, treePeakKb(child.pid))
    }, 120)
    const deadline = setTimeout(
      () => {
        child.kill('SIGKILL')
      },
      Math.max(1, timeoutMinutes) * 60_000,
    )
    child.stdout.on('data', (chunk) => {
      stdout += chunk
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk
    })
    child.on('error', (error) => {
      clearInterval(timer)
      clearTimeout(deadline)
      resolve({
        exit: null,
        stdout,
        stderr: `${stderr}\n${error.message}`,
        wall: 0,
        peakRssMb: 0,
        spawnFailed: true,
      })
    })
    child.on('close', (code, signal) => {
      clearInterval(timer)
      clearTimeout(deadline)
      const exit = code === null ? 128 + signalNumber(signal) : code
      resolve({
        exit,
        stdout,
        stderr,
        wall: (Date.now() - started) / 1000,
        peakRssMb: Math.round(peakKb / 1024),
        spawnFailed: false,
      })
    })
  })
}

const SIGNALS = { SIGKILL: 9, SIGABRT: 6, SIGBUS: 7, SIGSEGV: 11, SIGTERM: 15 }
function signalNumber(signal) {
  return SIGNALS[signal] ?? 0
}

/** The highest `VmHWM` in a process tree, in kB. */
function treePeakKb(pid) {
  if (!pid) return 0
  const tree = new Set([pid])
  let grew = true
  while (grew) {
    grew = false
    let entries = []
    try {
      entries = readdirSync('/proc')
    } catch {
      return 0
    }
    for (const entry of entries) {
      if (!/^\d+$/.test(entry)) continue
      const child = Number(entry)
      if (tree.has(child)) continue
      try {
        const stat = readFileSync(`/proc/${entry}/stat`, 'utf8')
        const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1])
        if (tree.has(ppid)) {
          tree.add(child)
          grew = true
        }
      } catch {
        // A process that exited between the listing and the read: nothing to add.
      }
    }
  }
  let peak = 0
  for (const entry of tree) {
    try {
      const status = readFileSync(`/proc/${entry}/status`, 'utf8')
      const match = status.match(/VmHWM:\s+(\d+) kB/)
      if (match) peak = Math.max(peak, Number(match[1]))
    } catch {
      // Gone already; the sample it left is the one we have.
    }
  }
  return peak
}

function tail(text, lines = MAX_OUTPUT_LINES) {
  return String(text ?? '')
    .split('\n')
    .filter(Boolean)
    .slice(-lines)
    .join('\n')
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const workspaces = readWorkspaces(ROOT)
  const aliases = loadAliases(workspaces)
  const changed = changedFiles(args)

  const gated = []
  const skipped = []
  for (const file of changed) {
    if (isGateInput(file)) gated.push(file)
    else skipped.push({ file, why: skipReason(file) })
  }

  const { partitions, unowned } = planPartitions(gated, workspaces, {
    maxGroupFiles: args.maxGroupFiles,
    countFilesUnder,
  })
  for (const file of unowned) skipped.push({ file, why: 'outside every workspace' })

  const testIndex = args.skipTests ? [] : buildTestIndex(workspaces)
  const context = { workspaces, aliases }
  const testsByWorkspace = new Map()
  const testSkipped = []
  const testNotRun = []
  // Which test came from which changed file, so a reader can audit the selection instead of
  // trusting it: the report carries it, and `--dry-run --json` prints it.
  const coverage = []
  // Only a file that landed in a partition has tests to look for. A script outside every workspace
  // has no workspace suite and its name means nothing across the repo: `plan.mjs` would otherwise
  // pull every test with `plan` in its name.
  const partitioned = new Set(partitions.flatMap((partition) => partition.files))
  for (const file of partitioned) {
    const covering = testsForFile(file, testIndex, context)
    coverage.push({ file, tests: covering })
    if (!covering.length) {
      testSkipped.push({ file, why: 'no test imports it or carries its name' })
      continue
    }
    for (const test of covering) {
      const workspace = workspaceFor(test, workspaces)
      if (!workspace) continue
      const key = workspace.dir
      if (!testsByWorkspace.has(key)) testsByWorkspace.set(key, { workspace, files: new Set() })
      testsByWorkspace.get(key).files.add(test)
    }
  }
  // A test the workspace's runner will not load is not a failing test. Hand it over and the runner
  // answers "No test files found" and exits 1, and the table shows a pass and a fail for one file.
  for (const [key, group] of testsByWorkspace) {
    let globs = []
    try {
      globs = vitestIncludes(
        readFileSync(join(ROOT, group.workspace.dir, 'vitest.config.ts'), 'utf8'),
      )
    } catch {
      globs = []
    }
    if (!globs.length || args.testRunner !== 'npx vitest run') continue
    const loadable = [...group.files].filter((f) =>
      matchesInclude(f.slice(group.workspace.dir.length + 1), globs),
    )
    const unloadable = [...group.files].filter((f) => !loadable.includes(f))
    if (unloadable.length) {
      testNotRun.push({
        workspace: group.workspace.name,
        why: `${unloadable.length} test file(s) outside the runner's include (${globs.join(', ')}): ${unloadable.join(', ')}`,
        files: unloadable.sort(),
      })
    }
    if (loadable.length) group.files = new Set(loadable)
    else testsByWorkspace.delete(key)
  }
  for (const [key, group] of testsByWorkspace) {
    if (group.files.size > args.maxTests) {
      testNotRun.push({
        workspace: group.workspace.name,
        why: `${group.files.size} test files cover the change, more than --max-tests ${args.maxTests}`,
        files: [...group.files].sort(),
      })
      testsByWorkspace.delete(key)
    }
  }

  if (args.dryRun) {
    const plan = {
      base: args.base,
      head: args.head,
      changed: changed.length,
      gated: gated.length,
      skipped,
      partitions: partitions.map((partition) => ({
        name: partition.name,
        workspace: partition.workspace.dir,
        files: partition.files,
        command: `bash ${args.tscScript} ${partition.workspace.dir} ${partitionSpec(partition)}`,
      })),
      tests: [...testsByWorkspace.values()].map((group) => ({
        workspace: group.workspace.dir,
        files: [...group.files].sort(),
        command: `${args.testRunner} ${[...group.files].sort().join(' ')}`,
      })),
      testsNotRun: testNotRun,
      testsSkipped: testSkipped,
      coverage,
    }
    if (args.json) process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`)
    else {
      console.log(
        `verify-changed (dry run): ${changed.length} changed, ${gated.length} gated, ${skipped.length} skipped`,
      )
      for (const partition of plan.partitions) {
        console.log(`  partition ${partition.name} <- ${partition.files.join(', ')}`)
        console.log(`    ${partition.command}`)
      }
      for (const group of plan.tests) {
        console.log(`  tests ${group.workspace} <- ${group.files.length} file(s)`)
        console.log(`    ${group.command}`)
      }
      for (const entry of testNotRun)
        console.log(`  tests NOT RUN ${entry.workspace}: ${entry.why}`)
    }
    return 0
  }

  const rows = []
  let union = null
  for (const partition of partitions) {
    const startedAtMs = Date.now()
    const runId = `${process.pid}-${startedAtMs}`
    const run = await runChild(
      'bash',
      [args.tscScript, partition.workspace.dir, partitionSpec(partition, runId)],
      {
        cwd: ROOT,
        timeoutMinutes: args.timeoutMinutes,
      },
    )
    const report = parseTscReport(run.stdout)
    if (report.union) {
      // One script run per partition, so each union line sees one partition. The peak that matters
      // is the highest of them, not the last one printed.
      const peak = Math.max(union?.maxPeakMb ?? 0, report.union.maxPeakMb)
      union = { ...report.union, maxPeakMb: peak }
    }
    const parsed = report.partitions[0] ?? null
    const exit = run.spawnFailed ? null : parsed ? parsed.exit : run.exit
    // No partition line at all means the script never got as far as compiling: exit 2 is how it
    // reports a usage error or a missing compiler. That is "this box could not run it", not "the
    // branch is broken" and certainly not a pass.
    // A partition line with no exit, or one that matched nothing, means no compiler ran. That is
    // not-run, never a pass: reading a missing `exit=` as 0 is how a typecheck that never started
    // came back green.
    const compiled = parsed && !parsed.matchedNothing && parsed.exit !== null
    const verdict =
      run.spawnFailed || (!parsed && exit === 2) || (parsed && !compiled)
        ? 'not-run'
        : verdictFor(exit)
    rows.push({
      kind: 'typecheck',
      file:
        partition.files.length > 1
          ? `${partition.files[0]} (+${partition.files.length - 1})`
          : partition.files[0],
      files: partition.files,
      package: partition.workspace.name,
      partition: partition.name,
      exit,
      peakRssMb: parsed?.peakRssMb || run.peakRssMb,
      wall: parsed?.wall || Math.round(run.wall * 10) / 10,
      program: parsed?.program ?? 0,
      verdict,
      note: run.spawnFailed
        ? run.stderr.trim()
        : parsed && !compiled
          ? `the partition script printed no exit for this partition: nothing was compiled`
          : parsed
            ? verdictNote(exit, parsed.note)
            : `the partition script did not compile anything: ${tail(run.stderr, 1)}`,
      diagnostics:
        compilerErrors(partition, exit, startedAtMs, runId) ??
        parsed?.diagnostics ??
        tail(run.stderr),
    })
  }

  const testRows = []
  for (const group of testsByWorkspace.values()) {
    const files = [...group.files].sort()
    const argv = files.map((file) => file.slice(group.workspace.dir.length + 1))
    const command = args.testRunner.split(' ')
    const run = await runChild(command[0], [...command.slice(1), ...argv], {
      cwd: join(ROOT, group.workspace.dir),
      timeoutMinutes: args.timeoutMinutes,
    })
    const verdict = run.spawnFailed ? 'not-run' : verdictFor(run.exit)
    testRows.push({
      kind: 'test',
      file: files.length > 1 ? `${files[0]} (+${files.length - 1})` : files[0],
      files,
      package: group.workspace.name,
      partition: `${group.workspace.name.replace('@learning-hub/', '')}:tests`,
      exit: run.spawnFailed ? null : run.exit,
      peakRssMb: run.peakRssMb,
      wall: Math.round(run.wall * 10) / 10,
      program: 0,
      verdict,
      note: run.spawnFailed ? run.stderr.trim() : verdictNote(run.exit),
      diagnostics: tail(`${run.stdout}\n${run.stderr}`),
    })
  }

  const allRows = [...rows, ...testRows]
  const summary = summarise(allRows)
  const report = buildReport({
    base: args.base,
    head: args.head,
    changed: changed.length,
    rows,
    skipped,
    union,
    tests: { rows: testRows, skipped: testSkipped, notRun: testNotRun, coverage },
    generatedAt: new Date().toISOString(),
  })

  if (args.report) {
    const path = args.report.startsWith('/') ? args.report : join(ROOT, args.report)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`)
  }

  if (args.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
    return summary.exitCode
  }

  console.log(
    `verify-changed: base ${args.base} -> ${args.head}, ${changed.length} changed, ${gated.length} gated`,
  )
  if (skipped.length) {
    const byReason = new Map()
    for (const entry of skipped) byReason.set(entry.why, (byReason.get(entry.why) ?? 0) + 1)
    console.log(`  skipped: ${[...byReason].map(([why, count]) => `${count} ${why}`).join(', ')}`)
  }
  process.stdout.write(formatTable(allRows))
  for (const row of allRows.filter((candidate) => candidate.verdict === 'fail')) {
    console.log(`\n${row.partition} diagnostics:`)
    console.log(row.diagnostics || row.note)
  }
  for (const entry of testNotRun) console.log(`\ntests not run: ${entry.workspace} - ${entry.why}`)
  if (union) {
    console.log(
      `\nunion: ${union.distinct} of ${union.project} project files covered by ${union.partitionsSum} partition(s), ` +
        `${union.missing} uncovered by design (partial run), max peak ${union.maxPeakMb}MB, ` +
        `compiler ${union.compiler}, heap ${union.heap}, box ${union.boxRam}`,
    )
  }
  const label =
    summary.verdict === 'pass' ? 'PASS' : summary.verdict === 'fail' ? 'FAIL' : 'NOT VERIFIED'
  console.log(
    `\nverify-changed: ${label} - ${summary.passed} pass, ${summary.failed} fail, ${summary.unverified} did not finish`,
  )
  if (summary.verdict !== 'pass') {
    console.log('A run that did not finish says nothing about those files. It is not a pass.')
  }
  console.log(`report: ${args.report}`)
  return summary.exitCode
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().then(
    (code) => process.exit(code),
    (error) => {
      console.error(`verify-changed: ${error.message}`)
      process.exit(1)
    },
  )
}
