#!/usr/bin/env node
/**
 * Typecheck a handful of changed files and the closure they import, on a box that cannot hold the
 * whole project.
 *
 * Why this exists: `apps/web` typechecked as one program peaks around 1.7 GB, and the boxes the lanes
 * run on have 1 GB, so `tsc -p apps/web/tsconfig.json --noEmit` and every partition of
 * `scripts/typecheck-web.sh` die with exit 137. A program built from a few changed files still pulls
 * their imports - about 2,600 files, which is most of `packages/core` - and that fits: seven seconds,
 * no memory pressure, and it names the file and line. It is a real typecheck with the app's own
 * options, not a transpile.
 *
 * Each program extends the tsconfig of the package its file lives in, not always apps/web's: a
 * worker file compiled against the web config cannot name Cloudflare's `D1Database`, so before this
 * the gate could not check worker code at all and said so by failing on types the file never uses.
 *
 * The unit is the closure, not the file list. A route handler under `apps/web/src/server` imports
 * `@learning-hub/db` and drags the server and database closure on top of the component tree; putting
 * one in the same program as a component is how a single program came to peak again. `--group` runs
 * each file as its own program, which is what you want when the set mixes surfaces.
 *
 *   node scripts/typecheck-closure.mjs apps/web/src/components/OperatorConsole.tsx
 *   node scripts/typecheck-closure.mjs --group apps/web/src/components/BlockEditor.tsx apps/web/src/server/handlers/x/route.ts
 *
 * What it does not cover: anything outside the closure. A type error in a file none of the given
 * files import will not appear here and still waits for CI. It answers "did I break the types I
 * touched", not "is the tree type-clean".
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const argv = process.argv.slice(2)
let group = false
let changed = false
let base = process.env.CI_BASE || 'origin/main'
const files = []
for (let index = 0; index < argv.length; index += 1) {
  const arg = argv[index]
  if (arg === '--group') group = true
  else if (arg === '--changed') changed = true
  else if (arg === '--base') base = argv[++index] ?? base
  else if (arg.startsWith('--changed=')) {
    changed = true
    base = arg.slice('--changed='.length)
  } else if (arg.startsWith('--base=')) base = arg.slice('--base='.length)
  else files.push(resolve(process.cwd(), arg))
}

/**
 * The changed `.ts`/`.tsx` files against `base`, or null when git cannot answer.
 *
 * The comparison is base against the working tree, not base against HEAD, and untracked files count
 * too: the box that cannot hold the whole program is also the box where the gate runs before a
 * commit, so a change that has not been committed yet is exactly what needs checking. In CI the
 * checkout is clean and this is the same set as base..HEAD.
 */
function changedFiles() {
  const diff = spawnSync('git', ['diff', '--name-only', '--diff-filter=ACMR', base], {
    cwd: root,
    encoding: 'utf8',
  })
  if (diff.status !== 0) {
    console.error(
      `closure: could not diff against ${base} (${diff.stderr.trim() || `exit ${diff.status}`}), so nothing was typechecked`,
    )
    return null
  }
  const untracked = spawnSync('git', ['ls-files', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
  })
  const lines = [...diff.stdout.split('\n'), ...(untracked.stdout ?? '').split('\n')]
  return [...new Set(lines.map((line) => line.trim()))]
    .filter((line) => /\.(ts|tsx)$/.test(line) && !/\.d\.ts$/.test(line))
    .map((line) => join(root, line))
}

if (changed) {
  const fromGit = changedFiles()
  if (fromGit === null) process.exit(2)
  files.push(...fromGit)
  console.log(`closure: ${fromGit.length} changed .ts/.tsx file(s) against ${base}`)
}

if (files.length === 0) {
  if (changed) {
    // Loud, not silent: the step ran, it looked, and there was nothing in the change set. A reader
    // of the log can tell this apart from a step that never started.
    console.log(`closure: no changed .ts/.tsx files against ${base}; nothing to typecheck`)
    process.exit(0)
  }
  console.error(
    'usage: node scripts/typecheck-closure.mjs [--group] [--changed [--base <ref>]] <file>...',
  )
  process.exit(2)
}

/** The nearest tsconfig.json at or above a file, inside the repo; apps/web's is the last resort. */
function projectFor(file) {
  let dir = dirname(file)
  for (;;) {
    const candidate = join(dir, 'tsconfig.json')
    if (existsSync(candidate)) return { dir, config: candidate }
    if (dir === root) break
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return { dir: join(root, 'apps/web'), config: join(root, 'apps/web/tsconfig.json') }
}

/**
 * The package's own ambient declarations. `apps/worker/src/worker.d.ts` is how the worker names
 * `D1Database`, and it is reached through that project's `include`, which a program built from an
 * explicit `files` list does not carry. Skipping these would make the worker config fail on exactly
 * the bindings it declares.
 */
function ambientDeclarations(projectDir) {
  const found = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist') continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.d.ts')) found.push(full)
    }
  }
  walk(projectDir)
  return found
}

/** One program per group, and every group extends the config of the package its files live in. */
const programs = []
if (group) {
  for (const file of files) programs.push({ project: projectFor(file), files: [file] })
} else {
  const byProject = new Map()
  for (const file of files) {
    const project = projectFor(file)
    if (!byProject.has(project.config)) byProject.set(project.config, { project, files: [] })
    byProject.get(project.config).files.push(file)
  }
  programs.push(...byProject.values())
}
let failed = 0
let killed = false

for (const { project, files: groupFiles } of programs) {
  const declarations = ambientDeclarations(project.dir).filter((file) => !groupFiles.includes(file))
  const dir = mkdtempSync(join(tmpdir(), 'lh-closure-'))
  const config = join(dir, 'tsconfig.json')
  writeFileSync(
    config,
    JSON.stringify(
      {
        extends: project.config,
        compilerOptions: {
          noEmit: true,
          skipLibCheck: true,
          incremental: false,
          // This config lives under os.tmpdir(), so nothing above it carries the repo's
          // node_modules/@types and every file that touches `process` or `node:fs` reports TS2591
          // "Cannot find name 'process'" whether or not the code is fine. Name the types here, at the
          // root, so a clean run means clean and a real TS2591 in someone's file still shows.
          types: ['node'],
          typeRoots: [join(root, 'node_modules/@types')],
        },
        include: [],
        files: [...groupFiles, ...declarations],
      },
      null,
      2,
    ),
  )

  console.log(
    `closure: ${groupFiles.length} file(s) in ${groupFiles[0]} (extends ${relative(root, project.config)})`,
  )
  const run = spawnSync(process.execPath, [join(root, 'scripts/tsc-native.mjs'), '-p', config], {
    cwd: root,
    encoding: 'utf8',
    stdio: 'inherit',
  })
  if (run.status === 137 || run.signal === 'SIGKILL') {
    console.error(
      'closure: killed for memory. Split this group with --group, or one file per program: a route\n' +
        'handler or anything importing @learning-hub/db is its own program.',
    )
    // 2 is this repo's "could not run": the compiler died, so nothing was verified. The runner
    // reports it as COULD-NOT-RUN, which is neither a pass nor a finding.
    killed = true
  }
  if (run.status !== 0) failed = run.status ?? 137
}

process.exit(killed ? 2 : failed)
