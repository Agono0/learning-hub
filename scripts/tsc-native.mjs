#!/usr/bin/env node
/**
 * Runs the native TypeScript compiler (the 7.x `tsc`, a Go binary shipped as a platform
 * package) with the arguments it is given, and falls back to the JavaScript compiler only
 * when no native binary for this platform is installed.
 *
 * Why this exists: the tree needs two compilers at once.
 *   - typechecking wants the native one. It is what fits a small box: on a 1993 MB / 1 CPU
 *     box the JavaScript compiler aborted on `packages/core` alone after 19.3 s (V8 heap),
 *     and the native binary typechecked the same project clean in 10.6 s.
 *   - linting needs the JavaScript one. typescript-eslint 8.74 refuses to load against 7.x
 *     ("typescript-eslint does not support TS 7.0"), because it drives the compiler through
 *     its JavaScript API and the native binary has none.
 * One `typescript` directory cannot be both, so `node_modules/typescript` stays the 6.x
 * JavaScript compiler for the lint stack, and the native 7.x compiler is installed beside it
 * as `typescript7` (an alias of `typescript@^7.0.2`). Every `typecheck` script calls this
 * file instead of a bare `tsc`, which is the only place the choice is made.
 *
 * Resolution order, first hit wins:
 *   1. node_modules/typescript7/node_modules/@typescript/typescript-<platform>/lib/tsc
 *   2. node_modules/@typescript/typescript-<platform>/lib/tsc
 *   3. node_modules/typescript7/lib/tsc.js, run through node: the entry 7.x actually ships, because
 *      its platform package carries the lib .d.ts files and no binary at all (files: ["lib"], no
 *      bin) and `typescript7/bin/tsc` imports this file (#5927)
 *   4. node_modules/.bin/tsc, the JavaScript compiler - only when TSC_NATIVE_ALLOW_JS=1 asks for
 *      it, because falling back to it silently is how every typecheck came to run the 1.7 GB
 *      compiler while this header said it ran the native one (#5927)
 * When none of the first three exists the wrapper exits 2 and names the JavaScript compiler it did
 * not use and the variable that would use it, rather than typechecking with a compiler it never
 * said it chose.
 *
 * Flags: this is a pass-through. It adds nothing, so a caller that passes a flag the native
 * compiler does not accept gets the compiler's own error rather than a different one.
 *
 * Two variables exist for the tests and for nothing else, and both say so in their names:
 * TSC_NATIVE_FORCE_BIN runs a stub compiler instead of resolving one, and TSC_NATIVE_REPO_ROOT
 * resolves against a fake node_modules layout instead of this checkout. Neither is read in a real
 * run, and a typecheck that sets one is testing this wrapper, not the tree.
 *
 * Exit codes: a compiler's own status is passed through unchanged. 2 is this wrapper's answer for
 * "no compiler ran": either there was none to run, or the compiler was killed by a signal (an OOM
 * kill on a small box) and therefore verified nothing. The message says which, and names the
 * compiler, the signal and the project, so a log tells them apart; the code alone does not, because
 * 2 is the repo's existing "could not run" convention (scripts/merge-reverts, check-client-graph,
 * check-migration-collisions, check-wiring, check-spec-map) and a gate already reads it that way.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readlinkSync, realpathSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// The tests point this at a fake node_modules layout; a real run reads this checkout.
const repoRoot = process.env.TSC_NATIVE_REPO_ROOT
  ? resolve(process.env.TSC_NATIVE_REPO_ROOT)
  : dirname(dirname(fileURLToPath(import.meta.url)))

/** npm's platform package naming for the native compiler. */
function platformPackage() {
  const arch = {
    x64: 'x64',
    arm64: 'arm64',
    arm: 'arm',
    ppc64: 'ppc64',
    s390x: 's390x',
    riscv64: 'riscv64',
    loong64: 'loong64',
    mips64el: 'mips64el',
  }[process.arch]
  const platform = {
    linux: 'linux',
    darwin: 'darwin',
    win32: 'win32',
    freebsd: 'freebsd',
    openbsd: 'openbsd',
    netbsd: 'netbsd',
    sunos: 'sunos',
    aix: 'aix',
  }[process.platform]
  if (!arch || !platform) return null
  return `@typescript/typescript-${platform}-${arch}`
}

