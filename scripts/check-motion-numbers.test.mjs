import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countText, problems, scan, EXEMPTIONS } from './check-motion-numbers.mjs'

test('a planted duration-450 is flagged', () => {
  assert.deepEqual(countText('<div className="transition-all duration-450" />'), {
    'duration-number': 1,
  })
})

test('arbitrary duration values are flagged', () => {
  assert.deepEqual(countText('<div className="duration-[450ms]" />'), { 'duration-number': 1 })
})

test('token durations pass', () => {
  assert.deepEqual(countText('<div className="duration-(--duration-slow)" />'), {})
})

test('a planted 2s infinite animation is flagged', () => {
  assert.deepEqual(countText('.x { animation: spin-hard 2s linear infinite; }'), { infinite: 1 })
  assert.deepEqual(countText('const a = `wobble ${s}s ease infinite`'), { infinite: 1 })
})

test('breathe, glow-pulse and shimmer loops are allowed', () => {
  for (const n of ['breathe', 'glow-pulse', 'shimmer']) {
    assert.deepEqual(countText(`.x { animation: ${n} 2s ease infinite; }`), {})
  }
})

test('comments are ignored', () => {
  assert.deepEqual(countText('// duration-450\n/* duration-300 */'), {})
})

test('a hit above its row fails as over, a new file fails too', () => {
  const rows = [['a.tsx', 'duration-number', 1]]
  assert.deepEqual(
    problems({ 'a.tsx|duration-number': 2, 'b.tsx|duration-number': 1 }, rows).map((p) => p.kind),
    ['over', 'over'],
  )
})

test('a stale exemption row fails', () => {
  const rows = [['a.tsx', 'duration-number', 2]]
  assert.equal(problems({ 'a.tsx|duration-number': 1 }, rows)[0].kind, 'stale')
  assert.equal(problems({}, rows)[0].kind, 'stale')
})

test('the tree matches its exemption rows exactly', () => {
  assert.deepEqual(problems(scan(), EXEMPTIONS), [])
})
