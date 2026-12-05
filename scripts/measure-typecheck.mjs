#!/usr/bin/env node
/**
 * @file measure-typecheck.mjs
 * @description Measure what a typecheck run actually costs: wall time, peak RSS across the whole
 * process tree, and how the run ended. One purpose, no dependencies, no repo imports.
 *
 * Why this exists. "The typecheck died" is four different facts and lanes were reporting all of
 * them with the same words:
 *
 *   - the kernel killed it near the memory ceiling (SIGKILL, exit 137 in a shell);
 *   - a harness killed it at a wall cap, so the memory question was never reached;
 *   - it exited nonzero with thousands of resolution errors because the tree had no node_modules,
 *     which measures nothing about the code;
 *   - it exited 0.
 *
 * Only a peak measured across the process tree separates them, and a peak measured on the direct
 * child separates none of them: `npm run typecheck` is a few tens of megabytes of npm while the
 * compilers it spawns are the whole cost, so watching npm reports 64 MB and looks like a small
 * run.
 *
 * On this repo the compiler matters too. apps/web, apps/extension and apps/worker resolve the
 * native TypeScript 7, whose `bin/tsc` execve-replaces itself with a Go binary, so NODE_OPTIONS
 * never reaches it and a heap setting changes nothing. The root e2e tail (`tsc -p
 * tests/e2e/tsconfig.json`) uses the JavaScript compiler pinned as @typescript/typescript6, and
 * that one does read NODE_OPTIONS. Quote which compiler a run used, or the number means nothing.
 *
 * Usage:
 *   node scripts/measure-typecheck.mjs <command> [args...]
 *   node scripts/measure-typecheck.mjs --max-wall 600 --interval 50 --json -- <command> [args...]
 *   node scripts/measure-typecheck.mjs --self-test
 *
 * Verdicts:
 *   pass         the command exited 0
 *   failed       the command exited nonzero, of its own accord
 *   did-not-fit  a signal killed it (SIGKILL/SIGBUS/SIGABRT: the memory wall, usually)
 *   timed-out    it ran past --max-wall and this script killed it, so it has no verdict
 *   not-run      the command could not be started at all
 *
 * Exit: 0 pass, 1 failed, 2 did-not-fit, timed-out, not-run or a usage error. A killed run is
 * never a pass and never exits 0, so a wrapper that checks for 0 cannot read one as green.
 *
 * Examples, and each names the tree it was run on because the numbers differ by tree:
 *   node scripts/measure-typecheck.mjs node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit
 *   node scripts/measure-typecheck.mjs --max-wall 600 --json -- npm run typecheck
 */
import { execFileSync, spawn } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { cpus, totalmem } from 'node:os'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const DEFAULT_INTERVAL_MS = 50
const DEFAULT_MAX_WALL_S = 600

/** Peak RSS of one process, in kB, or 0 when it is gone or /proc is unavailable. */
function rssKb(pid) {
  try {
    for (const line of readFileSync(`/proc/${pid}/status`, 'utf8').split('\n')) {
      if (line.startsWith('VmRSS:')) return Number(line.split(/\s+/)[1]) || 0
    }
  } catch {
    // the process exited between listing it and reading it; not an error
  }
  return 0
}

/** parent pid -> child pids, read fresh on every sample. */
function childMap() {
  const map = new Map()
  let entries = []
  try {
    entries = readdirSync('/proc')
  } catch {
    return map
  }
  for (const name of entries) {
    if (!/^\d+$/.test(name)) continue
    let ppid
    try {
      const stat = readFileSync(`/proc/${name}/stat`, 'utf8')
      ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(/\s+/)[1])
    } catch {
      continue
    }
    if (!map.has(ppid)) map.set(ppid, [])
    map.get(ppid).push(Number(name))
  }
  return map
}

/** Summed RSS over a process and all of its descendants. */
function treeRssKb(rootPid, map) {
  let total = 0
  const stack = [rootPid]
  while (stack.length > 0) {
    const pid = stack.pop()
    total += rssKb(pid)
    const kids = map.get(pid)
    if (kids) stack.push(...kids)
  }
  return total
}

function killTree(pid) {
  try {
    process.kill(-pid, 'SIGKILL')
  } catch {
    try {
      process.kill(pid, 'SIGKILL')
    } catch {
      // already gone
    }
  }
}

