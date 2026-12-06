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
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2)
const group = args.includes('--group')
const files = args
  .filter((arg) => !arg.startsWith('--'))
  .map((file) => resolve(process.cwd(), file))

if (files.length === 0) {
  console.error('usage: node scripts/typecheck-closure.mjs [--group] <file>...')
  process.exit(2)
}

/** One program per group; `--group` makes every file its own group. */
const groups = group ? files.map((file) => [file]) : [files]
let failed = 0

for (const groupFiles of groups) {
  const dir = mkdtempSync(join(tmpdir(), 'lh-closure-'))
  const config = join(dir, 'tsconfig.json')
  writeFileSync(
    config,
    JSON.stringify(
      {
        extends: join(root, 'apps/web/tsconfig.json'),
        compilerOptions: { noEmit: true, skipLibCheck: true, incremental: false },
        include: [],
        files: groupFiles,
      },
      null,
      2,
    ),
  )

  console.log(`closure: ${groupFiles.length} file(s) in ${groupFiles[0]}`)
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
  }
  if (run.status !== 0) failed = run.status ?? 137
}

process.exit(failed)