function candidate(pkg) {
  return pkg ? join(repoRoot, 'node_modules', pkg, 'lib', 'tsc') : null
}

function resolveCompiler() {
  // Tests only: a stub compiler lets the tests drive a killed child, an exit 1 and an exit 0
  // through this wrapper instead of testing a copy of its logic.
  const forced = process.env.TSC_NATIVE_FORCE_BIN
  if (forced) return { bin: forced, args: [], how: 'forced by TSC_NATIVE_FORCE_BIN (tests only)' }
  const pkg = platformPackage()
  const dirs = pkg
    ? [
        join(repoRoot, 'node_modules', 'typescript7', 'node_modules', pkg),
        join(repoRoot, 'node_modules', pkg),
      ]
    : []
  for (const dir of dirs) {
    const bin = join(dir, 'lib', 'tsc')
    if (existsSync(bin))
      return { bin, args: [], how: `native ${pkg} (${dir.slice(repoRoot.length + 1)})` }
  }
  // The entry 7.x ships. Its platform package has the lib .d.ts files and no binary, and
  // `typescript7/bin/tsc` imports this file, so node runs the compiler the package means by `tsc`.
  const entry7 = join(repoRoot, 'node_modules', 'typescript7', 'lib', 'tsc.js')
  if (existsSync(entry7))
    return {
      bin: process.execPath,
      args: [entry7],
      how: `typescript7 lib/tsc.js (${relative(repoRoot, entry7)})`,
    }
  const jsBin = join(repoRoot, 'node_modules', '.bin', 'tsc')
  if (existsSync(jsBin)) {
    if (process.env.TSC_NATIVE_ALLOW_JS !== '1')
      return {
        bin: null,
        args: [],
        how: 'none',
        why: `only the JavaScript compiler is installed (${relative(repoRoot, jsBin)}), and it is not used unless TSC_NATIVE_ALLOW_JS=1`,
      }
    let target = jsBin
    try {
      target = realpathSync(jsBin)
    } catch {
      try {
        target = join(dirname(jsBin), readlinkSync(jsBin))
      } catch {
        /* keep the symlink path */
      }
    }
    return { bin: target, args: [], how: 'javascript compiler (TSC_NATIVE_ALLOW_JS=1)' }
  }
  return {
    bin: null,
    args: [],
    how: 'none',
    why: 'looked for the native platform package, node_modules/typescript7/lib/tsc.js and node_modules/.bin/tsc, and found none',
  }
}

const found = resolveCompiler()
if (!found.bin) {
  console.error(`tsc-native: no TypeScript compiler to run: ${found.why}`)
  process.exit(2)
}
if (found.how.startsWith('javascript'))
  console.error(`tsc-native: falling back to the ${found.how}`)

const result = spawnSync(found.bin, [...found.args, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: process.cwd(),
})
if (result.error) {
  console.error(`tsc-native: could not run ${found.bin} (${found.how}): ${result.error.message}`)
  process.exit(2)
}
// A signal is the memory wall, not a type error: the kernel kills the compiler when the box runs out,
// and the exit status is null. It must not read as tsc's own exit 2 (a configuration error) or as a
// typecheck that failed: nothing was compiled, so nothing was verified. 2 says "could not run" in
// this repo's convention, and the message names the compiler, the signal and the project so the log
// says what died and which project was not checked.
if (result.status === null) {
  const project = process.argv.slice(2).join(' ') || 'the current project'
  console.error(
    `tsc-native: ${found.how} was killed by ${result.signal ?? 'a signal'} while checking ${project}; nothing was verified`,
  )
  process.exit(2)
}
if (result.status !== 0) console.error(`tsc-native: ${found.how} exited ${result.status}`)
process.exit(result.status)