/**
 * Run one command and measure it. Resolves with the verdict; never rejects for a command that
 * fails, only for one that cannot start.
 */
export function measure(command, options = {}) {
  const maxWallMs = (options.maxWallSeconds ?? DEFAULT_MAX_WALL_S) * 1000
  const intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS
  const startedAt = Date.now()

  return new Promise((resolve) => {
    let child
    try {
      child = spawn(command[0], command.slice(1), {
        stdio: options.quiet ? 'ignore' : 'inherit',
        detached: true,
      })
    } catch (error) {
      resolve({
        command,
        verdict: 'not-run',
        exitCode: null,
        signal: null,
        wallSeconds: 0,
        peakMb: 0,
        note: error instanceof Error ? error.message : String(error),
      })
      return
    }

    let peakKb = 0
    let timedOut = false
    let spawnError = null

    // Sample once as soon as the child exists and once more on the next turn of the loop: a run
    // that finishes in a few milliseconds would otherwise end with no sample at all and report a
    // peak of zero, which reads as "it cost nothing" instead of "it was not observed".
    peakKb = Math.max(peakKb, treeRssKb(child.pid, childMap()))
    setImmediate(() => {
      peakKb = Math.max(peakKb, treeRssKb(child.pid, childMap()))
    })

    const sample = setInterval(() => {
      peakKb = Math.max(peakKb, treeRssKb(child.pid, childMap()))
      if (Date.now() - startedAt > maxWallMs && !timedOut) {
        timedOut = true
        killTree(child.pid)
      }
    }, intervalMs)

    let settled = false
    const settle = (exitCode, signal) => {
      if (settled) return
      settled = true
      clearInterval(sample)
      const wallSeconds = (Date.now() - startedAt) / 1000
      let verdict
      if (spawnError !== null) verdict = 'not-run'
      else if (timedOut) verdict = 'timed-out'
      else if (signal !== null) verdict = 'did-not-fit'
      else if (exitCode === 0) verdict = 'pass'
      else verdict = 'failed'
      // A JavaScript-compiler run that exhausts its heap and a native one the kernel kills both
      // arrive as a signal, and they call for different next steps: the first is a heap setting or
      // a smaller scope, the second is a box that is too small for the program. Keep them apart.
      const failure =
        spawnError !== null
          ? 'not-run'
          : timedOut
            ? 'wall-cap'
            : signal === 'SIGKILL'
              ? 'kernel-kill'
              : signal === 'SIGABRT'
                ? 'heap-abort'
                : signal !== null
                  ? 'signal'
                  : 'none'
      resolve({
        command,
        verdict,
        failure,
        exitCode,
        signal,
        wallSeconds: Number(wallSeconds.toFixed(1)),
        peakMb: Math.round(peakKb / 1024),
        compiler: options.compiler ?? null,
        ...(spawnError === null ? {} : { note: spawnError }),
      })
    }

    child.on('error', (error) => {
      // A command that cannot start never emits 'exit': ENOENT arrives here and nowhere else, so
      // this has to settle the measurement or the caller waits forever.
      spawnError = error instanceof Error ? error.message : String(error)
      settle(null, null)
    })

    // 'close' fires after the child's stdio is closed, and also after an 'error'; 'exit' does not
    // fire for a spawn failure. Sampling once more here catches the peak of a run that exits fast.
    child.on('close', (exitCode, signal) => {
      peakKb = Math.max(peakKb, treeRssKb(child.pid, childMap()))
      settle(exitCode, signal)
    })
  })
}

/** One line per run, in the shape a PR body quotes. */
export function format(result) {
  const ending =
    result.signal !== null
      ? `signal ${result.signal}`
      : result.exitCode !== null
        ? `exit ${result.exitCode}`
        : 'not started'
  return `${result.verdict} (${result.failure}): ${ending}, ${result.wallSeconds}s wall, ${result.peakMb} MB peak across the process tree`
}

/**
 * The box this ran on. Printed with every measurement, because it decides what a result can mean: a
 * 1993 MB single-core machine cannot produce a whole-tree typecheck verdict by construction, and a
 * lane that does not know that spends runs trying to make one appear.
 */
