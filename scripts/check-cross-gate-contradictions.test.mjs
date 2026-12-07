/**
 * The refusal is the thing under test, not the report.
 *
 * A contradiction checker nobody has seen fail is a comment with a schema. So each case here plants
 * a tree that reaches one of the three outcomes and asserts the exit code and the sentence, and the
 * last case runs the gate against this repository, where the first recorded pair is live and the
 * gate must name it. If that pair is ever fixed, this test fails until the record in
 * scripts/cross-gate-pairs.json is corrected - which is the point: the record must track the tree,
 * not the other way round.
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

function plant({ requires = 'REQUIRE_MARK', forbids = 'FORBID_MARK', witness, files = {} } = {}) {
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
        requires: { file: 'a.ts', pattern: requires, summary: 'requires it' },
        forbids: { file: 'b.mjs', pattern: forbids, summary: 'forbids it' },
        witness: witness ?? { kind: 'occurrence', dir: 'src', pattern: 'witness-token' },
        owner: '#0',
      },
    ],
  }
  writeFileSync(join(root, 'scripts', 'cross-gate-pairs.json'), JSON.stringify(manifest))
  return root
}

test('a live pair exits 1 and names the pair and the file in the collision', () => {
  const root = plant({ files: { 'src/x.ts': 'const witnessToken = "witness-token"\n' } })
  const { status, stdout, stderr } = run(root)
  assert.equal(status, 1)
  assert.match(stdout, /CONTRADICTION\s+fixture-pair/)
  assert.match(stdout, /src\/x\.ts:1/)
  assert.match(stderr, /FAIL - 1 pair\(s\) compared, 1 live/)
})

test('a pair with both sides and no witness passes, and says it is dormant rather than green', () => {
  const root = plant({ files: { 'src/x.ts': 'const nothing = 1\n' } })
  const { status, stdout } = run(root)
  assert.equal(status, 0)
  assert.match(stdout, /dormant\s+fixture-pair/)
  assert.match(stdout, /none live/)
})

test('a record whose rule text has moved exits 1 as drift, not as a pass', () => {
  const root = plant({ requires: 'REQUIRE_MARK_THAT_IS_NOT_THERE', files: { 'src/x.ts': 'const nothing = 1\n' } })
  const { status, stdout } = run(root)
  assert.equal(status, 1)
  assert.match(stdout, /DRIFT\s+fixture-pair/)
  assert.match(stdout, /a\.ts no longer says/)
})

test('an empty pair list is exit 2, never a green run', () => {
  const root = mkdtempSync(join(tmpdir(), 'cross-gate-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  writeFileSync(join(root, 'scripts', 'cross-gate-pairs.json'), JSON.stringify({ why: 'fixture', pairs: [] }))
  const { status, stderr } = run(root)
  assert.equal(status, 2)
  assert.match(stderr, /records no pairs, so nothing was compared/)
})

test('a witness directory that is gone is exit 2, not a pass', () => {
  const root = plant({ witness: { kind: 'occurrence', dir: 'src-missing', pattern: 'witness-token' } })
  const { status, stderr } = run(root)
  assert.equal(status, 2)
  assert.match(stderr, /could not read src-missing/)
})

test('a missing manifest is exit 2, not a pass', () => {
  const root = mkdtempSync(join(tmpdir(), 'cross-gate-'))
  const { status, stderr } = run(root)
  assert.equal(status, 2)
  assert.match(stderr, /could not be read/)
})

test('this repository: the first recorded pair is live, and the gate names it', () => {
  const { status, stdout } = run(null)
  assert.equal(status, 1)
  assert.match(stdout, /CONTRADICTION\s+a11y-english-name-needs-lang/)
  assert.match(stdout, /apps\/web\/src\/lib\/a11y-rules\.ts/)
  assert.match(stdout, /scripts\/check-aria-labels\.mjs/)
})

test('the runner and the record agree that the gate is wired', () => {
  const pkg = JSON.parse(String(readFileSync(join(repoRoot, 'package.json'), 'utf8')))
  assert.equal(pkg.scripts['check:cross-gate-pairs'], 'node scripts/check-cross-gate-contradictions.mjs')
  assert.ok(pkg.scripts['check:cross-gate-pairs:test'], 'the test needs its own script, or nothing runs it')
  const runner = String(readFileSync(join(repoRoot, 'scripts/run-checks.mjs'), 'utf8'))
  assert.match(runner, /'check:cross-gate-pairs'/)
  assert.match(runner, /'check:cross-gate-pairs:test'/)
})
