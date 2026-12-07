/**
 * Use-before-declaration scan for apps/web — run via `node scripts/check-scope-order.mjs`.
 *
 * Why this exists: `apps/web` cannot be typechecked on the worker box. Both `tsc` passes
 * (src, then app) are OOM-killed at every heap and every partition tried, so a value read above
 * its own declaration in a component compiles locally, passes every lane gate, and fails the
 * typecheck job on main after merge. That is how #1353 turned main red with
 *
 *   src/components/NotificationCenter.tsx(83,20): error TS2448: Block-scoped variable 'logQ'
 *   used before its declaration.
 *
 * This runs one `tsc` over every .ts/.tsx under apps/web/src and apps/web/app with `--noResolve`,
 * which needs no module graph and therefore fits in the memory this box has. With imports
 * unresolved, the only diagnostics left are the ones that do not depend on types: scope and
 * definite assignment. Those are exactly the class above.
 *
 * The rule that makes a hit real: the reference has to sit in an *immediately evaluated*
 * position — a dependency array, an IIFE, a call argument, a JSX attribute, a default parameter.
 * The same reference inside a callback body that runs later is legal and compiles; `reasonWords`
 * in NotificationCenter reads `logQ` from below the declaration and is fine.
 *
 * Exit codes: 0 clean, 1 a use-before-declaration (TS2448), 2 the scan could not run.
 *
 * TS2454 (`Variable 'x' is used before being assigned`) is reported but does not fail by default,
 * because `--noResolve` makes it lie in one known way: a `switch` over a closed union loses its
 * exhaustiveness once the union's type collapses to `any`, so `let x` assigned in every real case
 * looks possibly-unassigned. `src/server/handlers/ingest/multimodal/route.ts:73-75` is exactly
 * that, three times over, and the resolved typecheck CI runs does not report it. Pass
 * `--strict-assignment` to fail on TS2454 as well.
 */
import { readdirSync, mkdtempSync, writeFileSync, rmSync, existsSync, readFileSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = join(root, 'apps', 'web')
const ROOTS = ['src', 'app']
const EXTS = /\.(ts|tsx)$/
const SKIP = new Set(['node_modules', '.next', '.render', '.render-out', 'dist', 'out'])
const STRICT = process.argv.includes('--strict-assignment')

/** Every .ts/.tsx file under apps/web/src and apps/web/app, repo-relative and sorted. */
export function collectFiles(web = WEB) {
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue
      const path = join(dir, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (EXTS.test(entry.name)) files.push(relative(WEB, path).split('\\').join('/'))
    }
  }
  for (const sub of ROOTS) {
    const dir = join(web, sub)
    if (existsSync(dir)) walk(dir)
  }
  return files.sort()
}

/** The `file(line,col)` rows for the two codes, split by code. */
export function parseDiagnostics(output) {
  const useBeforeDeclaration = []
  const useBeforeAssignment = []
  const row = /^(.+?)\((\d+),(\d+)\): error TS(2448|2454): (.+)$/
  for (const line of output.split('\n')) {
    const m = line.match(row)
    if (!m) continue
    const hit = { file: m[1], line: Number(m[2]), column: Number(m[3]), message: m[5].trim() }
    ;(m[4] === '2448' ? useBeforeDeclaration : useBeforeAssignment).push(hit)
  }
  return { useBeforeDeclaration, useBeforeAssignment }
}

/**
 * The compiler the repo's own gates use: `node_modules/.bin/tsc` first, which is the pinned
 * build, then whatever the typescript package declares as its bin. Both are node scripts here,
 * so they run under this process's node.
 */
function tscBinary() {
  for (const bin of [
    join(root, 'node_modules', '.bin', 'tsc'),
    join(WEB, 'node_modules', '.bin', 'tsc'),
  ]) {
    if (existsSync(bin)) return bin
  }
  for (const base of [
    join(root, 'node_modules', 'typescript'),
    join(WEB, 'node_modules', 'typescript'),
  ]) {
    const manifest = join(base, 'package.json')
    if (!existsSync(manifest)) continue
    const bin = JSON.parse(readFileSync(manifest, 'utf8')).bin
    const entry = typeof bin === 'string' ? bin : Object.values(bin ?? {})[0]
    if (entry && existsSync(join(base, entry))) return join(base, entry)
  }
  return null
}

/**
 * tsc exits 0 clean, or 1 or 2 with diagnostics. Anything else (a signal, an abort from running out of
 * heap, exit 134 or 137) means it never finished reading the files, and "no diagnostics parsed" then
 * says nothing: a crashed scan must not read as a clean one. Returns the reason, or null when tsc finished.
 */
export function compilerCrash({ status, signal, stdout = '', stderr = '' }) {
  // The heap check comes first because V8 always raises SIGABRT when it exhausts the heap: with the
  // signal checked first, the `tsc ran out of memory` branch below was unreachable code, and a lane
  // saw "killed by SIGABRT" for a limit it could have raised (#6626).
  if (/FATAL ERROR|heap out of memory/.test(`${stdout}${stderr}`)) return 'tsc ran out of memory'
  if (signal) return `tsc was killed by ${signal}`
  if (status === null || ![0, 1, 2].includes(status)) return `tsc exited ${status}`
  return null
}

