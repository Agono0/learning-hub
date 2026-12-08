#!/usr/bin/env node
/**
 * Chunked closure typecheck.
 *
 *   node scripts/chunked-typecheck.mjs <file> [<file> ...] [options]
 *   node scripts/chunked-typecheck.mjs --from=list.txt [options]
 *
 * Takes source files, resolves each one's import closure itself (relative imports, tsconfig
 * `paths` aliases, `index.*` barrels, `.js` -> `.ts` specifiers), then runs tsc over that
 * closure in chunks small enough to fit this box, and prints errors per file.
 *
 * Start with --resolve-only. It prints each seed's closure and the chunking in under a second
 * without compiling, so you learn cheap from over-the-wall before spending a 20-second run that
 * can be killed at the wall. On this box an apps/web component's closure is about 2300 files and
 * the compiler reads about 3100, which peaks at 1700-1810 MB against 1993 MB total.
 *
 * Why chunks: the whole-project `tsc -p apps/web/tsconfig.json` cannot finish here (1993 MiB,
 * 1 core, killed at ~1.7 GB). A single component's closure is a few thousand files and can also
 * be killed. Each chunk is its own program, so a chunk's peak is bounded by that chunk's closure
 * rather than by the tree. A chunk killed at its peak is reported as did-not-fit with the peak,
 * never as red: a box limit is not a code failure.
 *
 * The config is files-only and absolute, with no `extends` and no `include`, because an inherited
 * `include` or a `baseUrl` drags the project graph in and that is what the box cannot carry.
 * `skipLibCheck` is on: this checks the code, not the packages' own declarations.
 *
 * What it prints: the resolved closure (the exact file list), the exact tsc invocation per chunk,
 * each chunk's files/program/exit/wall/peak, then errors grouped by file.
 *
 * Exit: 0 clean, 1 errors found, 2 usage or setup problem, 3 a chunk did not fit (incomplete).
 * Exit 3 is never a pass. A chunk killed at the box's memory wall means those files were not
 * checked, so the run says which chunks did not fit and what their peak was, and it never prints a
 * clean result for them.
 * When a chunk did not fit and another chunk also reported errors, exit is 1 and the did-not-fit
 * is still printed: an error you can act on outranks an incomplete run.
 *
 * Options
 *   --from=FILE          read seeds from FILE (one path per line; `-` reads stdin)
 *   --max-files=N        max resolved closure per chunk (default 600)
 *   --tsconfig=PATH      force one project config instead of each file's nearest tsconfig.json
 *   --compiler=js|native force the compiler (default: the native binary when present)
 *   --chunk-timeout=S    seconds per chunk (default 300; a timeout is reported, not retried)
 *   --heap=MB            NODE_OPTIONS heap cap for the JS compiler only; INERT on the native binary,
 *                        which is an ELF and never reads NODE_OPTIONS (measured on this repo)
 *   --resolve-only       resolve and print the closure, run no compiler (a fast dry run)
 *   --keep-config        leave the generated tsconfig files on disk and print their paths
 *   --no-list            do not print the full checked-file list (counts still printed)
 *   --json               machine-readable summary on stdout
 */

import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

// ---------------------------------------------------------------- arguments

const argv = process.argv.slice(2)
const opts = {
  seeds: [],
  from: null,
  maxFiles: 600,
  tsconfig: null,
  compiler: null,
  chunkTimeout: 300,
  heap: null,
  keepConfig: false,
  resolveOnly: false,
  list: true,
  json: false,
}
const usageErrors = []

