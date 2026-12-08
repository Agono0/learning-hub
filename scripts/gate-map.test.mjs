import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { expandCalls, main, makeMap, scriptCalls, serialize, structuralView } from './gate-map.mjs'

test('lexical calls ignore whole-line comments and deduplicate', () => {
  assert.deepEqual(
    scriptCalls('# npm run check:fake\nnpm run check:a && bun run check:a\npnpm run check:b'),
    ['check:a', 'check:b'],
  )
})

test('closure follows aliases and runner groups without cycling', () => {
  const scripts = {
    top: 'npm run alias',
    alias: 'npm run top && node scripts/run-checks.mjs --group build',
    heavy: 'node heavy.mjs',
  }
  assert.deepEqual(expandCalls(['top'], scripts, { build: ['heavy'] }), ['alias', 'heavy', 'top'])
})

test('map records commands, missing runner scripts, exclusions and reference limits', () => {
  const map = makeMap({
    scripts: {
      'check:a': 'node a.mjs',
      'check:manual': 'node manual.mjs',
      'check:members': 'node scripts/run-checks.mjs',
    },
    groups: { members: ['check:a', 'check:missing'] },
    excluded: { 'check:manual': 'manual only' },
    workflows: { '.github/workflows/ci.yml': 'run: npm run check:members' },
  })
  assert.equal(map.gates.find((row) => row.name === 'check:missing').command, null)
  assert.deepEqual(map.gates.find((row) => row.name === 'check:a').workflowReferences, [
    '.github/workflows/ci.yml',
  ])
  assert.deepEqual(map.gates.find((row) => row.name === 'check:manual').workflowReferences, [])
  assert.equal(map.gates.find((row) => row.name === 'check:manual').exclusionReason, 'manual only')
  assert.match(map.disclaimer, /No gate was executed/)
  assert.equal(
    serialize(map),
    serialize(
      makeMap({
        scripts: {
          'check:a': 'node a.mjs',
          'check:manual': 'node manual.mjs',
          'check:members': 'node scripts/run-checks.mjs',
        },
        groups: { members: ['check:a', 'check:missing'] },
        excluded: { 'check:manual': 'manual only' },
        workflows: { '.github/workflows/ci.yml': 'run: npm run check:members' },
      }),
    ),
  )
})

test('deletable control: stale script command fails the committed-map comparison', () => {
  const root = mkdtempSync(join(tmpdir(), 'gate-map-'))
  try {
    mkdirSync(join(root, 'scripts'))
    mkdirSync(join(root, '.github/workflows'), { recursive: true })
    const pkg = { scripts: { 'check:control': 'node first.mjs' } }
    writeFileSync(join(root, 'package.json'), JSON.stringify(pkg))
    writeFileSync(join(root, '.github/workflows/ci.yml'), 'run: npm run check:control\n')
    assert.equal(main(['--write'], root), 0)
    assert.equal(main([], root), 0)
    const original = readFileSync(join(root, 'scripts/gate-map.json'), 'utf8')
    pkg.scripts['check:control'] = 'node changed.mjs'
    writeFileSync(join(root, 'package.json'), JSON.stringify(pkg))
    assert.equal(main([], root), 1)
    assert.equal(readFileSync(join(root, 'scripts/gate-map.json'), 'utf8'), original)
    assert.equal(main(['--write'], root), 0)
    assert.equal(main([], root), 0)
    writeFileSync(join(root, '.github/workflows/ci.yml'), 'if: false\nrun: npm run check:control\n')
    assert.equal(main([], root), 1)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('source inventory changes invalidate the map and keep orphan entry points visible', () => {
  const input = {
    scripts: {},
    groups: {},
    excluded: {},
    workflows: {},
    gateSources: { 'scripts/check-orphan.mjs': 'process.exit(0)' },
  }
  const before = makeMap(input)
  assert.deepEqual(before.gateSources[0].directScriptReferences, [])
  input.gateSources['scripts/check-orphan.mjs'] = 'process.exit(1)'
  assert.notEqual(serialize(before), serialize(makeMap(input)))
})

test('structuralView keeps the gates and drops the recorded bytes', () => {
  const input = {
    scripts: { 'check:a': 'node a.mjs' },
    groups: {},
    excluded: {},
    workflows: { '.github/workflows/ci.yml': 'run: npm run check:a' },
    gateSources: { 'scripts/check-a.mjs': 'process.exit(0)' },
  }
  const view = structuralView(makeMap(input))
  assert.equal('sha256' in view.workflows[0], false)
  assert.equal('sha256' in view.gateSources[0], false)
  assert.equal(view.gateSources[0].path, 'scripts/check-a.mjs')
  const edited = { ...input, gateSources: { 'scripts/check-a.mjs': 'process.exit(1)' } }
  assert.notEqual(serialize(makeMap(input)), serialize(makeMap(edited)))
  assert.deepEqual(structuralView(makeMap(input)), structuralView(makeMap(edited)))
})

test('a gate-script edit alone is reported and does not fail (issue #4820)', () => {
  const root = mkdtempSync(join(tmpdir(), 'gate-map-hash-'))
  try {
    mkdirSync(join(root, 'scripts'))
    mkdirSync(join(root, '.github/workflows'), { recursive: true })
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({ scripts: { 'check:a': 'node scripts/check-a.mjs' } }),
    )
    writeFileSync(join(root, '.github/workflows/ci.yml'), 'run: npm run check:a\n')
    writeFileSync(join(root, 'scripts/check-a.mjs'), 'process.exit(0)\n')
    assert.equal(main(['--write'], root), 0)
    const stored = readFileSync(join(root, 'scripts/gate-map.json'), 'utf8')
    writeFileSync(join(root, 'scripts/check-a.mjs'), 'process.exit(1)\n')
    assert.equal(main([], root), 0)
    assert.equal(readFileSync(join(root, 'scripts/gate-map.json'), 'utf8'), stored)
    // A workflow edit is still a failure: its triggers and conditions are what the scan cannot read.
    writeFileSync(join(root, '.github/workflows/ci.yml'), 'if: false\nrun: npm run check:a\n')
    assert.equal(main([], root), 1)
    // And a new gate is a structural change, not a hash.
    writeFileSync(join(root, 'scripts/check-b.mjs'), 'process.exit(0)\n')
    assert.equal(main(['--write'], root), 0)
    rmSync(join(root, 'scripts/check-b.mjs'))
    assert.equal(main([], root), 1)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