export function box() {
  const totalMb = Math.round(totalmem() / (1024 * 1024))
  const cores = cpus().length
  return {
    totalMb,
    cores,
    note: `a ${totalMb} MB ${cores}-core box cannot produce a whole-tree typecheck verdict by construction; a kill near the ceiling is a capacity wall, not a code problem`,
  }
}

/**
 * Planted failures. Each one is a case where a naive measurement reports something reassuring:
 * a killed run reported as a clean exit, a wall cap reported as a memory wall, and a child that
 * really does allocate reported as a few megabytes.
 */
async function selfTest() {
  const checks = []
  const check = (what, ok) => checks.push({ what, ok })

  const clean = await measure([process.execPath, '-e', 'console.log("clean")'], { quiet: true })
  check('a clean run is pass with exit 0', clean.verdict === 'pass' && clean.exitCode === 0)
  check('a clean run still records a peak above zero', clean.peakMb > 0)

  const killed = await measure([process.execPath, '-e', 'process.kill(process.pid, "SIGKILL")'], {
    quiet: true,
  })
  check(
    'a SIGKILLed run is did-not-fit, not pass',
    killed.verdict === 'did-not-fit' && killed.signal === 'SIGKILL',
  )
  check('a SIGKILLed run is never reported as exit 0', killed.exitCode === null)

  const failed = await measure([process.execPath, '-e', 'process.exit(3)'], { quiet: true })
  check(
    'a nonzero exit is failed with that code',
    failed.verdict === 'failed' && failed.exitCode === 3,
  )

  const aborted = await measure([process.execPath, '-e', 'process.kill(process.pid, "SIGABRT")'], {
    quiet: true,
  })
  check(
    'a heap-style abort is did-not-fit classified heap-abort, not kernel-kill',
    aborted.verdict === 'did-not-fit' && aborted.failure === 'heap-abort',
  )
  check('a SIGKILL is classified kernel-kill, not heap-abort', killed.failure === 'kernel-kill')

  const fixture = mkdtempSync(join(tmpdir(), 'measure-compilers-'))
  const bin = (version) => {
    mkdirSync(join(fixture, 'node_modules', '.bin'), { recursive: true })
    writeFileSync(
      join(fixture, 'node_modules', '.bin', 'tsc'),
      `#!/bin/sh\necho "Version ${version}"\n`,
      { mode: 0o755 },
    )
  }
  bin('6.0.3')
  writeFileSync(
    join(fixture, 'package.json'),
    JSON.stringify({ devDependencies: { typescript: 'npm:@typescript/typescript6@^6.0.2' } }),
  )
  mkdirSync(join(fixture, 'apps', 'extension'), { recursive: true })
  writeFileSync(
    join(fixture, 'apps', 'extension', 'package.json'),
    JSON.stringify({ devDependencies: { typescript: '^7.0.2' } }),
  )
  mkdirSync(join(fixture, 'apps', 'extension', 'node_modules', '.bin'), { recursive: true })
  writeFileSync(
    join(fixture, 'apps', 'extension', 'node_modules', '.bin', 'tsc'),
    '#!/bin/sh\necho "Version 7.0.2"\n',
    { mode: 0o755 },
  )
  const rows = resolveCompilers(fixture, ['apps/web', 'apps/extension', 'apps/missing'])
  check(
    'a workspace with its own tsc resolves its own, not the root one',
    rows[1].from === 'own' && rows[1].version === 'Version 7.0.2',
  )
  check(
    'a workspace without one resolves the root tsc',
    rows[0].from === 'root' && rows[0].version === 'Version 6.0.3',
  )
  check(
    'the declared spec is printed beside the resolved version, and an alias is named as one',
    rows[0].declared === 'npm:@typescript/typescript6@^6.0.2' && rows[0].alias === true,
  )
  check('a plain version spec is not called an alias', rows[1].alias === false)

  const empty = mkdtempSync(join(tmpdir(), 'measure-compilers-empty-'))
  check(
    'a workspace with no tsc anywhere is missing rather than guessed',
    resolveCompilers(empty, ['apps/web'])[0].from === 'missing',
  )
  rmSync(fixture, { recursive: true, force: true })
  rmSync(empty, { recursive: true, force: true })

  const capacity = box()
  check(
    'the box line carries a total memory and a core count',
    capacity.totalMb > 0 && capacity.cores > 0,
  )

  const capped = await measure([process.execPath, '-e', 'setTimeout(() => {}, 30000)'], {
    quiet: true,
    maxWallSeconds: 1,
  })
  check('a run past the wall cap is timed-out, not did-not-fit', capped.verdict === 'timed-out')
  check('a timed-out run keeps the memory it had reached', capped.peakMb > 0)

  const allocating = await measure(
    [
      process.execPath,
      '-e',
      'const hold = []; for (let i = 0; i < 48; i++) hold.push(Buffer.alloc(2 * 1024 * 1024, 7)); setTimeout(() => {}, 400)',
    ],
    { quiet: true },
  )
  check('a child that allocates ~96 MB is measured above 60 MB', allocating.peakMb > 60)

  const wrapper = await measure(
    [
      process.execPath,
      '-e',
      'const { spawnSync } = require("node:child_process"); spawnSync(process.execPath, ["-e", "const h=[]; for (let i=0;i<48;i++) h.push(Buffer.alloc(2*1024*1024, 7)); setTimeout(()=>{},400)"], { stdio: "ignore" })',
    ],
    { quiet: true },
  )
  check('a grandchild allocation is counted, not just the direct child', wrapper.peakMb > 60)

  const missing = await measure(['definitely-not-a-real-binary-lh'], { quiet: true })
  check('a command that cannot start is not-run', missing.verdict === 'not-run')

  for (const { what, ok } of checks) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  const failedCount = checks.filter((c) => !c.ok).length
  console.log(`self-test: ${checks.length - failedCount}/${checks.length} pass`)
  return failedCount === 0
}