for (const arg of argv) {
  if (arg.startsWith('--from=')) opts.from = arg.slice('--from='.length)
  else if (arg.startsWith('--max-files=')) opts.maxFiles = Number(arg.slice('--max-files='.length))
  else if (arg.startsWith('--tsconfig=')) opts.tsconfig = arg.slice('--tsconfig='.length)
  else if (arg.startsWith('--compiler=')) opts.compiler = arg.slice('--compiler='.length)
  else if (arg.startsWith('--chunk-timeout='))
    opts.chunkTimeout = Number(arg.slice('--chunk-timeout='.length))
  else if (arg.startsWith('--heap=')) opts.heap = Number(arg.slice('--heap='.length))
  else if (arg === '--keep-config') opts.keepConfig = true
  else if (arg === '--resolve-only') opts.resolveOnly = true
  else if (arg === '--no-list') opts.list = false
  else if (arg === '--json') opts.json = true
  else if (arg === '-h' || arg === '--help') opts.help = true
  else if (arg.startsWith('--')) usageErrors.push(`unknown option ${arg}`)
  else opts.seeds.push(arg)
}

if (opts.help) {
  process.stdout.write(
    fs
      .readFileSync(new URL(import.meta.url), 'utf8')
      .split('*/')[0]
      .replace(/^\/\*\*?/, ''),
  )
  process.exit(0)
}
if (!Number.isFinite(opts.maxFiles) || opts.maxFiles < 1)
  usageErrors.push('--max-files must be a positive integer')
if (!Number.isFinite(opts.chunkTimeout) || opts.chunkTimeout < 1)
  usageErrors.push('--chunk-timeout must be a positive integer')

if (opts.from) {
  const text = opts.from === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(opts.from, 'utf8')
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (t && !t.startsWith('#')) opts.seeds.push(t)
  }
}
if (opts.seeds.length === 0) usageErrors.push('no files given (pass paths, or --from=FILE)')
if (usageErrors.length) {
  for (const e of usageErrors) process.stderr.write(`chunked-typecheck: ${e}\n`)
  process.stderr.write(
    'usage: node scripts/chunked-typecheck.mjs <file> [...] [--max-files=600] [--tsconfig=PATH] [--from=FILE]\n',
  )
  process.exit(2)
}

// ---------------------------------------------------------------- repo and compiler

function repoRoot() {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
  } catch {
    return process.cwd()
  }
}
const REPO = repoRoot()
const rel = (p) => path.relative(REPO, p) || p

// Ask the binary whether it takes --singleThreaded instead of inferring it from the label. The flag
// was added because one native build accepts it and every native label was then given it by
// analogy; a build that rejects it answers `error TS5023` to every chunk and compiles nothing, so
// the run covers zero files while each chunk prints a diagnostic. One probe removes the class.
function acceptsSingleThreaded(bin) {
  try {
    const probe = spawnSync(bin, ['--singleThreaded', '--version'], { encoding: 'utf8' })
    return !/error TS5023/.test(`${probe.stdout ?? ''}${probe.stderr ?? ''}`)
  } catch {
    return false
  }
}

function pickCompiler() {
  const native = path.join(REPO, 'node_modules/@typescript/typescript-linux-x64/lib/tsc')
  const jsBin = path.join(REPO, 'node_modules/.bin/tsc')
  if (opts.compiler === 'js') return { bin: jsBin, kind: 'js', singleThreaded: false }
  if (opts.compiler === 'native')
    return { bin: native, kind: 'native', singleThreaded: acceptsSingleThreaded(native) }
  if (fs.existsSync(native))
    return { bin: native, kind: 'native', singleThreaded: acceptsSingleThreaded(native) }
  return { bin: jsBin, kind: 'js', singleThreaded: false }
}
const compiler = pickCompiler()
if (!fs.existsSync(compiler.bin)) {
  process.stderr.write(`chunked-typecheck: no compiler at ${compiler.bin}\n`)
  process.exit(2)
}
const compilerVersion = (() => {
  try {
    const r = spawnSync(compiler.bin, ['--version'], { encoding: 'utf8' })
    return (r.stdout || r.stderr || '').trim().split('\n').pop() || 'unknown'
  } catch {
    return 'unknown'
  }
})()

const boxRamMb = (() => {
  try {
    const m = /MemTotal:\s+(\d+) kB/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))
    return m ? Math.round(Number(m[1]) / 1024) : null
  } catch {
    return null
  }
})()

