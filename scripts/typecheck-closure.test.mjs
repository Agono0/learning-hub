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
 * throwaway tree shaped like a worktree - node_modules symlinked to a checkout elsewhere - with no
 * map in it to pin the program with, and demands the refusal, naming the config whose lack of a
 * paths map let it happen.
 */
test('with no workspace map to inject, a program with no paths of its own refuses rather than read another checkout', () => {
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

    const result = spawnSync(
      process.execPath,
      [join(tree, 'scripts', 'typecheck-closure.mjs'), 'packages/db/src/probe.ts'],
      {
        cwd: tree,
        encoding: 'utf8',
      },
    )
    assert.equal(result.status, 2, result.stdout + result.stderr)
    assert.match(result.stderr, /packages\/db\/tsconfig\.json extends no paths map/)
    assert.match(result.stderr, /@learning-hub\/core -> /)
  } finally {
    rmSync(elsewhere, { recursive: true, force: true })
    rmSync(tree, { recursive: true, force: true })
  }
})

/**
 * The refusal above is what is left when the tree carries no map at all. A real worktree does carry
 * one: `apps/web/tsconfig.json` maps `@learning-hub/*` to `../../packages/...`, and a package
 * program used to inherit it by extending the web config. Per-package selection took that away, so
 * `packages/core`, `packages/db` and `packages/ai-adapters` would read the clone their node_modules
 * links point at. Injecting the web map is what keeps those files checked against this tree, and
 * this test pins that the run is reading the tree and not the link target: the tree's core exports
 * `fromTree`, the checkout behind the link exports `fromElsewhere`, and the run goes red the moment
 * the tree's own copy stops exporting it.
 */
test('a program with no workspace paths map is checked against this tree, with the web map injected', () => {
  const tree = mkdtempSync(join(tmpdir(), 'closure-inject-'))
  const elsewhere = mkdtempSync(join(tmpdir(), 'closure-elsewhere-'))
  try {
    for (const dir of [
      'scripts',
      'apps/web',
      'packages/core/src',
      'packages/db/src',
      'node_modules/@learning-hub',
    ]) {
      mkdirSync(join(tree, dir), { recursive: true })
    }
    mkdirSync(join(elsewhere, 'packages', 'core', 'src'), { recursive: true })
    cpSync(script, join(tree, 'scripts', 'typecheck-closure.mjs'))
    cpSync(join(root, 'scripts', 'tsc-native.mjs'), join(tree, 'scripts', 'tsc-native.mjs'))
    writeFileSync(
      join(tree, 'tsconfig.base.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: 'es2022',
          module: 'esnext',
          moduleResolution: 'bundler',
        },
      }),
    )
    writeFileSync(
      join(tree, 'apps', 'web', 'tsconfig.json'),
      JSON.stringify({
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          paths: {
            '@/*': ['./src/*'],
            '@learning-hub/core': ['../../packages/core/src/index.ts'],
            '@learning-hub/core/*': ['../../packages/core/src/*'],
          },
        },
      }),
    )
    writeFileSync(
      join(tree, 'packages', 'core', 'tsconfig.json'),
      JSON.stringify({ extends: '../../tsconfig.base.json' }),
    )
    // Comments and a trailing comma, as a real tsconfig has: the reader has to survive both.
    writeFileSync(
      join(tree, 'packages', 'db', 'tsconfig.json'),
      '{\n  // no paths map for @learning-hub/* here\n  "extends": "../../tsconfig.base.json",\n}\n',
    )
    writeFileSync(join(tree, 'packages', 'core', 'src', 'index.ts'), 'export const fromTree = 1\n')
    writeFileSync(
      join(elsewhere, 'packages', 'core', 'src', 'index.ts'),
      'export const fromElsewhere = 1\n',
    )
    writeFileSync(
      join(tree, 'packages', 'db', 'src', 'probe.ts'),
      "import { fromTree } from '@learning-hub/core'\n\nexport const n: number = fromTree\n",
    )
    symlinkSync(
      join(elsewhere, 'packages', 'core'),
      join(tree, 'node_modules', '@learning-hub', 'core'),
      'dir',
    )
    for (const name of ['typescript7', '@typescript', '@types']) {
      symlinkSync(join(root, 'node_modules', name), join(tree, 'node_modules', name), 'dir')
    }

    const closure = (cwd) =>
      spawnSync(
        process.execPath,
        [join(cwd, 'scripts', 'typecheck-closure.mjs'), '--group', 'packages/db/src/probe.ts'],
        {
          cwd,
          encoding: 'utf8',
        },
      )

    const result = closure(tree)
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.match(result.stderr, /Checking it against this tree with apps\/web's map instead/)
    assert.match(result.stdout, /workspace paths from apps\/web/)

    // The tree's own core stops exporting it. A run that read the checkout behind the link - which
    // still exports `fromElsewhere` and never had `fromTree` - would have gone red on the first
    // assertion above instead, and a run that checked nothing would stay green here.
    writeFileSync(
      join(tree, 'packages', 'core', 'src', 'index.ts'),
      'export const fromTreeGone = 1\n',
    )
    const red = closure(tree)
    assert.equal(red.status, 1, red.stdout + red.stderr)
    assert.match(red.stdout + red.stderr, /error TS2305/)
  } finally {
    rmSync(elsewhere, { recursive: true, force: true })
    rmSync(tree, { recursive: true, force: true })
  }
})
