#!/usr/bin/env node
/**
 * Typecheck everything this box can hold, and name what it could not.
 *
 * The whole-app program does not fit in 2 GB: `scripts/typecheck-web.sh` dies at about 1.70 GB, and
 * a program rooted at one route can die too. This runs one program per *bucket of entry points*,
 * records the files each program actually loaded, and compares the uncovered set against a checked-in
 * baseline. It cannot be made green by checking less: a module that leaves the covered set, or an
 * entry point that starts dying at the ceiling, fails the run.
 *
 * The uncovered set is a module list, not a count, and it may only shrink one way: an entry leaves
 * the list because that module was checked in a program that ran. It never shrinks by dropping a
 * bucket, loosening a knob or regenerating the file, and the run refuses to compare at all when the
 * knobs differ. A count that falls for any other reason is a count that stopped measuring.
 *
 * Two numbers are printed and they are not interchangeable:
 *   - source modules: the files this repo owns, for coverage;
 *   - program files: everything tsc loaded, including lib and @types, for ceiling claims.
 *
 * Usage:
 *   node scripts/typecheck-bounded.mjs                  check against the baseline
 *   node scripts/typecheck-bounded.mjs --write-baseline record the current coverage
 *   node scripts/typecheck-bounded.mjs --limit 3        run only the first 3 programs (smoke test)
 *   node scripts/typecheck-bounded.mjs --json           machine-readable result on stdout
 */
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
  existsSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, relative, sep } from 'node:path'
import { createHash } from 'node:crypto'

const ROOT = process.cwd()
const BASELINE = (() => {
  const i = process.argv.indexOf('--baseline')
  return i >= 0 ? process.argv[i + 1] : join(ROOT, 'scripts/typecheck-coverage-baseline.json')
})()
/**
 * Buckets start at this many source modules, but it is a packing hint, not a verdict.
 *
 * Peak memory does not track module count: `apps/server/src/routes/share-channels.ts` peaks 1,626 MB
 * at 740 modules while `apps/web/app/api/achievements/route.ts` peaks 1,174 MB at 766 - same wrapper,
 * same compiler, same config, 25% apart on 3% fewer modules. So the only honest verdict on whether a
 * program fits is whether the compiler survived it. A bucket that is killed is split in half and run
 * again; a single entry point that is killed is reported as not fitting, by name.
 */
const TARGET = (() => {
  const i = process.argv.indexOf('--target')
  return i >= 0 ? Number(process.argv[i + 1]) : 1200
})()
const BUDGET_MS = (() => {
  const i = process.argv.indexOf('--budget')
  return (i >= 0 ? Number(process.argv[i + 1]) : 0) * 1000
})()
const STARTED_AT = Date.now()
let budgetSpent = false
const WALL_MS = (() => {
  const i = process.argv.indexOf('--wall')
  return (i >= 0 ? Number(process.argv[i + 1]) : 30) * 1000
})()
const MAX_ROOTS = (() => {
  const i = process.argv.indexOf('--max-roots')
  return i >= 0 ? Number(process.argv[i + 1]) : 4
})()
const PRESPLIT = (() => {
  const i = process.argv.indexOf('--presplit')
  return i >= 0 ? Number(process.argv[i + 1]) : 100000
})()
/** A root joins the bucket that already holds the largest share of its closure and can still take
 *  the rest under the cap; it only opens a new program when no bucket can. */
const MERGE_SHARE = 0
const SKIP = new Set(['node_modules', '.next', 'dist', 'build', '.git', 'render-preview'])

const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const value = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}

const ts = createRequire(join(ROOT, 'noop.js'))(
  join(ROOT, 'node_modules/typescript/lib/typescript.js'),
)
const configPath = join(ROOT, 'apps/web/tsconfig.json')
const parsed = ts.parseJsonConfigFileContent(
  ts.readConfigFile(configPath, ts.sys.readFile).config,
  ts.sys,
  join(ROOT, 'apps/web'),
)
const options = { ...parsed.options, noEmit: true, allowJs: true }

const ownFiles = [
  ...new Set([
    ...ts.sys.readDirectory(join(ROOT, 'apps/web'), ['.ts', '.tsx']),
    ...ts.sys.readDirectory(join(ROOT, 'apps/server'), ['.ts', '.tsx']),
    ...ts.sys.readDirectory(join(ROOT, 'packages'), ['.ts', '.tsx']),
  ]),
].filter((file) => !file.split(sep).some((part) => SKIP.has(part)))

