/**
 * The gate's idea of a surface has to be the generator's idea of a surface.
 *
 * The first version matched every source file under `apps/web`, so a branch touching an unrelated
 * component would have been told to regenerate subsets it did not move - the false positive the
 * merge-base rule exists to prevent. These cases hold the two sources together and hold the
 * unrelated-component case to a pass.
 */
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const gate = readFileSync(join(here, 'check-surface-subsets-against-base.mjs'), 'utf8')
const generator = readFileSync(join(here, 'gen-surface-catalogs.mjs'), 'utf8')

const patternOf = (source, name) => {
  const match = new RegExp(`const ${name} = /(.+)/\\n`).exec(source)
  assert.ok(match, `${name} is not a literal regex in the source`)
  return match[1]
}

test('the gate reads the same manifest pattern the generator does', () => {
  const manifest = patternOf(generator, 'MANIFEST').replace(/\$$/, '')
  const surface = patternOf(gate, 'SURFACE')
  assert.ok(
    surface.endsWith(`${manifest}$`),
    `the gate's SURFACE has to end in the generator's MANIFEST (${manifest}), got ${surface}`,
  )
})

test('an unrelated component under apps/web is not a surface', () => {
  const surface = new RegExp(patternOf(gate, 'SURFACE'))
  assert.equal(surface.test('apps/web/src/components/TransportPanel.tsx'), false)
  assert.equal(surface.test('apps/web/app/ink/page.tsx'), false)
  assert.equal(
    surface.test('apps/web/src/ui/lane-catalogs/subsets/app-ink--l6-learning-capture.ts'),
    false,
  )
})

test('a manifest module under apps/web is a surface', () => {
  const surface = new RegExp(patternOf(gate, 'SURFACE'))
  assert.equal(surface.test('apps/web/app/arena-3d/arena-3d-lanes.ts'), true)
  assert.equal(surface.test('apps/web/src/ui/lane-catalogs/s1-lanes.ts'), true)
})

/**
 * The half that matters: the refusal, and the case where regenerating is enough.
 *
 * A gate that has never been seen to refuse is a comment with a `process.exit` in it, and the first
 * fixture for this one appended a line to a component - which does not change the surface list, so
 * the generator stayed current and the gate passed. That fixture could not produce the state it
 * tested. These build a real repo instead: a manifest, a component that paints one key in each of
 * two lanes, the generator's own catalogs, and a subset directory the generator itself wrote.
 *
 * A manifest change is the only thing that moves a surface list without moving a key, so it is what
 * the first refusal is built out of. A hand-written subset is the other way a stale subset arrives,
 * and it moves no manifest at all, so the manifest fixture cannot produce it either: the subset-only
 * case builds that state directly, by dropping a key from the file the generator itself wrote.
 */
const repo = dirname(here)

const LANE_A = 'ui-kit-telemetry'
const LANE_B = 'm1-state-messages'
const KEY_A = 'ui.kit.cognitive-load.title'
const KEY_B = 'm1.operator.workspaceUnreadable'

const manifest = (lanes) =>
  `/** Lane manifest for the demo surface. */\nexport const DEMO_LANES = [${lanes.map((l) => `'${l}'`).join(', ')}]\n`
const PANEL = `export function DemoPanel({ t }: { t: (key: string) => string }) {\n  return (\n    <p>\n      {t('${KEY_A}')}\n      {t('${KEY_B}')}\n    </p>\n  )\n}\n`

