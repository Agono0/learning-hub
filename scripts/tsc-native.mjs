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
 *   3. node_modules/.bin/tsc (the JavaScript compiler, reported on stderr so a fallback is
 *      never silent)
 *
 * Flags: this is a pass-through. It adds nothing, so a caller that passes a flag the native
 * compiler does not accept gets the compiler's own error rather than a different one.
 *
 * Exit codes: the compiler's own status is passed through unchanged. Two failures are this
 * wrapper's own and are distinguishable from it: 2 when there is no compiler to run, and 3 when
 * the compiler was killed by a signal (an OOM kill on a small box) and therefore verified nothing.
 * A gate that reads 3 must treat the typecheck as not verified, not as failed.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readlinkSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)))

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
  if (forced) return { bin: forced, how: 'forced by TSC_NATIVE_FORCE_BIN (tests only)' }
  const pkg = platformPackage()
  const dirs = pkg
    ? [
        join(repoRoot, 'node_modules', 'typescript7', 'node_modules', pkg),
        join(repoRoot, 'node_modules', pkg),
      ]
    : []
  for (const dir of dirs) {
    const bin = join(dir, 'lib', 'tsc')
    if (existsSync(bin)) return { bin, how: `native ${pkg} (${dir.slice(repoRoot.length + 1)})` }
  }
  const jsBin = join(repoRoot, 'node_modules', '.bin', 'tsc')
  if (existsSync(jsBin)) {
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
    return { bin: target, how: 'javascript compiler (no native binary for this platform)' }
  }
  return null
}

const found = resolveCompiler()
if (!found) {
  console.error(
    'tsc-native: no TypeScript compiler found (looked for the native platform package and node_modules/.bin/tsc)',
  )
  process.exit(2)
}
if (found.how.startsWith('javascript'))
  console.error(`tsc-native: falling back to the ${found.how}`)

const result = spawnSync(found.bin, process.argv.slice(2), { stdio: 'inherit', cwd: process.cwd() })
if (result.error) {
  console.error(`tsc-native: could not run ${found.bin} (${found.how}): ${result.error.message}`)
  process.exit(2)
}
if (result.status === null) {
  // Killed by a signal, which on a small box is what the OOM killer does. This must not read as
  // tsc's own exit 2 (a configuration error) or as a typecheck that failed: nothing was compiled,
  // so nothing was verified. 3 is its own answer, and the message names the compiler and the
  // project so a log says what died.
  const project = process.argv.slice(2).join(' ') || 'the current project'
  console.error(
    `tsc-native: ${found.how} was killed by ${result.signal ?? 'a signal'} while checking ${project}; nothing was verified`,
  )
  process.exit(3)
}
if (result.status !== 0) console.error(`tsc-native: ${found.how} exited ${result.status}`)
process.exit(result.status)