const graph = new Map()
for (const file of ownFiles) {
  const source = ts.sys.readFile(file)
  if (source == null) continue
  const scanned = ts.preProcessFile(source, true, true)
  const out = new Set()
  for (const imported of [...scanned.importedFiles, ...scanned.referencedFiles]) {
    const resolved = ts.resolveModuleName(imported.fileName, file, options, ts.sys).resolvedModule
    if (resolved?.resolvedFileName && !resolved.resolvedFileName.includes('/node_modules/')) {
      out.add(resolved.resolvedFileName)
    }
  }
  graph.set(file, [...out])
}

const closures = new Map()
function closure(root) {
  const cached = closures.get(root)
  if (cached) return cached
  const seen = new Set([root])
  const queue = [root]
  while (queue.length) {
    const current = queue.pop()
    for (const next of graph.get(current) ?? []) {
      if (seen.has(next)) continue
      seen.add(next)
      queue.push(next)
    }
  }
  closures.set(root, seen)
  return seen
}

const roots = []
for (const file of ownFiles) {
  if (/\/apps\/server\/src\/routes\/[^/]+\.ts$/.test(file)) roots.push(file)
  if (/\/apps\/web\/app\/.*\/(page|layout|route)\.tsx?$/.test(file)) roots.push(file)
  // Boot entry points in `packages/db`: the page trash purge and the automation and webhook sweeps
  // are started by a host's instrumentation hook (`apps/web/src/instrumentation-node.ts`,
  // `apps/server/src/index.ts`) and nothing a page or a route imports reaches them, so without a root
  // here they are modules no program loads and no typecheck sees. An entry point started at boot is
  // what a root is for; naming them here is the fix, and raising the baseline to let a move land
  // would be the wrong one.
  if (/\/packages\/db\/src\/(page-purge-runtime|automation-runtime)\.ts$/.test(file))
    roots.push(file)
}

const overCap = []
const planCache = (() => {
  const i = process.argv.indexOf('--plan-cache')
  return i >= 0 ? process.argv[i + 1] : ''
})()
const buckets = []

function pack() {
  const runnable = roots.map((root) => ({ root, size: closure(root).size }))
  // One program per bucket, not per page: a root joins the bucket that already holds most of its
  // closure and can take the rest without passing the packing target.
  runnable.sort((a, b) => b.size - a.size)
  const packed = []
  for (const entry of runnable) {
    const own = closure(entry.root)
    let best = null
    let bestShare = -1
    for (const bucket of packed) {
      const missing = [...own].filter((file) => !bucket.modules.has(file))
      if (bucket.modules.size + missing.length > TARGET) continue
      const share = own.size ? 1 - missing.length / own.size : 0
      if (share > bestShare) {
        best = bucket
        bestShare = share
      }
    }
    if (best) {
      for (const file of own) best.modules.add(file)
      best.roots.push(entry.root)
    } else {
      packed.push({ roots: [entry.root], modules: new Set(own) })
    }
  }
  // Second pass: merge any two programs whose union still fits, smallest union first. Coverage is
  // unchanged - the union of closures is the same - but fewer, larger programs are cheaper to run.
  let merged = true
  while (merged) {
    merged = false
    let bestPair = null
    let bestSize = Infinity
    for (let i = 0; i < packed.length; i++) {
      for (let j = i + 1; j < packed.length; j++) {
        const union = new Set([...packed[i].modules, ...packed[j].modules])
        if (union.size > TARGET || union.size >= bestSize) continue
        bestSize = union.size
        bestPair = [i, j, union]
      }
    }
    if (bestPair) {
      const [i, j, union] = bestPair
      packed[i].modules = union
      packed[i].roots = [...packed[i].roots, ...packed[j].roots]
      packed.splice(j, 1)
      merged = true
    }
  }
  return packed
}

if (planCache && existsSync(planCache)) {
  const saved = JSON.parse(readFileSync(planCache, 'utf8'))
  if (saved.target === TARGET) {
    for (const list of saved.buckets) {
      const bucketRoots = list.map((file) => join(ROOT, file))
      const modules = new Set()
      for (const root of bucketRoots) for (const file of closure(root)) modules.add(file)
      buckets.push({ roots: bucketRoots, modules })
    }
  }
}
if (!buckets.length) {
  buckets.push(...pack())
  if (planCache)
    writeFileSync(
      planCache,
      JSON.stringify({
        target: TARGET,
        buckets: buckets.map((bucket) => bucket.roots.map((root) => relative(ROOT, root))),
      }),
    )
}