// ---------------------------------------------------------------- project configs

const showConfigCache = new Map()

/** Nearest tsconfig.json at or above the file's directory, inside the repo. */
function projectConfigFor(file) {
  if (opts.tsconfig) return path.resolve(opts.tsconfig)
  let dir = path.dirname(file)
  for (;;) {
    const candidate = path.join(dir, 'tsconfig.json')
    if (fs.existsSync(candidate)) return candidate
    if (dir === REPO || dir === path.dirname(dir)) break
    dir = path.dirname(dir)
  }
  const fallback = path.join(REPO, 'tsconfig.typecheck.json')
  return fs.existsSync(fallback) ? fallback : null
}

/** Effective compilerOptions and file list from the project's own resolution. */
function showConfig(configPath) {
  if (showConfigCache.has(configPath)) return showConfigCache.get(configPath)
  const r = spawnSync(compiler.bin, ['-p', configPath, '--showConfig'], {
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  })
  let value = null
  if (r.status === 0 && r.stdout) {
    try {
      value = JSON.parse(r.stdout)
    } catch {
      value = null
    }
  }
  if (!value) {
    process.stderr.write(
      `chunked-typecheck: could not read effective options from ${rel(configPath)}\n`,
    )
    value = { compilerOptions: {}, files: [] }
  }
  value.__dir = path.dirname(configPath)
  showConfigCache.set(configPath, value)
  return value
}

// ---------------------------------------------------------------- import closure

const TS_EXTS = ['.ts', '.tsx', '.mts', '.cts', '.d.ts', '.js', '.jsx', '.mjs', '.cjs', '.json']
const isTs = (p) => /\.(ts|tsx|mts|cts)$/.test(p)
const isSource = (p) => /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(p)

function existsFile(p) {
  try {
    return fs.statSync(p).isFile()
  } catch {
    return false
  }
}

/** Resolve a path-ish target to a real file: exact, extension, .js->.ts, directory index. */
function resolveTarget(base) {
  if (existsFile(base)) return base
  for (const ext of TS_EXTS) if (existsFile(base + ext)) return base + ext
  const jsExt = /\.(js|jsx|mjs|cjs)$/.exec(base)
  if (jsExt) {
    const stem = base.slice(0, -jsExt[0].length)
    for (const ext of TS_EXTS) if (existsFile(stem + ext)) return stem + ext
  }
  for (const ext of TS_EXTS) {
    const idx = path.join(base, 'index' + ext)
    if (existsFile(idx)) return idx
  }
  return null
}

function matchAlias(pattern, spec) {
  const star = pattern.indexOf('*')
  if (star === -1) return pattern === spec ? '' : null
  const pre = pattern.slice(0, star)
  const post = pattern.slice(star + 1)
  if (spec.length < pre.length + post.length) return null
  if (!spec.startsWith(pre) || !spec.endsWith(post)) return null
  return spec.slice(pre.length, spec.length - post.length)
}

/** alias table for one project: absolute targets, longest pattern first */
function aliasTable(projectDir, compilerOptions) {
  const paths = compilerOptions.paths || {}
  const keys = Object.keys(paths).sort((a, b) => {
    const aw = a.indexOf('*') === -1 ? a.length : a.indexOf('*')
    const bw = b.indexOf('*') === -1 ? b.length : b.indexOf('*')
    return bw - aw || b.length - a.length
  })
  return keys.map((key) => ({
    key,
    targets: (paths[key] || []).map((t) => (path.isAbsolute(t) ? t : path.resolve(projectDir, t))),
  }))
}

const IMPORT_PATTERNS = [
  /\bfrom\s*['"]([^'"\n]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
  /\bimport\s+['"]([^'"\n]+)['"]/g,
]

function specifiersIn(file) {
  let text
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch {
    return []
  }
  const found = new Set()
  for (const re of IMPORT_PATTERNS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text))) found.add(m[1])
  }
  return [...found]
}

