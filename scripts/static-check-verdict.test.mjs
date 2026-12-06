// Run: node --test scripts/static-check-verdict.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compare, renderVerdict } from './static-check-verdict.mjs'

const rows = (pairs) => pairs.map(([name, state]) => ({ name, state }))
const BASE_SHA = '8d78d2b38'

test('inherited reds pass and are named with the base sha', () => {
  const head = rows([
    ['check:parses', 'pass'],
    ['check:hooks', 'FAIL'],
    ['check:perf', 'FAIL'],
  ])
  const base = rows([
    ['check:parses', 'pass'],
    ['check:hooks', 'FAIL'],
    ['check:perf', 'FAIL'],
  ])
  const r = compare({ head, base, baseSha: BASE_SHA })
  assert.equal(r.failed, false, 'seven inherited reds are not this run failing')
  assert.deepEqual(r.problems, [])
  assert.equal(r.rows.filter((x) => x.verdict === 'inherited').length, 2)
  const text = renderVerdict(r, BASE_SHA)
  assert.match(
    text,
    /2 red on the base 8d78d2b38 and red here, reported not failed: check:hooks, check:perf/,
  )
})

test('a check that was green on the base and is red now fails, by name', () => {
  const head = rows([
    ['check:parses', 'FAIL'],
    ['check:hooks', 'FAIL'],
  ])
  const base = rows([
    ['check:parses', 'pass'],
    ['check:hooks', 'FAIL'],
  ])
  const r = compare({ head, base, baseSha: BASE_SHA })
  assert.equal(r.failed, true)
  assert.deepEqual(r.problems, ['check:parses is FAIL and was pass on the base'])
  assert.equal(r.rows.find((x) => x.name === 'check:parses').verdict, 'NEW')
  assert.equal(r.rows.find((x) => x.name === 'check:hooks').verdict, 'inherited')
})

test('a check that left the list fails instead of passing quietly', () => {
  const head = rows([['check:parses', 'pass']])
  const base = rows([
    ['check:parses', 'pass'],
    ['check:unused', 'FAIL'],
  ])
  const r = compare({ head, base, baseSha: BASE_SHA })
  assert.equal(r.failed, true)
  assert.equal(r.rows.find((x) => x.name === 'check:unused').verdict, 'disappeared')
})

test('a check this change adds must pass, and is reported as added when it does', () => {
  const head = rows([
    ['check:parses', 'pass'],
    ['check:new-thing', 'pass'],
  ])
  const base = rows([['check:parses', 'pass']])
  const green = compare({ head, base, baseSha: BASE_SHA })
  assert.equal(green.failed, false)
  assert.equal(green.rows.find((x) => x.name === 'check:new-thing').verdict, 'added')

  const red = compare({
    head: rows([['check:new-thing', 'FAIL']]),
    base,
    baseSha: BASE_SHA,
  })
  assert.equal(red.failed, true, 'a check added red is this run failing, not inherited')
})

test('a base that could not run a check does not excuse it here', () => {
  const r = compare({
    head: rows([['check:scripts', 'FAIL']]),
    base: rows([['check:scripts', 'NO-START']]),
    baseSha: BASE_SHA,
  })
  assert.equal(r.failed, true)
  assert.equal(r.rows[0].verdict, 'NEW')
})

test('no base verdict fails rather than excusing every red', () => {
  const r = compare({
    head: rows([['check:hooks', 'FAIL']]),
    base: null,
    baseSha: BASE_SHA,
  })
  assert.equal(r.failed, true)
  assert.equal(r.rows[0].verdict, 'NEW')
  assert.match(r.problems.join(' '), /no verdict for the base 8d78d2b38/)
})

test('no verdicts at all fails, because an empty set is not a pass', () => {
  const r = compare({ head: null, base: null, baseSha: BASE_SHA })
  assert.equal(r.failed, true)
  assert.match(r.problems[0], /no per-check verdicts/)
})

test('a check fixed on this change is reported so the inherited set can shrink', () => {
  const r = compare({
    head: rows([['check:numbers', 'pass']]),
    base: rows([['check:numbers', 'FAIL']]),
    baseSha: BASE_SHA,
  })
  assert.equal(r.failed, false)
  assert.match(renderVerdict(r, BASE_SHA), /Green here, red on the base: check:numbers/)
})