const limit = Number(value('--limit', String(buckets.length)))
const from = Number(value('--from', '0'))
const run = buckets.slice(from, from + limit)

/** Run one bucket through the native compiler, collecting its errors and the files it loaded. */
function runBucket(bucket, index) {
  const startedAt = Date.now()
  const dir = mkdtempSync(join(tmpdir(), 'lh-bounded-'))
  const config = join(dir, 'tsconfig.json')
  writeFileSync(
    config,
    JSON.stringify(
      {
        extends: configPath,
        compilerOptions: {
          noEmit: true,
          skipLibCheck: true,
          incremental: false,
          types: ['node'],
          typeRoots: [join(ROOT, 'node_modules/@types')],
        },
        include: [],
        files: bucket.roots,
      },
      null,
      2,
    ),
  )
  const result = spawnSync(
    process.execPath,
    [join(ROOT, 'scripts/tsc-native.mjs'), '-p', config, '--listFiles'],
    {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      timeout: WALL_MS,
    },
  )
  rmSync(dir, { recursive: true, force: true })
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  const programFiles = output
    .split('\n')
    .filter((line) => line.startsWith(ROOT) && !line.includes('/node_modules/'))
    .map((line) => line.trim())
  const errors = output
    .split('\n')
    .filter((line) => /error TS\d+/.test(line))
    .map((line) => line.trim())
  const timedOut = result.error?.code === 'ETIMEDOUT' || result.signal === 'SIGTERM'
  const killed = timedOut || /killed by SIGKILL|exited 137/.test(output)
  if (flag('--progress')) {
    const took = ((Date.now() - startedAt) / 1000).toFixed(1)
    const label = killed ? 'killed' : result.status === 0 ? 'clean' : `${errors.length} error(s)`
    console.error(
      `  program ${bucket.roots.length} root(s): ${programFiles.length} files, ${took}s, ${label}`,
    )
  }
  return {
    index,
    roots: bucket.roots,
    programFiles,
    errors,
    killed,
    timedOut,
    status: killed ? 'killed' : result.status,
  }
}

const singleFile = value('--file', '')
if (singleFile) {
  const abs = isAbsolute(singleFile) ? singleFile : join(ROOT, singleFile)
  const result = runBucket({ roots: [abs], modules: new Set(closure(abs)) }, 0)
  console.log(`file: ${relative(ROOT, abs)}`)
  console.log(`  program files: ${result.programFiles.length}`)
  const verdict = result.killed
    ? `does-not-fit (${result.timedOut ? 'wall budget' : 'memory ceiling'})`
    : result.errors.length
      ? `${result.errors.length} type error(s)`
      : 'clean'
  console.log(`  verdict: ${verdict}`)
  for (const error of result.errors.slice(0, 20)) console.log(`    ${error}`)
  process.exit(result.killed || result.errors.length ? 1 : 0)
}

const outDir = value('--out-dir', '')
const results = []
const tooBig = []
const missingFromCache = []
function cachePath(globalIndex, tag) {
  return outDir ? join(outDir, `${String(globalIndex).padStart(4, '0')}-${tag}.json`) : ''
}

function record(result) {
  results.push(result)
  return result
}

function hashFiles(files) {
  const hash = createHash('sha256')
  for (const file of [...files].sort()) {
    hash.update(file)
    hash.update('\0')
    try {
      hash.update(readFileSync(file))
    } catch {
      hash.update('missing')
    }
    hash.update('\0')
  }
  hash.update(`flags:${TARGET}:${PRESPLIT}:${WALL_MS}`)
  return hash.digest('hex').slice(0, 20)
}

function programFiles(bucket) {
  const files = new Set()
  for (const root of bucket.roots) for (const file of closure(root)) files.add(file)
  return files
}

/**
 * Cheap key for load-time validation: path, size and mtime, no file reads. Reading every file of
 * every cached program on every invocation made the cache cost more than the typecheck once enough
 * of the tree was cached. The content hash is still written into each entry and compared by
 * `--verify-cache`, which is the deliberate pass rather than the default one.
 */
