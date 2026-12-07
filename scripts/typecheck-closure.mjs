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
 *
 * A run that cannot resolve the workspace is not a typecheck (#5928). On a tree with no workspace
 * install - an ad-hoc `node_modules` outside the repo, a clone that was never installed - every
 * `@learning-hub/*` import fails with TS2307, the failures land in the files that were asked about,
 * and the run reads as "your change is broken" while proving nothing about the types. One TS2307 for
 * an `@learning-hub/` specifier now stops the run with the sentence that says so and exit 2, which
 * the runner reports as COULD-NOT-RUN: a genuine type error and a missing install must not look
 * alike.
 *
 * Whole-package `tsc -p packages/db/tsconfig.json` is not a lane command on a 2 GB box: the native
 * compiler is killed near 1.7 GB on it, at any heap setting, and the JavaScript one is worse. A
 * closure of a few changed files fits in about 70 s; `--group` keeps one program per file when the
 * set mixes surfaces.
 */
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { unresolvedWorkspaceImports } from './lib/tsc-diagnostics.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

/**
 * Files whose own import closure does not fit a lane box, and the peak each one reached.
 *
 * A memory kill on one of these is not news, and it is not a pass either: the file's types are
 * unverified until its closure comes down. Listing them here prints the gap as a gap, instead of
 * scrolling past as a generic memory hint, and keeps the size of the problem visible: a route handler
 * whose type closure needs 1.7 GB is importing far more than it uses. Remove an entry the moment its
 * program fits - the script says so when that happens.
 *
 * Empty now, and the one entry it held is the reason this stays: `ai/feynman/grade/route.ts` was
 * killed at 1756 MB because the db type graph reached every AI route through `@/lib/ai`; with that
 * graph gone its closure is 1145 files and the program runs clean. Add a file here only with a peak
 * measured on the box that could not run it, and an issue for bringing the closure down.
 */
const KNOWN_CLOSURE_GAPS = {}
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

/**
 * tsconfig JSON with comments and trailing commas removed, or null when it cannot be read.
 *
 * Not a regex: the paths map here has a key that begins with a slash-star and a value that ends
 * with one, so a comment-stripping pattern pairs them up and eats the whole map - which is exactly
 * what this function is read for.
 */
function readConfig(config) {
  if (!existsSync(config)) return null
  const text = readFileSync(config, 'utf8')
  let out = ''
  let inString = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      out += ch
      if (ch === '\\') out += text[++i] ?? ''
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      out += ch
      continue
    }
    if (ch === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++
      out += '\n'
      continue
    }
    if (ch === '/' && text[i + 1] === '*') {
      i += 2
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++
      i++
      continue
    }
    out += ch
  }
  try {
    return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'))
  } catch {
    return null
  }
}

/**
 * Does this project pin `@learning-hub/*` to paths of its own?
 *
 * `apps/web/tsconfig.json` maps every workspace package to `../../packages/<name>/src/...`, and a
 * paths entry beats node_modules, so a program extending it always reads this tree no matter where
 * the symlinks point. A program extending `packages/db/tsconfig.json` has no such map and falls
 * through to node_modules.
 */
function pinsWorkspacePaths(config, seen = new Set()) {
  const json = readConfig(config, seen)
  if (!json) return false
  const paths = json.compilerOptions?.paths
  if (
    paths &&
    Object.keys(paths).some((key) => key === '@learning-hub/*' || key.startsWith('@learning-hub/'))
  ) {
    return true
  }
  const ext = json.extends
  if (typeof ext === 'string' && ext.startsWith('.'))
    return pinsWorkspacePaths(resolve(dirname(config), ext), seen)
  return false
}

/**
 * `apps/web`'s map for `@learning-hub/*`, with each value resolved against the config that declares
 * it, so a program whose own config has no map can still be checked against this tree.
 *
 * Only the workspace keys are taken: `@/*` belongs to the web app and means nothing in a package.
 * A value that resolves outside this tree makes the map useless for pinning, so it is not offered.
 *
 * TypeScript 7 removed `baseUrl`, so a `paths` value is read relative to the config file that
 * carries it. The caller rewrites these against the generated config's directory; handing the
 * compiler root-relative values fails with `error TS5102: Option 'baseUrl' has been removed`.
 */