/** The workspaces this repo typechecks, in the order `npm run typecheck` visits them. */
export const DEFAULT_WORKSPACES = [
  'packages/core',
  'packages/db',
  'packages/ai-adapters',
  'apps/cli',
  'apps/extension',
  'apps/mcp',
  'apps/server',
  'apps/web',
  'apps/worker',
]

/**
 * Which compiler each workspace actually resolves, and where it comes from.
 *
 * This is the number that explains every result in a per-workspace table. A workspace carrying its
 * own node_modules/typescript gets the native compiler, which replaces its process image so
 * NODE_OPTIONS never reaches it and which dies by kernel kill near the ceiling. A workspace that
 * resolves the root node_modules/.bin/tsc gets the JavaScript compiler, which honours the heap
 * setting and aborts on the V8 heap first. One global version line hides exactly that split.
 */
export function resolveCompilers(root, workspaces = DEFAULT_WORKSPACES) {
  return workspaces.map((workspace) => {
    const own = join(root, workspace, 'node_modules', '.bin', 'tsc')
    const shared = join(root, 'node_modules', '.bin', 'tsc')
    const chosen = existsSync(own) ? own : existsSync(shared) ? shared : null
    if (chosen === null) {
      const declared = declaredTypescript(join(root, workspace)) ?? declaredTypescript(root)
      return {
        workspace,
        path: null,
        from: 'missing',
        kind: 'unknown',
        version: null,
        declared: declared?.spec ?? null,
        alias: declared?.alias ?? false,
      }
    }
    const info = probeCompiler(chosen)
    // A caret range is not a version: the root manifest declares one and the install resolves
    // another. Print both, and say when the dependency is an npm alias, because in this repo
    // `typescript` at the root is an alias to a different package entirely.
    const manifestDir = chosen === own ? join(root, workspace) : root
    const declared = declaredTypescript(manifestDir)
    return {
      workspace,
      path: chosen,
      from: chosen === own ? 'own' : 'root',
      kind: info?.kind ?? 'unknown',
      version: info?.version ?? null,
      declared: declared?.spec ?? null,
      alias: declared?.alias ?? false,
    }
  })
}

/** The `typescript` spec a manifest declares, and whether it is an npm alias to another package. */
export function declaredTypescript(dir) {
  try {
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    const spec =
      manifest.dependencies?.typescript ??
      manifest.devDependencies?.typescript ??
      manifest.optionalDependencies?.typescript ??
      null
    if (typeof spec !== 'string') return null
    return { spec, alias: spec.startsWith('npm:') }
  } catch {
    return null
  }
}