function statKey(bucket) {
  const hash = createHash('sha256')
  for (const file of [...programFiles(bucket)].sort()) {
    hash.update(file)
    hash.update('\0')
    try {
      const info = statSync(file)
      hash.update(`${info.size}:${info.mtimeMs}`)
    } catch {
      hash.update('missing')
    }
    hash.update('\0')
  }
  hash.update(`flags:${TARGET}:${PRESPLIT}:${WALL_MS}`)
  return hash.digest('hex').slice(0, 20)
}

function programKey(bucket) {
  return hashFiles(programFiles(bucket))
}

const VERIFY_CACHE = flag('--verify-cache')
const TRUST_DONE = flag('--trust-done')
const REPORT_ONLY = flag('--report-only')

/** Record every finished program a bucket has on disk, without validating its key. */
function loadBucketFromCache(globalIndex, bucket) {
  if (!outDir) return false
  const prefix = `${String(globalIndex).padStart(4, '0')}-`
  const files = readdirSync(outDir).filter(
    (name) => name.startsWith(prefix) && name.endsWith('.json'),
  )
  if (!files.length) return false
  let loaded = 0
  for (const name of files) {
    const saved = JSON.parse(readFileSync(join(outDir, name), 'utf8'))
    if (saved.split) continue
    // A cache directory can outlive the packing plan that produced it. An entry whose roots are not
    // this bucket's roots describes a different program and must not be counted as this one.
    if (bucket && !saved.roots.every((root) => bucket.roots.includes(root))) continue
    if (saved.killed && saved.roots.length === 1)
      tooBig.push({ root: saved.roots[0], programFiles: saved.programFiles.length })
    record({
      index: globalIndex,
      roots: saved.roots,
      programFiles: saved.programFiles,
      errors: saved.errors,
      killed: saved.killed,
      status: saved.status,
    })
    loaded += 1
  }
  return loaded > 0
}

if (flag('--self-test')) {
  const dir = mkdtempSync(join(tmpdir(), 'tcb-selftest-'))
  const a = join(dir, 'a.ts')
  const b = join(dir, 'b.ts')
  writeFileSync(a, 'export const x = 1\n')
  writeFileSync(b, 'export const y = 2\n')
  const k1 = hashFiles([a, b])
  const k2 = hashFiles([b, a])
  writeFileSync(b, 'export const y = 3\n')
  const k3 = hashFiles([a, b])
  writeFileSync(a, 'export const x = 4\n')
  const k4 = hashFiles([a, b])
  rmSync(dir, { recursive: true, force: true })
  const knobs = { target: TARGET, presplit: PRESPLIT, wallSeconds: WALL_MS / 1000 }
  const checks = [
    ['same inputs, same key', k1 === k2],
    ['file content change changes key', k1 !== k3],
    ['a different file changing also changes key', k3 !== k4],
    [
      'a baseline measured with these knobs is comparable',
      knobMismatch({ measuredWith: knobs }) === null,
    ],
    [
      'a baseline measured with a different budget is refused',
      knobMismatch({ measuredWith: { ...knobs, wallSeconds: knobs.wallSeconds + 15 } }) !== null,
    ],
    [
      'a baseline measured with a different packing target is refused',
      knobMismatch({ measuredWith: { ...knobs, target: knobs.target + 1 } }) !== null,
    ],
    ['a baseline that records no knobs is not treated as a mismatch', knobMismatch({}) === null],
  ]
  for (const [name, ok] of checks) console.log(`  ${ok ? 'pass' : 'FAIL'}: ${name}`)
  process.exit(checks.every(([, ok]) => ok) ? 0 : 1)
}

function children(bucket) {
  const half = Math.ceil(bucket.roots.length / 2)
  const left = { roots: bucket.roots.slice(0, half), modules: new Set() }
  const right = { roots: bucket.roots.slice(half), modules: new Set() }
  for (const r of left.roots) for (const file of closure(r)) left.modules.add(file)
  for (const r of right.roots) for (const file of closure(r)) right.modules.add(file)
  return [left, right]
}