function resolveSpecifier(spec, fromFile, projectDir, aliases) {
  if (spec.startsWith('node:') || spec.startsWith('http://') || spec.startsWith('https://'))
    return null
  if (spec.startsWith('.') || path.isAbsolute(spec)) {
    const base = path.isAbsolute(spec) ? spec : path.resolve(path.dirname(fromFile), spec)
    return resolveTarget(base)
  }
  for (const alias of aliases) {
    const rest = matchAlias(alias.key, spec)
    if (rest === null) continue
    for (const target of alias.targets) {
      const candidate = target.includes('*') ? target.replace('*', rest) : target
      const hit = resolveTarget(candidate)
      if (hit) return hit
    }
  }
  return nodeModulesTarget(spec) // a workspace package: follow the link, else it is a real dependency
}

/** A bare specifier that is really a workspace package: node_modules/<name> -> packages/<name>. */
function nodeModulesTarget(spec) {
  const parts = spec.split('/')
  const pkgName = spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
  const sub = spec.slice(pkgName.length + 1)
  let real
  try {
    real = fs.realpathSync(path.join(REPO, 'node_modules', pkgName))
  } catch {
    return null
  }
  // only workspace packages: a real dependency's sources are not this repo's code to check
  if (!real.startsWith(REPO + path.sep) || real.includes(`${path.sep}node_modules${path.sep}`))
    return null
  if (sub) {
    return (
      resolveTarget(path.join(real, sub)) ||
      resolveTarget(path.join(real, 'src', sub)) ||
      resolveTarget(path.join(real, 'dist', sub))
    )
  }
  const pkgJson = path.join(real, 'package.json')
  if (fs.existsSync(pkgJson)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgJson, 'utf8'))
      for (const field of ['types', 'typings', 'module', 'main']) {
        if (typeof pkg[field] === 'string') {
          const hit = resolveTarget(path.join(real, pkg[field]))
          if (hit) return hit
        }
      }
    } catch {
      /* unreadable package.json: fall through to the conventional entries */
    }
  }
  return resolveTarget(path.join(real, 'src/index')) || resolveTarget(path.join(real, 'index'))
}

/** A module specifier, not prose that happened to follow the word `from` in a string. */
function looksLikeModule(spec) {
  return /^[@a-zA-Z0-9._/-]+$/.test(spec) && !spec.includes('${') && spec.length < 120
}

const closureCache = new Map()

/** Breadth-first import closure of one seed, restricted to the repo and to TypeScript files. */
function closureOf(seed) {
  if (closureCache.has(seed)) return closureCache.get(seed)
  const configPath = projectConfigFor(seed)
  const config = showConfig(configPath)
  const projectDir = config.__dir
  const aliases = aliasTable(projectDir, config.compilerOptions)

  const seen = new Set([seed])
  const queue = [seed]
  const external = new Set()
  while (queue.length) {
    const file = queue.shift()
    for (const spec of specifiersIn(file)) {
      const hit = resolveSpecifier(spec, file, projectDir, aliases)
      if (!hit) {
        if (!spec.startsWith('.') && !path.isAbsolute(spec) && looksLikeModule(spec))
          external.add(spec)
        continue
      }
      if (!hit.startsWith(REPO + path.sep)) continue
      if (hit.includes(`${path.sep}node_modules${path.sep}`)) continue
      if (!isSource(hit)) continue
      if (seen.has(hit)) continue
      seen.add(hit)
      queue.push(hit)
    }
  }
  const result = { files: [...seen].sort(), configPath, projectDir, external: [...external].sort() }
  closureCache.set(seed, result)
  return result
}

// ---------------------------------------------------------------- seeds

const seeds = []
for (const given of opts.seeds) {
  const abs = path.resolve(given)
  if (!existsFile(abs)) {
    process.stderr.write(`chunked-typecheck: no such file: ${given}\n`)
    process.exit(2)
  }
  if (!isTs(abs)) {
    process.stderr.write(`chunked-typecheck: not a TypeScript source file: ${given}\n`)
    process.exit(2)
  }
  seeds.push(abs)
}