/** One line per workspace: which compiler, where from, and which failure mode to expect. */
export function formatCompilers(rows) {
  const width = Math.max(...rows.map((row) => row.workspace.length))
  return rows
    .map((row) => {
      const where = row.path === null ? 'no tsc installed' : `${row.from} ${row.path}`
      const expects =
        row.kind === 'native'
          ? 'kernel kill near the ceiling'
          : row.kind === 'javascript'
            ? 'V8 heap abort first'
            : 'unknown'
      const declared =
        row.declared === null
          ? 'no declared spec'
          : `declared ${row.declared}${row.alias ? ' (npm alias)' : ''}`
      return `${row.workspace.padEnd(width)}  ${String(row.version ?? '-').padEnd(8)}  ${row.kind.padEnd(10)}  ${declared.padEnd(34)}  ${where}  (${expects})`
    })
    .join('\n')
}

/**
 * Which compiler a path actually runs, and its version. The same `tsc` name means different
 * compilers depending on the tree: the native 7.x replaces its process image and never reads
 * NODE_OPTIONS, while the JavaScript 6.x does. A peak without this is ambiguous.
 */
function probeCompiler(binPath) {
  if (!binPath || !existsSync(binPath)) return null
  if (!/(^|\/)(tsc|tsgo)$/.test(binPath)) return null
  try {
    const version = execFileSync(binPath, ['--version'], {
      encoding: 'utf8',
      timeout: 15000,
    }).trim()
    const native = isNativeBinary(binPath)
    return { path: binPath, version, kind: native ? 'native' : 'javascript' }
  } catch (error) {
    return { path: binPath, version: null, kind: 'unknown', note: String(error) }
  }
}

/** True when the file is an ELF/Mach-O executable rather than a node script. */
function isNativeBinary(binPath) {
  try {
    const head = readFileSync(binPath).subarray(0, 4)
    return head[0] === 0x7f && head[1] === 0x45 && head[2] === 0x4c && head[3] === 0x46
  } catch {
    return false
  }
}

function usage() {
  console.error(
    'usage: node scripts/measure-typecheck.mjs [--max-wall <seconds>] [--interval <ms>] [--json] [--] <command> [args...]',
  )
  console.error('       node scripts/measure-typecheck.mjs --self-test')
}

async function main(argv) {
  if (argv.includes('--resolve')) {
    const rows = resolveCompilers(process.cwd())
    if (argv.includes('--json')) console.log(JSON.stringify(rows, null, 2))
    else console.log(formatCompilers(rows))
    process.exit(0)
  }

  if (argv.includes('--self-test')) {
    const ok = await selfTest()
    process.exit(ok ? 0 : 1)
  }

  let maxWallSeconds = DEFAULT_MAX_WALL_S
  let intervalMs = DEFAULT_INTERVAL_MS
  let json = false
  const command = []
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--') {
      command.push(...argv.slice(i + 1))
      break
    }
    if (arg === '--max-wall') maxWallSeconds = Number(argv[++i])
    else if (arg === '--interval') intervalMs = Number(argv[++i])
    else if (arg === '--json') json = true
    else command.push(arg)
  }

  if (command.length === 0) {
    usage()
    process.exit(2)
  }
  if (!Number.isFinite(maxWallSeconds) || maxWallSeconds <= 0) {
    console.error('measure-typecheck: --max-wall must be a positive number of seconds')
    process.exit(2)
  }
  if (!existsSync('/proc/self/status')) {
    console.error('measure-typecheck: /proc is not readable here, so peak RSS cannot be measured')
    process.exit(2)
  }

  const compiler = probeCompiler(command[0])
  const result = await measure(command, { maxWallSeconds, intervalMs, compiler })
  const machine = box()
  if (json) console.log(JSON.stringify({ box: machine, result }, null, 2))
  else {
    console.log(`box: ${machine.totalMb} MB, ${machine.cores} core(s)`)
    if (compiler !== null) {
      console.log(
        `compiler: ${compiler.path} (${compiler.kind}) ${compiler.version ?? 'version unavailable'}`,
      )
    }
    console.log(format(result))
    if (result.verdict !== 'pass') console.log(`note: ${machine.note}`)
  }

  if (result.verdict === 'pass') process.exit(0)
  if (result.verdict === 'failed') process.exit(1)
  process.exit(2)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main(process.argv.slice(2))
}