function runOrSplit(bucket, globalIndex, tag = '0') {
  if (BUDGET_MS && !budgetSpent && Date.now() - STARTED_AT > BUDGET_MS) {
    budgetSpent = true
    console.error(
      `  budget of ${BUDGET_MS / 1000}s reached: stopping before the next program; finished programs are cached, rerun to continue`,
    )
    return []
  }
  const cache = cachePath(globalIndex, tag)
  const key = VERIFY_CACHE ? programKey(bucket) : statKey(bucket)
  if (cache && existsSync(cache)) {
    const saved = JSON.parse(readFileSync(cache, 'utf8'))
    if (saved.key === key) {
      if (saved.split) {
        const [left, right] = children(bucket)
        return [
          ...runOrSplit(left, globalIndex, `${tag}.0`),
          ...runOrSplit(right, globalIndex, `${tag}.1`),
        ]
      }
      if (saved.killed && saved.roots.length === 1)
        tooBig.push({ root: saved.roots[0], programFiles: saved.programFiles.length })
      return [
        record({
          index: globalIndex,
          roots: saved.roots,
          programFiles: saved.programFiles,
          errors: saved.errors,
          killed: saved.killed,
          status: saved.status,
        }),
      ]
    }
  }
  if (bucket.roots.length > MAX_ROOTS) {
    // A bucket this wide is going to be killed; the kill costs a full budget every time it is
    // retried, so halve it before spending one. This is a packing hint, not a verdict: a single
    // entry point that still does not fit is still run, named and reported.
    if (cache)
      writeFileSync(
        cache,
        JSON.stringify({
          key,
          split: true,
          roots: bucket.roots.map((f) => relative(ROOT, f)),
          maxRoots: true,
        }),
      )
    const [left, right] = children(bucket)
    return [
      ...runOrSplit(left, globalIndex, `${tag}.0`),
      ...runOrSplit(right, globalIndex, `${tag}.1`),
    ]
  }
  if (bucket.roots.length > 1 && bucket.modules.size > PRESPLIT) {
    if (cache)
      writeFileSync(
        cache,
        JSON.stringify({
          key,
          split: true,
          roots: bucket.roots.map((f) => relative(ROOT, f)),
          presplit: true,
        }),
      )
    const [left, right] = children(bucket)
    return [
      ...runOrSplit(left, globalIndex, `${tag}.0`),
      ...runOrSplit(right, globalIndex, `${tag}.1`),
    ]
  }
  const result = runBucket(bucket, globalIndex)
  if (!result.killed || bucket.roots.length === 1) {
    if (result.killed)
      tooBig.push({ root: bucket.roots[0], programFiles: result.programFiles.length })
    if (cache) {
      writeFileSync(
        cache,
        JSON.stringify({
          key,
          contentKey: programKey(bucket),
          roots: result.roots,
          programFiles: result.programFiles,
          errors: result.errors,
          killed: result.killed,
          status: result.status,
        }),
      )
    }
    return [record(result)]
  }
  if (cache) writeFileSync(cache, JSON.stringify({ key, split: true, roots: result.roots }))
  const [left, right] = children(bucket)
  return [
    ...runOrSplit(left, globalIndex, `${tag}.0`),
    ...runOrSplit(right, globalIndex, `${tag}.1`),
  ]
}

