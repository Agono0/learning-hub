import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scanSource } from './plural-call-rules.mjs'

const pluralArgs = new Map([
  ['cards.due', new Set(['count'])],
  ['diff.added', new Set(['count'])],
  ['diff.removed', new Set(['count'])],
  ['goal.part', new Set()],
])
const keys = new Set([...pluralArgs.keys(), 'plain.label'])
const scan = (code) => scanSource(code, 'x.tsx', pluralArgs, keys)

test('fires on String(count), the habit-repair and close-day shape', () => {
  const found = scan(`t('cards.due', { count: String(mostCarried) })`)
  assert.equal(found.length, 1)
  assert.deepEqual([found[0].key, found[0].arg], ['cards.due', 'count'])
  assert.equal(found[0].where, 'x.tsx:1')
})

test('fires on a number formatted for display', () => {
  assert.equal(scan(`t('cards.due', { count: n.toLocaleString() })`).length, 1)
  assert.equal(scan(`t('cards.due', { count: x.toFixed(1) })`).length, 1)
  assert.equal(scan(`t('cards.due', { count: formatNumber(x, 'ar') })`).length, 1)
  assert.equal(scan('t(\'cards.due\', { count: `${x}` })').length, 1)
  assert.equal(scan(`t('cards.due', { count: '' })`).length, 1)
})

test('fires through a local formatter closure, as HabitInsights did', () => {
  const code = `
    const n = (v: number) => formatNumber(v, locale)
    t('cards.due', { count: n(data.repair.days.length) })`
  assert.equal(scan(code).length, 1)
})

test('fires through a local variable and a short-hand property', () => {
  assert.equal(scan(`const count = String(rows.length)\nt('cards.due', { count })`).length, 1)
  assert.equal(scan(`const label = x.toFixed(2)\nt('cards.due', { count: label })`).length, 1)
})

test('fires on a dynamic template key, the course-import shape', () => {
  const found = scan('t.t(`diff.${kind}`, { count: String(preview.diff[kind]) })')
  assert.equal(found.length, 1)
  assert.equal(found[0].key, 'diff.*')
})

test('fires on a key chosen from a same-file map, and not when the mapped keys are not plural', () => {
  assert.equal(
    scan(`const K = { a: 'diff.added', b: 'diff.removed' }\nt.t(K[kind], { count: String(n) })`)
      .length,
    1,
  )
  assert.equal(
    scan(`const K = { a: 'plain.label' }\nt.t(K[kind], { count: String(n) })`).length,
    0,
  )
})

test('fires on a key held in a variable when the argument name is a plural selector', () => {
  assert.equal(scan(`t(progress.messageKey, { count: String(n) })`).length, 1)
})

test('does not fire on numbers', () => {
  assert.equal(scan(`t('cards.due', { count: 3 })`).length, 0)
  assert.equal(scan(`t('cards.due', { count: rows.length })`).length, 0)
  assert.equal(scan(`t('cards.due', { count: data?.total ?? 0 })`).length, 0)
  assert.equal(scan(`t('cards.due', { count: Math.round(hours / 24) })`).length, 0)
  assert.equal(scan(`t('cards.due', { count: selection.end - selection.start })`).length, 0)
  assert.equal(scan(`const m = (s: number) => Math.round(s / 60)\nt('cards.due', { count: m(x) })`).length, 0)
  assert.equal(scan('t.t(`diff.${kind}`, { count: preview.diff[kind] })').length, 0)
})

test('does not fire on a string passed to a non-plural placeholder or a non-plural key', () => {
  assert.equal(scan(`t('goal.part', { done: String(x), target: String(y) })`).length, 0)
  assert.equal(scan(`t('plain.label', { count: String(x) })`).length, 0)
  assert.equal(scan(`t('cards.due', { other: String(x), count: 2 })`).length, 0)
})

test('does not fire on a call that is not a translator', () => {
  assert.equal(scan(`log('cards.due', { count: String(x) })`).length, 0)
})