// group seeds by the project config that governs them, keeping the order given
const groups = new Map()
for (const seed of seeds) {
  const closure = closureOf(seed)
  const key = closure.configPath
  if (!groups.has(key)) groups.set(key, { configPath: key, seeds: [], external: new Set() })
  const g = groups.get(key)
  g.seeds.push({ seed, files: closure.files })
  for (const e of closure.external) g.external.add(e)
}

// Pack seeds into chunks whose union closure stays under the cap.
//
// A seed whose own closure is already over the cap is split into slices, and the seed rides in
// every slice. Two measured reasons, both on this box (1993 MB, 1 core):
//   - splitting does not lower the peak. tsc follows imports from whatever roots it is given, so a
//     slice of a closure is compiled in the same program as the whole closure: apps/web, one
//     component, closure 2299, program 2803, peak 1772-1813 MB at 600-file and at 1200-file slices,
//     and 1808 MB for the whole closure in one run.
//   - what it buys is attempts. A chunk at that peak completes or is killed roughly by luck, so four
//     slices are four attempts where one run is one attempt, and any killed slice is reported as
//     did-not-fit with its peak instead of passing as green. The seed in every slice is what keeps a
//     run from reporting "no errors" for a file whose only slice was killed.
function chunkGroup(group) {
  const chunks = []
  let current = { seeds: [], set: new Set() }
  const flush = () => {
    if (current.seeds.length) chunks.push(current)
    current = { seeds: [], set: new Set() }
  }
  for (const entry of group.seeds) {
    const own = entry.files
    if (own.length > opts.maxFiles) {
      flush()
      for (let i = 0; i < own.length; i += opts.maxFiles) {
        const slice = new Set(own.slice(i, i + opts.maxFiles))
        slice.add(entry.seed)
        chunks.push({ seeds: [entry.seed], set: slice, split: true })
      }
      continue
    }
    let added = 0
    for (const f of own) if (!current.set.has(f)) added += 1
    if (current.seeds.length > 0 && current.set.size + added > opts.maxFiles) flush()
    for (const f of own) current.set.add(f)
    current.seeds.push(entry.seed)
  }
  flush()
  return chunks
}

// ---------------------------------------------------------------- run one chunk

const RUSAGE_WRAPPER = `
import os, resource, subprocess, sys, time
tsc, cfg, log, single, timeout, heap = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4] == "1", float(sys.argv[5]), sys.argv[6]
env = dict(os.environ)
if heap != "none":
    env["NODE_OPTIONS"] = "--max-old-space-size=" + heap
args = [tsc, "-p", cfg, "--pretty", "false", "--listFiles"]
if single:
    args.append("--singleThreaded")
start = time.time()
code = 0
with open(log, "w") as fh:
    try:
        proc = subprocess.run(args, stdout=fh, stderr=subprocess.STDOUT, timeout=timeout, env=env)
        code = proc.returncode
    except subprocess.TimeoutExpired:
        code = 124
usage = resource.getrusage(resource.RUSAGE_CHILDREN)
if code < 0:
    code = 128 + (-code)
print("exit=%d wall=%.1f peakRSS=%dMB" % (code, time.time() - start, usage.ru_maxrss // 1024))
`

function writeChunkConfig(group, chunk, index) {
  const config = showConfig(group.configPath)
  const base = config.compilerOptions || {}
  const options = { ...base }
  delete options.plugins
  delete options.baseUrl
  options.incremental = false
  options.declaration = false
  options.declarationMap = false
  options.composite = false
  options.noEmit = true
  options.skipLibCheck = true
  options.types = Array.isArray(base.types) && base.types.length ? base.types : ['node']
  if (base.paths) {
    const abs = {}
    for (const [k, targets] of Object.entries(base.paths)) {
      abs[k] = targets.map((t) => (path.isAbsolute(t) ? t : path.resolve(config.__dir, t)))
    }
    options.paths = abs
  }
  const cfgPath = path.join(config.__dir, `tsconfig.chunked-${process.pid}-${index}.json`)
  fs.writeFileSync(
    cfgPath,
    JSON.stringify({ compilerOptions: options, files: [...chunk.set].sort() }, null, 2),
  )
  return cfgPath
}

