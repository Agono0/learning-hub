// Run: node --test scripts/gen-vendored-index.test.mjs
//
// The vendored manifest's own gate test: a clean tree passes (the control, so a pass means
// something), and each of the three findings it claims to catch is planted and must fail. Without
// this, "the generator is the check" is a sentence in a comment.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const scripts = dirname(fileURLToPath(import.meta.url))
const SOURCE = 'https://example.invalid/registry/component.tsx'
const COMPONENT = "'use client'\nexport const Component = () => null\n"
const NOTICES = '# Vendored component notices\n\n## Demo UI\n\nMIT.\n'

function scratch(fragments) {
  const root = mkdtempSync(join(tmpdir(), 'lh-vendored-'))
  const dir = join(root, 'docs', 'motion', 'vendored')
  mkdirSync(dir, { recursive: true })
  mkdirSync(join(root, 'apps', 'web', 'src', 'components', 'demo'), { recursive: true })
  writeFileSync(join(root, 'apps', 'web', 'src', 'components', 'demo', 'Component.tsx'), COMPONENT)
  writeFileSync(join(dir, 'NOTICES.md'), NOTICES)
  for (const [lane, rows] of Object.entries(fragments)) {
    writeFileSync(join(dir, `${lane}.json`), JSON.stringify(rows, null, 2))
  }
  return root
}

function row(overrides = {}) {
  return {
    component: 'Component',
    library: 'Demo UI',
    path: 'apps/web/src/components/demo/Component.tsx',
    source: SOURCE,
    sha256: createHash('sha256').update(COMPONENT).digest('hex'),
    upstreamSha256: createHash('sha256').update(COMPONENT).digest('hex'),
    ...overrides,
  }
}

function run(root, args = []) {
  const result = spawnSync(process.execPath, [join(scripts, 'gen-vendored-index.mjs'), ...args], {
    env: { ...process.env, LH_GATE_ROOT: root },
    encoding: 'utf8',
  })
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

test('a clean tree writes an index and then passes --check (the control)', () => {
  const root = scratch({ demo: [row()] })
  const write = run(root)
  assert.equal(write.status, 0, write.out)
  const check = run(root, ['--check'])
  assert.equal(check.status, 0, check.out)
  rmSync(root, { recursive: true })
})

test('the same component in two fragments exits non-zero', () => {
  const root = scratch({
    one: [row()],
    two: [row({ path: 'apps/web/src/components/demo/Other.tsx' })],
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(out, /duplicate component "Component": in one\.json and two\.json/)
})

test('the same tree path in two fragments exits non-zero', () => {
  const root = scratch({ one: [row()], two: [row({ component: 'Other Component' })] })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(out, /duplicate path apps\/web\/src\/components\/demo\/Component\.tsx/)
})

test('a sha256 that does not match the file exits non-zero', () => {
  const root = scratch({ demo: [row({ sha256: 'a'.repeat(64) })] })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(out, /the row says a{64}/)
})

test('a row claiming byte identity with no upstreamSha256 exits non-zero', () => {
  const { upstreamSha256: _upstreamSha256, ...noUpstream } = row()
  const root = scratch({ demo: [noUpstream] })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(out, /claims byte identity without demonstrating it/)
})

test('an upstreamSha256 that differs from the tree hash exits non-zero unless adapted', () => {
  const root = scratch({ demo: [row({ upstreamSha256: 'b'.repeat(64) })] })
  const first = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(first.status, 0, first.out)
  assert.match(first.out, /not byte-identical/)

  const adaptedRoot = scratch({
    demo: [row({ upstreamSha256: 'b'.repeat(64), adapted: true, adaptedWhy: 'reformatted' })],
  })
  const second = run(adaptedRoot)
  rmSync(adaptedRoot, { recursive: true })
  assert.equal(second.status, 0, second.out)
})

test('adapted: true without adaptedWhy exits non-zero', () => {
  const root = scratch({ demo: [row({ adapted: true })] })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(out, /adapted: true needs adaptedWhy/)
})

test('a row pointing at a missing file exits non-zero', () => {
  const root = scratch({ demo: [row({ path: 'apps/web/src/components/demo/Missing.tsx' })] })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(out, /which does not exist/)
})

test('--check fails when the committed index no longer matches the fragments', () => {
  const root = scratch({ demo: [row()] })
  assert.equal(run(root).status, 0)
  writeFileSync(join(root, 'docs', 'motion', 'vendored', 'index.json'), '{"count":99}\n')
  const { status, out } = run(root, ['--check'])
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(out, /is stale or missing/)
})

test('a library with rows but no notice section exits non-zero', () => {
  const root = scratch({ demo: [row()] })
  writeFileSync(
    join(root, 'docs', 'motion', 'vendored', 'NOTICES.md'),
    '# Vendored component notices\n',
  )
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(
    out,
    /library "Demo UI" \(demo\) has rows in the manifest but no "## Demo UI" section/,
  )
})

test('a tree with no notices file at all exits non-zero', () => {
  const root = scratch({ demo: [row()] })
  rmSync(join(root, 'docs', 'motion', 'vendored', 'NOTICES.md'))
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, out)
  assert.match(out, /no docs\/motion\/vendored\/NOTICES\.md/)
})
