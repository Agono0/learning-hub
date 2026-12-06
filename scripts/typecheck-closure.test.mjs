/**
 * The closure typecheck is the small-box path, so the proof that matters is that it can go red: a
 * step wired into the runner that cannot fail is worse than an unwired tool, because the runner
 * then reports that it checked. These tests plant a real type error in a real file and demand the
 * compiler's own diagnostic, and they pin the way the step could go green without checking
 * anything - a base git cannot resolve.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const script = join(root, 'scripts', 'typecheck-closure.mjs')
const probe = join(root, 'packages', 'core', 'src', 'planted-closure-probe.ts')
const workerProbe = join(root, 'apps', 'worker', 'src', 'planted-closure-probe.ts')

const run = (args) =>
  spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' })

test('a clean file typechecks green', () => {
  const result = run(['--group', 'packages/core/src/pages/freshness.ts'])
  assert.equal(result.status, 0, result.stdout + result.stderr)
})

test('a planted type error turns it red, with the compiler diagnostic and the line', () => {
  writeFileSync(probe, 'export const plantedTypeError: number = "not a number"\n')
  try {
    const result = run(['--group', 'packages/core/src/planted-closure-probe.ts'])
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}: ${result.stdout}`)
    assert.match(result.stdout + result.stderr, /error TS2322/)
    assert.match(result.stdout + result.stderr, /planted-closure-probe\.ts/)
  } finally {
    rmSync(probe, { force: true })
  }
})

test('a base git cannot resolve refuses instead of passing', () => {
  const result = run(['--changed', '--base', 'refs/heads/no-such-base-ref-for-this-test'])
  assert.equal(result.status, 2, result.stdout + result.stderr)
  assert.match(result.stderr, /could not diff against/)
})

/**
 * Every program used to extend apps/web's tsconfig, so a worker file was compiled against the web's
 * types: the room object needs Cloudflare's `D1Database`, which the web config does not carry, and
 * the gate went red on a file that was fine. The fix is that a program extends the config of the
 * package its file lives in. These two tests pin both halves: which config is used, and that the
 * worker config actually checks rather than only passing.
 */
test('a worker file is checked against the worker config, not the web one', () => {
  const result = run(['--group', 'apps/worker/tests/study-room-host-tools.test.ts'])
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /extends apps\/worker\/tsconfig\.json/)
})

test('a planted type error in a worker file turns it red, through the worker config', () => {
  writeFileSync(workerProbe, 'export const plantedTypeError: number = "not a number"\n')
  try {
    const result = run(['--group', 'apps/worker/src/planted-closure-probe.ts'])
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}: ${result.stdout}`)
    assert.match(result.stdout, /extends apps\/worker\/tsconfig\.json/)
    assert.match(result.stdout + result.stderr, /error TS2322/)
    assert.match(result.stdout + result.stderr, /planted-closure-probe\.ts/)
  } finally {
    rmSync(workerProbe, { force: true })
  }
})

/**
 * The refusal is per program, because whether it matters depends on the config the program extends:
 * apps/web maps `@learning-hub/*` to paths and is pinned to this tree whatever node_modules holds,
 * while packages/db's config has no such map and falls through to node_modules. This builds a
 * throwaway tree shaped like a worktree - node_modules symlinked to a checkout elsewhere - and
 * demands the refusal, naming the config whose lack of a paths map let it happen.
 */
test('a program with no workspace paths map refuses to run against links outside the tree', () => {
  const tree = mkdtempSync(join(tmpdir(), 'closure-guard-'))
  const elsewhere = mkdtempSync(join(tmpdir(), 'closure-elsewhere-'))
  try {
    mkdirSync(join(tree, 'scripts'), { recursive: true })
    mkdirSync(join(tree, 'packages', 'db', 'src'), { recursive: true })
    mkdirSync(join(tree, 'node_modules', '@learning-hub'), { recursive: true })
    cpSync(script, join(tree, 'scripts', 'typecheck-closure.mjs'))
    // Comments and a trailing comma, as a real tsconfig has: the reader has to survive both.
    writeFileSync(
      join(tree, 'packages', 'db', 'tsconfig.json'),
      '{\n  // no paths map for @learning-hub/* here\n  "compilerOptions": { "strict": true, }\n}\n',
    )
    writeFileSync(join(tree, 'packages', 'db', 'src', 'probe.ts'), 'export const fine = 1\n')
    symlinkSync(elsewhere, join(tree, 'node_modules', '@learning-hub', 'core'), 'dir')

    const result = spawnSync(process.execPath, [join(tree, 'scripts', 'typecheck-closure.mjs'), 'packages/db/src/probe.ts'], {
      cwd: tree,
      encoding: 'utf8',
    })
    assert.equal(result.status, 2, result.stdout + result.stderr)
    assert.match(result.stderr, /packages\/db\/tsconfig\.json extends no paths map/)
    assert.match(result.stderr, /@learning-hub\/core -> /)
  } finally {
    rmSync(elsewhere, { recursive: true, force: true })
    rmSync(tree, { recursive: true, force: true })
  }
})