function runChunk(cfgPath, label) {
  const log = path.join(os.tmpdir(), `chunked-typecheck-${process.pid}-${label}.log`)
  const r = spawnSync(
    'python3',
    [
      '-c',
      RUSAGE_WRAPPER,
      compiler.bin,
      cfgPath,
      log,
      compiler.singleThreaded ? '1' : '0',
      String(opts.chunkTimeout),
      opts.heap === null || compiler.singleThreaded ? 'none' : String(opts.heap),
    ],
    { encoding: 'utf8' },
  )
  const stats = /exit=(\d+) wall=([\d.]+)s? peakRSS=(\d+)MB/.exec(r.stdout || '')
  const out = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : ''
  return {
    exit: stats ? Number(stats[1]) : (r.status ?? 2),
    wall: stats ? Number(stats[2]) : null,
    peakMb: stats ? Number(stats[3]) : null,
    log,
    output: out,
    // when the wrapper did not report, its own stdout/stderr is the only explanation there is
    wrapper: stats
      ? null
      : `stdout=${(r.stdout || '').trim()} stderr=${(r.stderr || '').trim()} status=${r.status} error=${r.error ? String(r.error) : ''}`,
  }
}

const ERROR_LINE = /^(.+?)\((\d+),(\d+)\): (error|warning) (TS\d+): (.*)$/

function parseDiagnostics(output, closureSet) {
  const inClosure = []
  const outside = []
  const other = []
  let program = 0
  let last = null
  for (const rawLine of output.split('\n')) {
    const line = rawLine.replace(/\r$/, '')
    if (!line.trim()) continue
    if (line.startsWith('/') || /^[A-Za-z]:[\\/]/.test(line)) {
      if (/\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|json)$/.test(line.trim())) {
        if (isSource(line.trim())) program += 1
        last = null
        continue
      }
    }
    const m = ERROR_LINE.exec(line)
    if (m) {
      const file = path.resolve(m[1])
      const diag = {
        file,
        line: Number(m[2]),
        col: Number(m[3]),
        severity: m[4],
        code: m[5],
        message: m[6],
      }
      ;(closureSet.has(file) ? inClosure : outside).push(diag)
      last = diag
      continue
    }
    if (/^\s+\S/.test(line) && last) {
      last.message += ' ' + line.trim()
      continue
    }
    last = null
    other.push(line.trim())
  }
  return { inClosure, outside, other, program }
}

// ---------------------------------------------------------------- main loop

const report = {
  repo: REPO,
  boxRamMb,
  compiler: `${compiler.kind}(${compilerVersion})`,
  maxFilesPerChunk: opts.maxFiles,
  seeds: seeds.map(rel),
  projects: [],
  chunks: [],
  errors: [],
  outOfClosure: [],
  didNotFit: [],
  notes: [],
}