function workspacePaths() {
  const web = join(root, 'apps/web/tsconfig.json')
  const paths = readConfig(web)?.compilerOptions?.paths
  if (!paths) return null
  const out = {}
  for (const [key, values] of Object.entries(paths)) {
    if (!key.startsWith('@learning-hub/')) continue
    const resolved = values.map((value) => resolve(dirname(web), value))
    if (resolved.some((value) => relative(root, value).startsWith('..'))) return null
    out[key] = resolved
  }
  return Object.keys(out).length ? out : null
}

/** Workspace links in node_modules that land outside this tree, with both paths. */
function workspaceLinksOutsideTree() {
  const scope = join(root, 'node_modules', '@learning-hub')
  if (!existsSync(scope)) return []
  const outside = []
  for (const name of readdirSync(scope)) {
    const link = join(scope, name)
    let real
    try {
      real = realpathSync(link)
    } catch {
      continue
    }
    if (relative(root, real).startsWith('..')) outside.push(`${link} -> ${real}`)
  }
  return outside
}

/**
 * A program that would resolve `@learning-hub/*` through node_modules must be pointed at this tree.
 *
 * A worktree's node_modules is usually a symlink to the clone's, and the workspace links inside it
 * are relative, so `node_modules/@learning-hub/core` lands in the clone - a different checkout at a
 * different commit. The closure then typechecks against that tree and reports its errors as the
 * author's: on 2026-12-06 `packages/db` "failed to typecheck" with two TS2307s for modules that
 * exist in the worktree, because the core it resolved was the clone's, older, and did not have them.
 * The exports map was honoured the whole time; it was pointed somewhere else.
 *
 * Checked per program, because whether it matters depends on the config the program extends: a
 * project with `paths` for the workspace is pinned to this tree and is fine either way. For a
 * project without one, the answer is to pin it here rather than to give up: `apps/web`'s map is
 * injected into the generated config, so `packages/core`, `packages/db` and `packages/ai-adapters`
 * are checked against this tree's own sources. Refusing is what is left when there is no map to
 * inject, because then the program can only read the links and its result would be about another
 * checkout. Naming the config and both paths is the difference between "your change broke this" and
 * "your instrument is looking at the wrong tree".
 *
 * Returns the map to inject, or null when the program is already pinned by its own config.
 */
function pinProgramToThisTree(project, groupFiles) {
  if (pinsWorkspacePaths(project.config)) return null
  const outside = workspaceLinksOutsideTree()
  if (!outside.length) return null
  const paths = workspacePaths()
  const files = groupFiles.map((file) => relative(root, file)).join(', ')
  if (!paths) {
    console.error(
      `typecheck-closure: ${relative(root, project.config)} extends no paths map for @learning-hub/*, so ${files} would resolve the workspace through node_modules - and ${outside.length} link(s) there land outside ${root}:\n  ${outside.join('\n  ')}\nPoint node_modules at this tree, or run the program under a config that maps the workspace, and run again.`,
    )
    process.exit(2)
  }
  console.error(
    `typecheck-closure: ${relative(root, project.config)} extends no paths map for @learning-hub/*, so ${files} would resolve the workspace through node_modules - and ${outside.length} link(s) there land outside ${root}. Checking it against this tree with apps/web's map instead.`,
  )
  return paths
}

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
let notInstalled = false

