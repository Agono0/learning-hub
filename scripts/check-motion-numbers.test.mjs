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

// ── rules 3 and 4: literals in timing objects and stylesheets ────────────────────────────────

test('a literal duration in a JS timing object is flagged', () => {
  assert.deepEqual(countText('const t = { duration: 0.3, ease: ease.settle }'), {
    'duration-literal': 1,
  })
  assert.deepEqual(countText('<motion.div transition={{ duration: 300 }} />'), {
    'duration-literal': 1,
  })
})

test('a duration derived from a token passes', () => {
  assert.deepEqual(countText('const t = { duration: duration.base / 1000 }'), {})
  assert.deepEqual(countText('<motion.div transition={{ duration: tokens.ms.base }} />'), {})
})

test('a second or more is not a motion number', () => {
  assert.deepEqual(countText('const session = { duration: 3600 }'), {})
})

test('a literal time in a stylesheet or an inline style is flagged', () => {
  assert.deepEqual(countText('.celebrate { animation: pop-in 0.5s var(--ease-clay) both; }'), {
    'duration-literal': 1,
  })
  assert.deepEqual(countText('.x { transition: opacity 200ms ease; }'), { 'duration-literal': 1 })
  assert.deepEqual(countText("style={{ transition: 'transform 200ms ease' }}"), {
    'duration-literal': 1,
  })
})

test('a token definition and a named loop are not call sites', () => {
  assert.deepEqual(
    countText('.a { --duration-base: 240ms; --ease-settle: cubic-bezier(1,1,1,1); }'),
    {},
  )
  assert.deepEqual(countText('.breathe { animation: breathe 8s ease-in-out infinite; }'), {})
  assert.deepEqual(
    countText('.d { animation: glow-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }'),
    {},
  )
})

test('a curve typed at the call site is flagged', () => {
  assert.deepEqual(countText('.x { transition: opacity 200ms cubic-bezier(0.4, 0, 0.2, 1); }'), {
    'duration-literal': 1,
    'easing-literal': 1,
  })
  assert.deepEqual(countText('const t = { ease: [0.16, 1, 0.3, 1] }'), { 'easing-literal': 1 })
  assert.deepEqual(countText("const t = { ease: 'power2.out' }"), { 'easing-literal': 1 })
})

test('a token curve passes', () => {
  assert.deepEqual(countText('const t = { ease: ease.settle, duration: duration.base / 1000 }'), {})
  assert.deepEqual(countText('style={{ transitionTimingFunction: cssEase(ease.enter) }}'), {})
})