const changedFrom = value('--changed-from', '')
const pathsArg = value('--paths', '')
if (changedFrom || pathsArg) {
  const looked = []
  const skipped = []
  let range = changedFrom
  if (changedFrom && /^[0-9]+$/.test(changedFrom)) {
    // A pull request number: resolve its head, then diff from the merge base.
    const fetched = spawnSync(
      'git',
      ['fetch', '-q', 'origin', `+refs/pull/${changedFrom}/head:refs/remotes/pr/${changedFrom}`],
      { cwd: ROOT, encoding: 'utf8' },
    )
    if (fetched.status !== 0) {
      console.error(`--changed-from ${changedFrom}: could not fetch that pull request head`)
      process.exit(2)
    }
    range = `refs/remotes/pr/${changedFrom}`
  }
  if (range) {
    const resolved = spawnSync('git', ['rev-parse', '--verify', `${range}^{commit}`], {
      cwd: ROOT,
      encoding: 'utf8',
    })
    if (resolved.status !== 0) {
      console.error(
        `--changed-from ${changedFrom}: not a ref, commit or pull request number I can resolve`,
      )
      process.exit(2)
    }
    const isPullRequest = Boolean(changedFrom && /^[0-9]+$/.test(changedFrom))
    const head = isPullRequest ? `${range}^{commit}` : 'HEAD'
    const base = isPullRequest
      ? spawnSync('git', ['merge-base', 'HEAD', `${range}^{commit}`], {
          cwd: ROOT,
          encoding: 'utf8',
        }).stdout.trim()
      : spawnSync('git', ['rev-parse', '--verify', `${range}^{commit}`], {
          cwd: ROOT,
          encoding: 'utf8',
        }).stdout.trim()
    const diff = spawnSync('git', ['diff', '--name-only', base, head], {
      cwd: ROOT,
      encoding: 'utf8',
    })
    if (diff.status !== 0) {
      console.error(`--changed-from ${changedFrom}: git diff failed between ${base} and ${range}`)
      process.exit(2)
    }
    for (const line of diff.stdout
      .split('\n')
      .map((value) => value.trim())
      .filter(Boolean))
      looked.push(line)
    // git diff cannot see a file that is not tracked yet, and a brand-new file is exactly where a
    // missing import lands.
    const untracked = spawnSync('git', ['ls-files', '--others', '--exclude-standard'], {
      cwd: ROOT,
      encoding: 'utf8',
    })
    for (const line of (untracked.stdout ?? '')
      .split('\n')
      .map((value) => value.trim())
      .filter(Boolean))
      looked.push(line)
  }
  if (pathsArg)
    for (const line of pathsArg
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean))
      looked.push(line)

  const changed = []
  for (const file of looked) {
    const absolute = isAbsolute(file) ? file : join(ROOT, file)
    if (!/\.(ts|tsx)$/.test(file)) skipped.push(`${file} (not a TypeScript source file)`)
    else if (!existsSync(absolute)) skipped.push(`${file} (does not exist in this tree)`)
    else changed.push(absolute)
  }
  console.log(`changed files considered: ${looked.length}`)
  for (const line of looked.slice(0, 400)) console.log(`  looked at: ${line}`)
  if (looked.length > 400) console.log(`  ... ${looked.length - 400} more`)
  for (const line of skipped.slice(0, 400)) console.log(`  skipped: ${line}`)
  if (!changed.length) {
    console.log(
      `nothing to typecheck: none of the ${looked.length} changed file(s) is a TypeScript source file in this tree`,
    )
    process.exit(0)
  }
  console.log(`typechecking ${changed.length} changed source file(s)`)
  const started = Date.now()
  runOrSplit({ roots: changed, modules: new Set(changed.flatMap((file) => [...closure(file)])) }, 0)
  const errors = results.flatMap((result) => result.errors)
  const killed = results.filter((result) => result.killed)
  console.log(`  programs: ${results.length} (split until each one fit)`)
  console.log(
    `  program files: ${results.reduce((sum, result) => sum + result.programFiles.length, 0)}`,
  )
  console.log(`  wall: ${((Date.now() - started) / 1000).toFixed(1)}s`)
  if (killed.length) {
    console.log(
      `  verdict: does-not-fit for ${killed.flatMap((result) => result.roots.map((file) => relative(ROOT, file))).join(', ')}`,
    )
  } else if (errors.length) {
    console.log(`  verdict: ${errors.length} type error(s)`)
    for (const error of errors.slice(0, 40)) console.log(`    ${error}`)
  } else {
    console.log('  verdict: clean')
  }
  process.exit(killed.length || errors.length ? 1 : 0)
}

for (const [index, bucket] of run.entries()) {
  const globalIndex = from + index
  const doneMarker = outDir ? join(outDir, `${String(globalIndex).padStart(4, '0')}.done`) : ''
  if (outDir && REPORT_ONLY) {
    if (!loadBucketFromCache(globalIndex, bucket)) missingFromCache.push(globalIndex)
    continue
  }
  if (
    outDir &&
    TRUST_DONE &&
    doneMarker &&
    existsSync(doneMarker) &&
    loadBucketFromCache(globalIndex, bucket)
  )
    continue
  const legacy = outDir ? join(outDir, `${String(globalIndex).padStart(4, '0')}.json`) : ''
  if (legacy && existsSync(legacy)) {
    const saved = JSON.parse(readFileSync(legacy, 'utf8'))
    for (const program of saved.programs ?? []) {
      record({
        index: globalIndex,
        roots: program.roots.map((f) => (isAbsolute(f) ? f : join(ROOT, f))),
        programFiles: program.programFiles,
        errors: program.errors,
        killed: program.killed,
        status: program.status,
      })
    }
    continue
  }
  runOrSplit(bucket, globalIndex)
  if (outDir) writeFileSync(join(outDir, `${String(globalIndex).padStart(4, '0')}.done`), '')
}

if (REPORT_ONLY && missingFromCache.length) {
  console.error(
    `report-only: ${missingFromCache.length} bucket(s) have no cached programs for this plan: ${missingFromCache.join(', ')}. Run the full pass for those buckets; a report that skips them would understate coverage.`,
  )
  process.exit(2)
}

