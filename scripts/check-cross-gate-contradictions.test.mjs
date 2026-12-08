/**
 * The ratchet is the thing under test, in both directions.
 *
 * A contradiction gate nobody has seen fail is a comment with a schema, and a baseline nobody has
 * seen fail is a number that drifts away from the tree. So each case here plants a tree, asserts the
 * exit code and the sentence, and covers growth and shrinkage as well as the clean case: a collision
 * the seed does not list fails, a seeded entry that no longer reproduces fails, and the empty cases
 * exit 2 rather than passing. The last cases run it against this repository, where the a11y pair is
 * seeded and must pass.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const script = join(here, 'check-cross-gate-contradictions.mjs')
const repoRoot = dirname(here)

function run(root) {
  const result = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: root ? { ...process.env, LH_GATE_ROOT: root } : { ...process.env, LH_GATE_ROOT: '' },
  })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' }
}

/**
 * A tree with two rule files, a witness directory, and a seed. `seed` is the file list the baseline
 * records; `null` writes no baseline at all.
 */
function plant({
  requires = 'REQUIRE_MARK',
  forbids = 'FORBID_MARK',
  manifestRequires = requires,
  witness,
  files = {},
  seed = [],
  baselineSeeds,
} = {}) {
  const root = mkdtempSync(join(tmpdir(), 'cross-gate-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'src'), { recursive: true })
  writeFileSync(join(root, 'a.ts'), `// ${requires}\n`)
  writeFileSync(join(root, 'b.mjs'), `// ${forbids}\n`)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  const manifest = {
    why: 'fixture',
    pairs: [
      {
        id: 'fixture-pair',
        requires: { file: 'a.ts', pattern: manifestRequires, summary: 'requires it' },
        forbids: { file: 'b.mjs', pattern: forbids, summary: 'forbids it' },
        witness: witness ?? { kind: 'occurrence', dir: 'src', pattern: 'witness-token' },
        owner: '#0',
      },
    ],
  }
  writeFileSync(join(root, 'scripts', 'cross-gate-pairs.json'), JSON.stringify(manifest))
  if (baselineSeeds !== false) {
    const seeds = baselineSeeds ?? [{ pair: 'fixture-pair', issue: '#0', files: seed }]
    writeFileSync(
      join(root, 'scripts', 'cross-gate-baseline.json'),
      JSON.stringify({ why: 'fixture', seeds }),
    )
  }
  return root
}

const COLLIDING = { 'src/x.ts': 'const witnessToken = "witness-token"\n' }
const CLEAN = { 'src/x.ts': 'const nothing = 1\n' }

test('a collision the seed lists passes, and says how many are seeded', () => {
  const { status, stdout } = run(plant({ files: COLLIDING, seed: ['src/x.ts'] }))
  assert.equal(status, 0)
  assert.match(stdout, /seeded\s+fixture-pair/)
  assert.match(stdout, /1 seeded file\(s\), none new/)
})

test('a collision the seed does not list fails as grown, and names the file', () => {
  const { status, stdout, stderr } = run(plant({ files: COLLIDING, seed: [] }))
  assert.equal(status, 1)
  assert.match(stdout, /GREW\s+fixture-pair/)
  assert.match(stdout, /1 new: src\/x\.ts/)
  assert.match(stderr, /1 grown or drifted/)
})

test('a seeded entry that no longer reproduces fails, so a fix has to lower the count', () => {
  const { status, stdout, stderr } = run(plant({ files: CLEAN, seed: ['src/x.ts'] }))
  assert.equal(status, 1)
  assert.match(stdout, /STALE-SEED\s+fixture-pair/)
  assert.match(stdout, /no longer reproducing, lower the seed/)
  assert.match(stderr, /1 with a seed that no longer reproduces/)
})

test('a collision with no seed at all fails as unowned, not as a pass', () => {
  const { status, stdout } = run(plant({ files: COLLIDING, baselineSeeds: [] }))
  assert.equal(status, 1)
  assert.match(stdout, /CONTRADICTION\s+fixture-pair/)
  assert.match(stdout, /no seed/)
})

test('a pair with both sides and no collision passes, and says dormant rather than green', () => {
  const { status, stdout } = run(plant({ files: CLEAN, baselineSeeds: [] }))
  assert.equal(status, 0)
  assert.match(stdout, /dormant\s+fixture-pair/)
})

test('a record whose rule text has moved fails as drift', () => {
  const root = plant({
    requires: 'REQUIRE_MARK',
    manifestRequires: 'REQUIRE_MARK_THAT_IS_NOT_THERE',
    files: CLEAN,
    seed: [],
  })
  const { status, stdout } = run(root)
  assert.equal(status, 1)
  assert.match(stdout, /DRIFT\s+fixture-pair/)
  assert.match(stdout, /a\.ts no longer says/)
})

test('an empty pair list is exit 2, never a green run', () => {
  const root = mkdtempSync(join(tmpdir(), 'cross-gate-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  writeFileSync(
    join(root, 'scripts', 'cross-gate-pairs.json'),
    JSON.stringify({ why: 'fixture', pairs: [] }),
  )
  writeFileSync(
    join(root, 'scripts', 'cross-gate-baseline.json'),
    JSON.stringify({ why: 'fixture', seeds: [] }),
  )
  const { status, stderr } = run(root)
  assert.equal(status, 2)
  assert.match(stderr, /records no pairs, so nothing was compared/)
})

test('a missing baseline is exit 2, because the ratchet has nothing to ratchet against', () => {
  const { status, stderr } = run(plant({ files: COLLIDING, baselineSeeds: false }))
  assert.equal(status, 2)
  assert.match(stderr, /cross-gate-baseline\.json could not be read/)
})

test('a witness directory that is gone is exit 2, not a pass', () => {
  const { status, stderr } = run(
    plant({
      witness: { kind: 'occurrence', dir: 'src-missing', pattern: 'witness-token' },
      seed: [],
    }),
  )
  assert.equal(status, 2)
  assert.match(stderr, /could not read src-missing/)
})

test('a missing manifest is exit 2, not a pass', () => {
  const root = mkdtempSync(join(tmpdir(), 'cross-gate-'))
  const { status, stderr } = run(root)
  assert.equal(status, 2)
  assert.match(stderr, /cross-gate-pairs\.json could not be read/)
})

test('this repository: the pairs that remain are dormant and the run passes', () => {
  // The a11y pair was retired here, not seeded: 8455ab3f1 removed the rule in a11y-rules.ts that
  // asked for lang="en" while check:a11y-labels forbids it, so that collision cannot fire any more.
  // What is left is two pairs whose rules both stand and whose collision no file is in today - and a
  // collision that is not in the tree has to pass, or the gate is a red nobody can fix.
  const { status, stdout } = run(null)
  assert.equal(status, 0, stdout)
  assert.match(stdout, /dormant\s+hooks-suppression-idioms/)
  assert.match(stdout, /dormant\s+dupbind-vs-load-failure/)
  assert.match(stdout, /0 seeded file\(s\), none new/)
})

test('the gate is a runner member, with its test, and not also excluded', () => {
  const pkg = JSON.parse(String(readFileSync(join(repoRoot, 'package.json'), 'utf8')))
  assert.equal(
    pkg.scripts['check:cross-gate-pairs'],
    'node scripts/check-cross-gate-contradictions.mjs',
  )
  assert.ok(
    pkg.scripts['check:cross-gate-pairs:test'],
    'the test needs its own script, or nothing runs it',
  )

  const runner = String(readFileSync(join(repoRoot, 'scripts/run-checks.mjs'), 'utf8'))
  const members = runner.slice(
    runner.indexOf('export const MEMBERS = ['),
    runner.indexOf('\n]', runner.indexOf('export const MEMBERS = [')),
  )
  const excluded = runner.slice(runner.indexOf('export const NOT_IN_RUNNER = {'))

  // The two states cannot both be true: a member, or excluded with a reason. Never a bare absence,
  // which is the state where nobody can say whether a gate runs. It is a member now - the follow-up
  // the earlier version of this test described is this commit - so it must not also be excluded.
  assert.match(members, /'check:cross-gate-pairs'/)
  assert.match(members, /'check:cross-gate-pairs:test'/)
  assert.doesNotMatch(excluded, /'check:cross-gate-pairs':/)
})