const cleanup = []
// A killed run leaves its generated configs behind: they are written inside the project (so `types`
// resolves the way the project's own run does), which means a leak shows up in `git status`. Sweep
// any stale ones at startup, and remove this run's on SIGTERM/SIGINT as well as on normal exit.
for (const [configPath] of groups) {
  const dir = path.dirname(configPath)
  try {
    for (const name of fs.readdirSync(dir)) {
      if (/^tsconfig\.chunked-\d+-/.test(name)) fs.unlinkSync(path.join(dir, name))
    }
  } catch {
    /* unreadable project dir: nothing to sweep */
  }
}
const removeConfigs = () => {
  for (const cfg of cleanup) {
    try {
      fs.unlinkSync(cfg)
    } catch {
      /* already gone */
    }
  }
}
process.on('SIGINT', () => {
  removeConfigs()
  process.exit(130)
})
process.on('SIGTERM', () => {
  removeConfigs()
  process.exit(143)
})
for (const [configPath, group] of groups) {
  const chunks = chunkGroup(group)
  const projectReport = {
    config: rel(configPath),
    seeds: group.seeds.length,
    closure: new Set(group.seeds.flatMap((s) => s.files)).size,
    external: [...group.external].sort(),
    chunks: [],
  }
  report.projects.push(projectReport)
  chunks.forEach((chunk, i) => {
    const label = `${path.basename(path.dirname(configPath)) || 'root'}-${i + 1}`
    if (opts.resolveOnly) {
      const chunkReport = {
        label,
        config: null,
        invocation: null,
        seeds: chunk.seeds.map(rel),
        files: chunk.set.size,
        split: Boolean(chunk.split),
        oversize: chunk.set.size > opts.maxFiles,
        program: null,
        exit: null,
        wall: null,
        peakMb: null,
        errors: 0,
        outOfClosure: 0,
        other: [],
        log: null,
      }
      projectReport.chunks.push(chunkReport)
      report.chunks.push(chunkReport)
      return
    }
    const cfgPath = writeChunkConfig(group, chunk, `${process.pid}-${label}`)
    if (opts.keepConfig) cleanup.push(cfgPath)
    else cleanup.push(cfgPath)
    const invocation = [
      compiler.bin,
      '-p',
      cfgPath,
      '--pretty',
      'false',
      '--listFiles',
      ...(compiler.singleThreaded ? ['--singleThreaded'] : []),
    ]
    const result = runChunk(cfgPath, label)
    const closureSet = new Set(chunk.set)
    const parsed = parseDiagnostics(result.output, closureSet)
    const chunkReport = {
      label,
      config: cfgPath,
      invocation,
      seeds: chunk.seeds.map(rel),
      files: chunk.set.size,
      split: Boolean(chunk.split),
      oversize: chunk.oversize,
      program: parsed.program,
      exit: result.exit,
      wall: result.wall,
      peakMb: result.peakMb,
      errors: parsed.inClosure.length,
      outOfClosure: parsed.outside.length,
      other: result.wrapper ? [...parsed.other, `wrapper: ${result.wrapper}`] : parsed.other,
      log: result.log,
    }
    projectReport.chunks.push(chunkReport)
    report.chunks.push(chunkReport)
    for (const d of parsed.inClosure) report.errors.push({ ...d, chunk: label })
    for (const d of parsed.outside) report.outOfClosure.push({ ...d, chunk: label })
    if (result.exit === 137 || result.exit === 134 || result.exit === 124) {
      report.didNotFit.push({
        label,
        exit: result.exit,
        peakMb: result.peakMb,
        files: chunk.set.size,
      })
    } else if (result.exit !== 0 && parsed.inClosure.length === 0) {
      report.notes.push(
        `chunk ${label} exited ${result.exit} without a file diagnostic (see ${result.log})`,
      )
    }
  })
}

// ---------------------------------------------------------------- output

const errorsByFile = new Map()
const seenDiag = new Set()
let duplicates = 0
for (const d of report.errors) {
  const key = `${d.file}|${d.line}|${d.col}|${d.code}`
  if (seenDiag.has(key)) {
    duplicates += 1
    continue
  }
  seenDiag.add(key)
  if (!errorsByFile.has(d.file)) errorsByFile.set(d.file, [])
  errorsByFile.get(d.file).push(d)
}

const allChecked = new Set()
for (const [configPath, group] of groups)
  for (const s of group.seeds) for (const f of s.files) allChecked.add(f)
report.checkedFiles = [...allChecked].sort()

const exit = report.errors.length > 0 ? 1 : report.didNotFit.length > 0 ? 3 : 0
report.exit = exit