/**
 * How many files one `tsc` call may be given.
 *
 * The scan used to pass every file in one call, and on 2026-12-07 that call aborted at a ~1 GB heap
 * ceiling (`FATAL ERROR: JavaScript heap out of memory`, exit 134) after 29 s - so the gate could not
 * report at all, and `check-land-ready` refused every landing with "this landing is unverified rather
 * than clean". The ceiling is a function of the batch, not of the project: measured on fe7c7c7b0 with
 * the same flags, `apps/web/app` alone (1,543 files) finished in 8.3 s and `apps/web/src` alone
 * (3,596) in 32.5 s, while both together (5,131) aborted. 1,200 sits under the smallest comfortable
 * measurement with room for a smaller box.
 */
const MAX_FILES_PER_RUN = 1200

/**
 * The exit code for a scan, kept as one function so the invariant can be tested instead of asserted:
 * a run that did not finish is 2 whatever it found, and a scan with no unread bucket and no
 * diagnostic is 0. Summing the buckets and returning 0 on an empty total is how an unread bucket
 * would read as clean.
 */
export function verdict({ declarations = 0, assignments = 0, unread = 0, strict = false }) {
  if (unread > 0) return 2
  if (declarations > 0) return 1
  if (strict && assignments > 0) return 1
  return 0
}

function tscArgs(tsc, list) {
  return [
    tsc,
    '--ignoreConfig',
    '--noResolve',
    '--noEmit',
    '--skipLibCheck',
    '--jsx',
    'preserve',
    '--target',
    'es2022',
    '--module',
    'esnext',
    '--moduleResolution',
    'bundler',
    `@${list}`,
  ]
}

function scan() {
  const tsc = tscBinary()
  if (!tsc) {
    console.error('check-scope-order: no typescript under node_modules; run npm install first')
    return 2
  }
  const files = collectFiles()
  if (files.length === 0) {
    console.error('check-scope-order: no files under apps/web/src or apps/web/app')
    return 2
  }
  // One response file per bucket, so the paths never have to fit in one argv either.
  const buckets = []
  for (let i = 0; i < files.length; i += MAX_FILES_PER_RUN) {
    buckets.push(files.slice(i, i + MAX_FILES_PER_RUN))
  }
  const started = Date.now()
  const useBeforeDeclaration = []
  const useBeforeAssignment = []
  // A bucket that did not compile is not a bucket that found nothing: it is counted here and the
  // scan refuses below. Summing diagnostics across buckets would let an unread bucket contribute
  // zero and read as clean, which is the whole failure this file exists to avoid.
  const unread = []
  let read = 0
  for (const bucket of buckets) {
    const dir = mkdtempSync(join(tmpdir(), 'scope-order-'))
    const list = join(dir, 'files.txt')
    writeFileSync(list, bucket.map((f) => `"${f}"`).join('\n') + '\n')
    const run = spawnSync(process.execPath, tscArgs(tsc, list), {
      cwd: WEB,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
    })
    rmSync(dir, { recursive: true, force: true })
    if (run.error) {
      console.error(`check-scope-order: tsc did not run: ${run.error.message}`)
      return 2
    }
    const crash = compilerCrash(run)
    if (crash) {
      unread.push({ files: bucket.length, first: bucket[0], reason: crash })
      continue
    }
    read += bucket.length
    const parsed = parseDiagnostics(`${run.stdout ?? ''}${run.stderr ?? ''}`)
    useBeforeDeclaration.push(...parsed.useBeforeDeclaration)
    useBeforeAssignment.push(...parsed.useBeforeAssignment)
  }
  const seconds = ((Date.now() - started) / 1000).toFixed(1)

  const version = spawnSync(process.execPath, [tsc, '--version'], {
    encoding: 'utf8',
  }).stdout?.trim()
  console.log(
    `scanned ${read} of ${files.length} files under apps/web/src and apps/web/app in ${seconds}s ` +
      `in ${buckets.length} compiler run(s) of at most ${MAX_FILES_PER_RUN} files ` +
      `(${version ?? 'tsc'}, --noResolve, no module graph)`,
  )

  for (const hit of useBeforeDeclaration) {
    console.log(`  use before declaration  ${hit.file}:${hit.line}:${hit.column}  ${hit.message}`)
  }
  console.log(`use before declaration (TS2448): ${useBeforeDeclaration.length}`)

  for (const hit of useBeforeAssignment) {
    console.log(`  used before assigned     ${hit.file}:${hit.line}:${hit.column}  ${hit.message}`)
  }
  console.log(
    `used before assigned (TS2454): ${useBeforeAssignment.length}` +
      (useBeforeAssignment.length > 0 && !STRICT
        ? ' (advisory: --noResolve drops closed-union exhaustiveness; pass --strict-assignment to fail on these)'
        : ''),
  )

  if (unread.length > 0) {
    for (const bucket of unread) {
      console.error(
        `check-scope-order: unread - ${bucket.files} file(s) starting at ${bucket.first}: ${bucket.reason}`,
      )
    }
    console.error(
      `check-scope-order: ${unread.length} of ${buckets.length} compiler run(s) did not finish, so ` +
        `${files.length - read} file(s) were never compiled; this is not a clean scan`,
    )
  }

  return verdict({
    declarations: useBeforeDeclaration.length,
    assignments: useBeforeAssignment.length,
    unread: unread.length,
    strict: STRICT,
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(scan())
}
