// Run: node --test scripts/ui-shard-plan.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_SHARDS, DEV_ONLY, matrix, pack, specFiles } from './ui-shard-plan.mjs'

const specs = [
  'tests/ui/a.spec.ts',
  'tests/ui/b.spec.ts',
  'tests/ui/c.spec.ts',
  'tests/ui/d.spec.ts',
]

test('no measurement falls back to the file-order split the workflow always used', () => {
  const plan = pack(specs, {}, 4)
  assert.equal(plan.mode, 'fallback')
  assert.deepEqual(
    plan.include.map((b) => b.args),
    ['--shard=1/4', '--shard=2/4', '--shard=3/4', '--shard=4/4'],
  )
  assert.deepEqual(
    plan.include.map((b) => b.port),
    [3101, 3102, 3103, 3104],
  )
})

test('measured specs are packed longest first into the cheapest shard', () => {
  const timings = {
    'tests/ui/a.spec.ts': 100,
    'tests/ui/b.spec.ts': 50,
    'tests/ui/c.spec.ts': 30,
    'tests/ui/d.spec.ts': 20,
  }
  const plan = pack(specs, timings, 2)
  assert.equal(plan.mode, 'balanced')
  assert.equal(plan.include.length, 2)
  // 100 and 50 open the two shards; 30 then 20 top up whichever is cheaper, so both end at 100.
  assert.deepEqual(
    plan.include.map((b) => b.seconds),
    [100, 100],
  )
  assert.deepEqual(plan.include[0].specs, ['tests/ui/a.spec.ts'])
  assert.deepEqual(plan.include[1].specs, [
    'tests/ui/b.spec.ts',
    'tests/ui/c.spec.ts',
    'tests/ui/d.spec.ts',
  ])
})

test('every spec runs exactly once, including one that has never been measured', () => {
  const timings = { 'tests/ui/a.spec.ts': 10, 'tests/ui/b.spec.ts': 10 }
  const plan = pack([...specs, 'tests/ui/new.spec.ts'], timings, 2)
  const assigned = plan.include.flatMap((b) => b.specs)
  assert.equal(assigned.length, 5)
  assert.equal(new Set(assigned).size, 5)
  assert.ok(assigned.includes('tests/ui/new.spec.ts'))
  assert.equal(plan.unmeasured, 3)
})

test('the args of a balanced shard are its spec paths, never a --shard index', () => {
  const timings = Object.fromEntries(specs.map((s) => [s, 10]))
  const plan = pack(specs, timings, 2)
  for (const b of plan.include) {
    assert.ok(!b.args.includes('--shard'), b.args)
    for (const spec of b.args.split(' ')) assert.ok(specs.includes(spec), spec)
  }
})

test('a spec deleted from the tree is not planned, and a spec added is', () => {
  const plan = pack(['tests/ui/a.spec.ts', 'tests/ui/b.spec.ts'], { 'tests/ui/a.spec.ts': 5 }, 1)
  assert.deepEqual(plan.include[0].specs, ['tests/ui/a.spec.ts', 'tests/ui/b.spec.ts'])
})

test('more shards than specs does not create empty shards', () => {
  const plan = pack(['tests/ui/a.spec.ts'], { 'tests/ui/a.spec.ts': 5 }, DEFAULT_SHARDS)
  assert.equal(plan.include.length, 1)
  assert.equal(plan.include[0].args, 'tests/ui/a.spec.ts')
})

test('the plan is deterministic', () => {
  const timings = Object.fromEntries(specs.map((s, i) => [s, (i + 1) * 7]))
  assert.deepEqual(pack(specs, timings, 3), pack(specs, timings, 3))
})

test('the matrix carries only what the workflow reads, and the shard total', () => {
  const plan = pack(specs, {}, 2)
  const m = matrix(plan)
  assert.equal(m.include.length, 2)
  for (const row of m.include) {
    assert.deepEqual(Object.keys(row).sort(), ['args', 'port', 'shard', 'total'])
    assert.equal(row.total, 2)
  }
})

test('the dev-only accessibility fixtures are not packed into the production shards', () => {
  const all = specFiles()
  for (const spec of DEV_ONLY) assert.ok(!all.includes(spec), spec)
  assert.ok(all.every((s) => s.startsWith('tests/ui/') && s.endsWith('.spec.ts')))
})