if (opts.json) {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n')
} else {
  const w = (s = '') => process.stdout.write(s + '\n')
  w('chunked-typecheck: files-only closure typecheck')
  w(
    `repo=${REPO} box_ram=${boxRamMb ? boxRamMb + 'MB' : 'unknown'} compiler=${report.compiler} heap=${compiler.kind === 'native' ? 'inert' : 'node'} max_files_per_chunk=${opts.maxFiles}`,
  )
  w(`seeds=${seeds.length}`)
  for (const p of report.projects) {
    w(`project=${p.config} seeds=${p.seeds} closure=${p.closure} chunks=${p.chunks.length}`)
    if (p.external.length)
      w(`  external (bare specifiers left to tsc, not in the closure): ${p.external.join(', ')}`)
  }
  w('')
  for (const c of report.chunks) {
    if (opts.resolveOnly) {
      w(
        `chunk ${c.label} seeds=${c.seeds.length} files=${c.files}${c.split ? ' split' : ''} (resolve-only, nothing compiled)`,
      )
      continue
    }
    w(`invocation[${c.label}]: ${c.invocation.join(' ')}`)
    w(
      `chunk ${c.label} seeds=${c.seeds.length} files=${c.files} program=${c.program} exit=${c.exit} wall=${c.wall}s peakRSS=${c.peakMb}MB errors=${c.errors}${c.split ? ' split' : ''}`,
    )
    if (c.exit === 137)
      w(
        `  did-not-fit: killed at ${c.peakMb}MB (box ${boxRamMb}MB). Not a code failure; lower --max-files.`,
      )
    if (c.exit === 124)
      w(`  did-not-fit: exceeded --chunk-timeout=${opts.chunkTimeout}s. Not a code failure.`)
    if (c.exit === 134) w(`  did-not-fit: V8 heap OOM. Not a code failure.`)
    for (const o of c.other) w(`  tsc: ${o}`)
  }
  w('')
  if (opts.list) {
    w(`checked files (${report.checkedFiles.length}):`)
    for (const f of report.checkedFiles) w(rel(f))
  } else {
    w(`checked files: ${report.checkedFiles.length} (list suppressed by --no-list)`)
  }
  w('')
  if (errorsByFile.size === 0) {
    if (report.didNotFit.length) {
      w(
        `errors: none in the ${report.chunks.length - report.didNotFit.length} of ${report.chunks.length} chunks that completed; the did-not-fit chunks were not checked`,
      )
    } else {
      w('errors: none in the closure')
    }
  } else {
    w(
      `errors: ${[...errorsByFile.values()].reduce((n, a) => n + a.length, 0)} in ${errorsByFile.size} file(s)`,
    )
    for (const [file, diags] of [...errorsByFile].sort()) {
      w(`  ${rel(file)}  (${diags.length})`)
      for (const d of diags) w(`    ${d.line}:${d.col} ${d.code} ${d.severity} ${d.message}`)
    }
  }
  if (report.outOfClosure.length) {
    w(
      `out-of-closure diagnostics: ${report.outOfClosure.length} (not in the resolved closure; listed for honesty)`,
    )
    for (const d of report.outOfClosure.slice(0, 20))
      w(`  ${rel(d.file)} ${d.line}:${d.col} ${d.code} ${d.message}`)
  }
  if (duplicates) w(`duplicate diagnostics collapsed across chunks: ${duplicates}`)
  for (const n of report.notes) w(`note: ${n}`)
  if (report.didNotFit.length) {
    w(
      `did-not-fit chunks: ${report.didNotFit.map((d) => `${d.label}(exit ${d.exit}, peak ${d.peakMb}MB)`).join(', ')}`,
    )
  }
  if (opts.keepConfig) w(`kept configs: ${cleanup.join(' ')}`)
  w(
    `result: ${exit === 0 ? 'clean' : exit === 1 ? 'errors' : exit === 3 ? 'incomplete (a chunk did not fit)' : 'setup problem'} exit=${exit}`,
  )
}

if (!opts.keepConfig) removeConfigs()

process.exit(exit)