const runScript = (root, args) => {
  const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

const runGate = (root, base) =>
  runScript(root, [join(root, 'scripts/check-surface-subsets-against-base.mjs'), '--base', base])
const generate = (root) => runScript(root, [join(root, 'scripts/gen-surface-catalogs.mjs')])

/**
 * A throwaway repo holding one surface, the subsets the generator wrote for it, and a base commit.
 * It copies the generator and the real lane catalogs because the generator resolves every key
 * against them: a fixture with invented keys would generate nothing and refuse nothing.
 */
function plantedSurfaceRepo() {
  const root = mkdtempSync(join(tmpdir(), 'surface-subsets-'))
  mkdirSync(join(root, 'scripts/lib'), { recursive: true })
  for (const file of ['gen-surface-catalogs.mjs', 'check-surface-subsets-against-base.mjs']) {
    cpSync(join(repo, 'scripts', file), join(root, 'scripts', file))
  }
  for (const file of ['ts-extensionless.mjs', 'i18n-key-args.mjs']) {
    cpSync(join(repo, 'scripts/lib', file), join(root, 'scripts/lib', file))
  }
  cpSync(
    join(repo, 'packages/core/src/i18n/catalogs'),
    join(root, 'packages/core/src/i18n/catalogs'),
    {
      recursive: true,
    },
  )
  mkdirSync(join(root, 'apps/web/src/demo'), { recursive: true })
  writeFileSync(join(root, 'apps/web/src/demo/demo-lanes.ts'), manifest([LANE_A]))
  writeFileSync(join(root, 'apps/web/src/demo/DemoPanel.tsx'), PANEL)

  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  git('init', '-q')
  git('config', 'user.email', 'test@example.com')
  git('config', 'user.name', 'test')

  const written = generate(root)
  assert.equal(written.status, 0, `the fixture's base subsets have to generate: ${written.output}`)
  assert.match(written.output, /1 rewritten/, 'the base commit has to start with a written subset')

  git('add', '-A')
  git('commit', '-qm', 'base')
  const base = git('rev-parse', 'HEAD')
  return { root, base, git }
}

test('a manifest that adds a lane without its subset is refused, and both sides are named', () => {
  const { root, base, git } = plantedSurfaceRepo()
  // Only the manifest moves: the component already paints a key in the second lane, so declaring
  // the lane is what puts a subset in the tree the branch did not regenerate.
  writeFileSync(join(root, 'apps/web/src/demo/demo-lanes.ts'), manifest([LANE_A, LANE_B]))
  git('add', '-A')
  git('commit', '-qm', 'declare the second lane')

  const { status, output } = runGate(root, base)
  assert.equal(status, 1, `a stale subset has to be a refusal, got ${status}:\n${output}`)
  assert.match(
    output,
    /surface subsets: FAIL - this branch changes 1 surface file\(s\) and leaves 1 subset\(s\) stale/,
  )
  assert.match(
    output,
    /changed: apps\/web\/src\/demo\/demo-lanes\.ts/,
    'the changed surface is named',
  )
  assert.match(
    output,
    new RegExp(`stale:   apps/web/src/ui/lane-catalogs/subsets/src-demo--${LANE_B}\\.ts`),
    'the stale subset is named',
  )
})

test('a manifest change with the regenerated subset passes', () => {
  const { root, base, git } = plantedSurfaceRepo()
  writeFileSync(join(root, 'apps/web/src/demo/demo-lanes.ts'), manifest([LANE_A, LANE_B]))
  const written = generate(root)
  assert.equal(written.status, 0, `regenerating has to succeed: ${written.output}`)
  assert.match(written.output, /1 rewritten/, 'the new lane has to produce a new subset file')
  git('add', '-A')
  git('commit', '-qm', 'declare the second lane and regenerate')

  const { status, output } = runGate(root, base)
  assert.equal(status, 0, `a branch that regenerated is not refused, got ${status}:\n${output}`)
  assert.match(
    output,
    /surface subsets: ok - 1 surface file\(s\) touched against [0-9a-f]{9}, and every subset is current/,
  )
})

test('a branch that edits a subset and nothing else is refused, not waved through', () => {
  const { root, base, git } = plantedSurfaceRepo()
  // The shape a hand-write leaves behind when it drops a key: one line gone from the subset the
  // generator wrote, and no manifest touched. This is the diff the old early return exited 0 on,
  // because `surfaces` was empty and the generator was never spawned.
  const subset = join(
    root,
    'apps/web/src/ui/lane-catalogs/subsets/src-demo--ui-kit-telemetry.ts',
  )
  const before = readFileSync(subset, 'utf8')
  const after = before
    .split('\n')
    .filter((line) => !line.includes(`"${KEY_A}"`))
    .join('\n')
  assert.notEqual(after, before, 'the fixture has to actually drop the key it calls')
  writeFileSync(subset, after)
  git('add', '-A')
  git('commit', '-qm', 'drop a key from the subset by hand')

  const { status, output } = runGate(root, base)
  assert.equal(status, 1, `a subset-only edit has to be a refusal, got ${status}:\n${output}`)
  assert.match(
    output,
    /surface subsets: FAIL - this branch edits 1 subset\(s\) and leaves 1 subset\(s\) stale/,
    'the refusal names the subset as the trigger rather than reporting zero surfaces',
  )
  assert.match(
    output,
    /edited: {2}apps\/web\/src\/ui\/lane-catalogs\/subsets\/src-demo--ui-kit-telemetry\.ts/,
    'the edited subset is named',
  )
  assert.match(
    output,
    /stale: {3}apps\/web\/src\/ui\/lane-catalogs\/subsets\/src-demo--ui-kit-telemetry\.ts/,
    'the stale subset is named',
  )
})

/**
 * The base is resolved when it is not passed, and neither a missing base nor a dead generator is a
 * pass. Both were reachable before this: no `--base` refused, but nothing supplied one, so the gate
 * could not be a runner step at all; and a generator that exited 1 without naming a stale subset was
 * read as "every subset is current" and exited 0.
 */
const gitIn = (root, ...args) =>
  execFileSync(
    'git',
    ['-c', 'user.name=fixture', '-c', 'user.email=fixture@example.com', ...args],
    {
      cwd: root,
      encoding: 'utf8',
    },
  ).trim()

const fixtureRepo = () => {
  const root = mkdtempSync(join(tmpdir(), 'subset-base-'))
  gitIn(root, 'init', '-q', '-b', 'trunk')
  writeFileSync(join(root, 'README.md'), 'fixture\n')
  gitIn(root, 'add', '.')
  gitIn(root, 'commit', '-q', '-m', 'fixture')
  return root
}

const runWithoutBase = (root) => {
  const result = spawnSync(
    process.execPath,
    [join(here, 'check-surface-subsets-against-base.mjs')],
    {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, LH_GATE_ROOT: root },
    },
  )
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

test('with no --base and no merge base it refuses, and says how to get one', () => {
  const { status, output } = runWithoutBase(fixtureRepo())
  assert.equal(status, 2)
  assert.match(output, /no merge base with origin\/main or main/)
  assert.match(output, /git fetch --unshallow/)
})

test('with no --base it judges the branch against the merge base with origin/main', () => {
  const root = fixtureRepo()
  gitIn(root, 'update-ref', 'refs/remotes/origin/main', gitIn(root, 'rev-parse', 'HEAD'))
  mkdirSync(join(root, 'apps/web/src/ui/lane-catalogs'), { recursive: true })
  writeFileSync(
    join(root, 'apps/web/src/ui/lane-catalogs/s1-lanes.ts'),
    'export const LANES = []\n',
  )
  mkdirSync(join(root, 'scripts'), { recursive: true })
  // A generator that dies without naming a stale subset. Reaching this message at all means the base
  // was resolved: without one the gate stops three lines earlier.
  writeFileSync(join(root, 'scripts/gen-surface-catalogs.mjs'), 'process.exit(1)\n')
  gitIn(root, 'add', '.')
  gitIn(root, 'commit', '-q', '-m', 'touch a surface')

  const { status, output } = runWithoutBase(root)
  assert.doesNotMatch(output, /no merge base/)
  assert.equal(status, 2)
  assert.match(output, /the generator exited 1 without naming a stale subset/)
})

test('a generator that is not there is exit 2, not a pass', () => {
  const root = fixtureRepo()
  gitIn(root, 'update-ref', 'refs/remotes/origin/main', gitIn(root, 'rev-parse', 'HEAD'))
  mkdirSync(join(root, 'apps/web/src/ui/lane-catalogs'), { recursive: true })
  writeFileSync(
    join(root, 'apps/web/src/ui/lane-catalogs/s1-lanes.ts'),
    'export const LANES = []\n',
  )
  gitIn(root, 'add', '.')
  gitIn(root, 'commit', '-q', '-m', 'a surface, and no generator to regenerate it')

  const { status, output } = runWithoutBase(root)
  assert.equal(status, 2)
  assert.match(output, /gen-surface-catalogs\.mjs is not in this tree, so nothing was compared/)
})

test('a surface touched against a resolved base with a generator that reports nothing stale is a pass', () => {
  const root = fixtureRepo()
  gitIn(root, 'update-ref', 'refs/remotes/origin/main', gitIn(root, 'rev-parse', 'HEAD'))
  mkdirSync(join(root, 'apps/web/src/ui/lane-catalogs'), { recursive: true })
  writeFileSync(
    join(root, 'apps/web/src/ui/lane-catalogs/s1-lanes.ts'),
    'export const LANES = []\n',
  )
  mkdirSync(join(root, 'scripts'), { recursive: true })
  writeFileSync(join(root, 'scripts/gen-surface-catalogs.mjs'), 'process.exit(0)\n')
  gitIn(root, 'add', '.')
  gitIn(root, 'commit', '-q', '-m', 'touch a surface')

  const { status, output } = runWithoutBase(root)
  assert.equal(status, 0)
  assert.match(output, /every subset is current/)
})