for (const { project, files: groupFiles } of programs) {
  const pinned = pinProgramToThisTree(project, groupFiles)
  const declarations = ambientDeclarations(project.dir).filter((file) => !groupFiles.includes(file))
  const dir = mkdtempSync(join(tmpdir(), 'lh-closure-'))
  const config = join(dir, 'tsconfig.json')
  // Relative to this config's own directory, never the repo root: TypeScript 7 has no `baseUrl`.
  const injected = pinned
    ? Object.fromEntries(
        Object.entries(pinned).map(([key, values]) => [
          key,
          values.map((value) => relative(dir, value)),
        ]),
      )
    : null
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
          ...(injected ? { paths: injected } : {}),
        },
        include: [],
        files: [...groupFiles, ...declarations],
      },
      null,
      2,
    ),
  )

  // This line used to read `closure: 1 file(s)`, and 1 was the number of inputs asked about, not the
  // size of the program those inputs pull - a median route handler resolves about 773 files. Two
  // readers took it for the closure, and it is the same failure as the census that read a comment as
  // an import: an instrument answering a narrower question than its label. Print both numbers and
  // name them.
  let programFiles = null
  const listed = spawnSync(
    process.execPath,
    [join(root, 'scripts/tsc-native.mjs'), '-p', config, '--listFilesOnly'],
    { cwd: root, encoding: 'utf8' },
  )
  if (listed.status === 0 && listed.stdout) {
    programFiles = listed.stdout.split('\n').filter((line) => line.trim().startsWith('/')).length
  }
  console.log(
    `inputs: ${groupFiles.length} file(s) in ${groupFiles[0]} (extends ${relative(root, project.config)}${injected ? ', workspace paths from apps/web' : ''})`,
  )
  console.log(
    programFiles
      ? `program: ${programFiles} file(s) resolved from those inputs`
      : 'program: not measured - this compiler did not answer --listFilesOnly',
  )
  const run = spawnSync(process.execPath, [join(root, 'scripts/tsc-native.mjs'), '-p', config], {
    cwd: root,
    encoding: 'utf8',
  })
  // Captured rather than inherited: the output is read for the one failure that is about the tree
  // and not about the code (#5928), and then printed unchanged.
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}`
  process.stdout.write(output)
  const knownGapFile = groupFiles
    .map((file) => relative(root, file))
    .find((file) => KNOWN_CLOSURE_GAPS[file])
  const knownGap = knownGapFile ? KNOWN_CLOSURE_GAPS[knownGapFile] : null
  // tsc-native.mjs reports a signal kill itself and exits non-zero without the signal on this
  // process, so the exit status alone cannot tell a memory kill from a type error. Its own sentence
  // is the reliable signal, and misreading a kill as a type error is how a gap gets called a failure
  // of the code.
  const killedForMemory =
    run.status === 137 ||
    run.signal === 'SIGKILL' ||
    /was killed by (SIGKILL|a signal) while checking/.test(output)
  if (killedForMemory) {
    if (knownGapFile && knownGap) {
      console.error(
        `closure: KNOWN GAP - ${knownGapFile} is NOT verified. Its program reached ${knownGap.peakMb} MB\n` +
          `on a ${knownGap.boxMb} MB box and the compiler was killed for memory. The work item to bring\n` +
          `its closure down is ${knownGap.issue}. Unverified is not passing.`,
      )
    } else {
      console.error(
        'closure: killed for memory. Split this group with --group, or one file per program: a route\n' +
          'handler or anything importing @learning-hub/db is its own program.',
      )
    }
    // 2 is this repo's "could not run": the compiler died, so nothing was verified. The runner
    // reports it as COULD-NOT-RUN, which is neither a pass nor a finding.
    killed = true
  } else if (run.status === 0 && knownGapFile) {
    console.log(
      `closure: the known gap closed - ${knownGapFile} typechecks now; remove it from KNOWN_CLOSURE_GAPS.`,
    )
  }
  if (run.status !== 0) {
    const unresolved = unresolvedWorkspaceImports(output)
    if (unresolved.length) {
      console.error(
        `typecheck-closure: the tree is not installed - ${unresolved.length} @learning-hub import(s) did not resolve (first: ${unresolved[0]}). Run the workspace install (npm install at the repo root), then run this again. Nothing was typechecked.`,
      )
      // 2, the repo's could-not-run: this run says nothing about the types it was given.
      notInstalled = true
      break
    }
    failed = run.status ?? 137
  }
}

process.exit(killed || notInstalled ? 2 : failed)