const universe = ownFiles.filter((file) => /\/src\//.test(file) || /\/app\//.test(file))
const covered = new Set()
for (const result of results) for (const file of result.programFiles) covered.add(file)
const uncovered = universe
  .filter((file) => !covered.has(file))
  .map((file) => relative(ROOT, file))
  .sort()
// Closure-closed check: an uncovered module that a covered file imports directly means the coverage
// accounting is wrong, not that the module is hard to reach. It must stay at zero.
const uncoveredSet = new Set(uncovered.map((file) => join(ROOT, file)))
const importedByCovered = new Set()
for (const file of covered)
  for (const dep of graph.get(file) ?? []) if (uncoveredSet.has(dep)) importedByCovered.add(dep)
const overlap = [...importedByCovered].map((file) => relative(ROOT, file)).sort()

const killedRoots = results
  .filter((r) => r.killed)
  .flatMap((r) => r.roots.map((f) => relative(ROOT, f)))
  .sort()
const overCapRoots = overCap.map((e) => relative(ROOT, e.root)).sort()
const programFileTotal = results.reduce((sum, r) => sum + r.programFiles.length, 0)

const report = {
  programs: results.length,
  bucketsPlanned: buckets.length,
  roots: roots.length,
  rootsRunnable: roots.length,
  rootsOverCap: overCap.length,
  sourceModules: universe.length,
  sourceModulesCovered: universe.length - uncovered.length,
  sourceModulesUncovered: uncovered.length,
  programFiles: programFileTotal,
  killedRoots,
  doesNotFit: tooBig.map((t) => relative(ROOT, t.root)).sort(),
  overCapRoots,
  uncovered,
  overlap,
  errors: results.flatMap((r) => r.errors),
}

const outPath = value('--out', '')
if (outPath) {
  writeFileSync(
    outPath,
    JSON.stringify({
      from,
      programs: report.programs,
      programFiles: report.programFiles,
      covered: [...covered].map((file) => relative(ROOT, file)).sort(),
      killedRoots,
      errors: report.errors,
    }) + '\n',
  )
}

const headSha = (() => {
  const out = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' })
  return out.status === 0 ? out.stdout.trim() : 'unknown'
})()

if (flag('--write-baseline')) {
  writeFileSync(
    BASELINE,
    JSON.stringify(
      {
        note: 'Coverage recorded by scripts/typecheck-bounded.mjs. The uncovered list may not grow; neither may the over-cap or killed root lists. Regenerate with --write-baseline whenever the knobs below change or the tree changes shape; a baseline measured under different knobs is not comparable and the run says so instead of ratcheting against it.',
        head: headSha,
        recordedAt: new Date().toISOString().slice(0, 10),
        measuredWith: {
          target: TARGET,
          presplit: PRESPLIT,
          wallSeconds: WALL_MS / 1000,
          entryPoints: roots.length,
          buckets: buckets.length,
          programs: report.programs,
        },
        programs: report.programs,
        sourceModules: report.sourceModules,
        sourceModulesCovered: report.sourceModulesCovered,
        uncovered,
        overlap,
        overCapRoots,
        killedRoots,
      },
      null,
      2,
    ) + '\n',
  )
}

function knobMismatch(saved) {
  const k = saved?.measuredWith
  if (!k) return null
  if (k.target !== TARGET || k.presplit !== PRESPLIT || k.wallSeconds !== WALL_MS / 1000) return k
  return null
}

const ERRORS_BASELINE = (() => {
  const i = process.argv.indexOf('--errors-baseline')
  return i >= 0 ? process.argv[i + 1] : join(ROOT, 'scripts/typecheck-errors-baseline.json')
})()
const errorPairs = report.errors.map((line) => {
  const match = line.match(/^(.*?)\(\d+,\d+\): error (TS\d+)/)
  return match ? `${match[1]}\t${match[2]}` : line
})
const errorCounts = new Map()
for (const pair of errorPairs) errorCounts.set(pair, (errorCounts.get(pair) ?? 0) + 1)

if (flag('--write-errors-baseline')) {
  writeFileSync(
    ERRORS_BASELINE,
    JSON.stringify(
      {
        note: 'Known type errors the bounded run sees. The gate stays quiet on these and fails on any pair not listed here. Regenerate deliberately, never to make a run green.',
        head: headSha,
        recordedAt: new Date().toISOString().slice(0, 10),
        command: 'node scripts/typecheck-bounded.mjs',
        entryPoints: roots.length,
        errorCount: report.errors.length,
        errors: [...errorCounts.keys()].sort(),
      },
      null,
      2,
    ) + '\n',
  )
}

const errorsBaseline = existsSync(ERRORS_BASELINE)
  ? JSON.parse(readFileSync(ERRORS_BASELINE, 'utf8'))
  : null
const newErrors = errorsBaseline
  ? [...errorCounts.keys()].filter((pair) => !errorsBaseline.errors.includes(pair)).sort()
  : []
const knownErrors = errorsBaseline
  ? report.errors.length - newErrors.reduce((sum, pair) => sum + errorCounts.get(pair), 0)
  : 0

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
const knobs = baseline?.measuredWith
const knobsDiffer = Boolean(knobs) && knobMismatch(baseline) !== null
const grown =
  baseline && !knobsDiffer
    ? {
        uncovered: uncovered.filter((file) => !baseline.uncovered.includes(file)),
        overCap: overCapRoots.filter((file) => !baseline.overCapRoots.includes(file)),
        killed: killedRoots.filter((file) => !baseline.killedRoots.includes(file)),
      }
    : null

if (flag('--json')) {
  process.stdout.write(JSON.stringify({ ...report, grown }, null, 2) + '\n')
} else {
  console.log(
    `typecheck-bounded: ${report.programs} program(s) over ${report.roots} entry point(s), ${report.bucketsPlanned} bucket(s) planned`,
  )
  console.log(
    `  source modules: ${report.sourceModulesCovered}/${report.sourceModules} covered, ${report.sourceModulesUncovered} uncovered`,
  )
  console.log(`  program files (tsc loads, lib and @types included): ${report.programFiles}`)
  if (report.doesNotFit.length)
    console.log(
      `  entry points that do not fit, killed as single programs: ${report.doesNotFit.length}\n    ${report.doesNotFit.slice(0, 10).join('\n    ')}`,
    )
  if (killedRoots.length) console.log(`  programs killed at the ceiling: ${killedRoots.join(', ')}`)
  console.log(
    `  uncovered modules imported by a covered file (must be 0): ${report.overlap.length}`,
  )
  for (const file of report.overlap.slice(0, 10)) console.log(`    overlap: ${file}`)
  console.log(
    `  type errors: ${report.errors.length} (${knownErrors} known, ${newErrors.length} new)`,
  )
  for (const pair of newErrors.slice(0, 20)) console.log(`    new error: ${pair}`)
  if (!errorsBaseline && report.errors.length)
    console.log('  no errors baseline yet: run --write-errors-baseline once and check it in')
  if (knobsDiffer)
    console.log(
      `  baseline was measured with target=${knobs.target} presplit=${knobs.presplit} wall=${knobs.wallSeconds}s at ${baseline.head ?? 'unknown head'}; this run used target=${TARGET} presplit=${PRESPLIT} wall=${WALL_MS / 1000}s. Not comparable - regenerate with --write-baseline.`,
    )
  if (flag('--show-errors') && report.errors.length)
    console.log(
      `  ${report.errors.length} type error(s):\n    ${report.errors.slice(0, 40).join('\n    ')}`,
    )
  if (grown) {
    const total = grown.uncovered.length + grown.overCap.length + grown.killed.length
    if (total) {
      console.log(
        `  FAIL: coverage shrank or the ceiling took more roots than the baseline records`,
      )
      for (const file of grown.uncovered) console.log(`    newly uncovered: ${file}`)
      for (const file of grown.overCap) console.log(`    newly over cap: ${file}`)
      for (const file of grown.killed) console.log(`    newly killed: ${file}`)
    } else {
      console.log('  coverage holds against scripts/typecheck-coverage-baseline.json')
    }
  }
}

const failed =
  newErrors.length > 0 ||
  (!errorsBaseline && report.errors.length > 0) ||
  report.overlap.length > 0 ||
  knobsDiffer ||
  results.some((r) => r.killed) ||
  (baseline && grown && (grown.uncovered.length || grown.overCap.length || grown.killed.length)) ||
  (!baseline && !flag('--write-baseline'))
if (!baseline && !flag('--write-baseline') && !flag('--json'))
  console.log('  no baseline yet: run --write-baseline once and check it in')
process.exit(failed ? 1 : 0)
