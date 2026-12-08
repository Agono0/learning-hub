import assert from 'node:assert/strict'
import { test } from 'node:test'

import { pluralArguments, scanText } from './plural-args-rules.mjs'

const PLURAL_ARGS = pluralArguments([
  {
    'l7.ov.notice.failing': '"{name}" has failed {n} times. {reason}',
    'l7.ov.streak': '{n, plural, one {# failure} other {# failures}}',
    'l9.catalogue.count': '{count, plural, one {# course} other {# courses}}',
  },
  {
    'l7.ov.notice.failing':
      '{n, plural, zero {none} one {one} two {two} few {few} many {many} other {other}}',
  },
])

const scan = (source) => scanText(source, 'apps/web/src/Example.tsx', PLURAL_ARGS)

test('a plural key given String(...) is a finding', () => {
  const found = scan("t('l7.ov.streak', { n: String(r.consecutiveFailures) })")
  assert.equal(found.length, 1)
  assert.equal(found[0].name, 'apps/web/src/Example.tsx|l7.ov.streak|n')
})

test('a plural key chosen by a ternary is still resolved', () => {
  const found = scan(
    "t(kind === 'paused' ? 'l7.ov.notice.paused' : 'l7.ov.notice.failing', { n: String(n.failures) })",
  )
  assert.equal(found.length, 1)
  assert.equal(found[0].key, 'l7.ov.notice.failing')
})

test('a formatter call is not a number', () => {
  for (const value of [
    'formatNumber(Math.max(1, Math.ceil(seconds / 60)), locale)',
    'formatAppNumber(count)',
    'count.toLocaleString()',
    'count.toFixed(0)',
    'new Intl.NumberFormat(locale).format(count)',
  ]) {
    assert.equal(scan(`t('l9.catalogue.count', { count: ${value} })`).length, 1, value)
  }
})

test('a quoted or template literal is not a number', () => {
  assert.equal(scan("t('l9.catalogue.count', { count: '3' })").length, 1)
  assert.equal(scan("t('l9.catalogue.count', { count: `3` })").length, 1)
})

test('a number is not a finding', () => {
  // `n.failures` used to be in this list. A bare member access is not a number the rule can prove
  // finite, so it is a finding of its own kind - see the next case - and this list is the shapes
  // that are arithmetic or a conversion.
  for (const value of ['3', 'Number(x)', 'count + 1', 'Math.ceil(seconds / 60)']) {
    assert.equal(scan(`t('l9.catalogue.count', { count: ${value} })`).length, 0, value)
  }
})

test('a member access is a finding, because nothing static proves it finite (#5989)', () => {
  assert.equal(scan("t('l9.catalogue.count', { count: n.failures })").length, 1)
  assert.equal(scan("t('l9.catalogue.count', { count: paused ? n.left : n.right })").length, 1)
  assert.equal(scan("t('l9.catalogue.count', { count: p.total ?? 0 })").length, 0)
  // The payload may not carry the field, and the Arabic message selects on it, so the reader gets
  // the `other` category with no figure (#5891 made that silent rather than a throw). The finding
  // names its rule with the suffix, so a baseline entry says which of the two rules it is - a
  // wrong type or an unproven finiteness.
  const found = scan("t('l9.catalogue.count', { count: n.failures })")
  assert.equal(
    found[0].name,
    'apps/web/src/Example.tsx|l9.catalogue.count|count|may-be-undefined',
    'the finding has to name the member-access rule, not the wrong-type rule',
  )
})

test('a key that is not a plural is not a finding', () => {
  assert.equal(scan("t('l7.ov.empty.title', { n: String(x) })").length, 0)
})

test('every plural argument of a message is checked, not only the first', () => {
  const args = pluralArguments([
    { 'k.multi': '{count, plural, other {#}} and {total, plural, other {#}}' },
  ])
  const found = scanText(
    "t('k.multi', { count: String(a), total: String(b) })",
    'apps/web/src/Multi.tsx',
    args,
  )
  assert.deepEqual(found.map((f) => f.arg).sort(), ['count', 'total'])
})

test('a local helper that returns a formatted string is not a number', () => {
  const source = [
    'const minutes = (s: number) => formatNumber(Math.round(s / 60), locale)',
    'const label = (n: number) => `${n} min`',
    'function twice(n: number) { return String(n * 2) }',
    "t('l9.catalogue.count', { count: minutes(seconds) })",
    "t('l9.catalogue.count', { count: label(seconds) })",
    "t('l9.catalogue.count', { count: twice(seconds) })",
  ].join('\n')
  assert.deepEqual(
    scan(source).map((f) => f.value),
    ['minutes(seconds)', 'label(seconds)', 'twice(seconds)'],
  )
})

test('a helper that returns a number is not a finding', () => {
  const source = [
    'const minutes = (s: number) => Math.round(s / 60)',
    'const capped = (n: number) => Math.min(n, 9)',
    "t('l9.catalogue.count', { count: minutes(seconds) })",
    "t('l9.catalogue.count', { count: capped(seconds) })",
  ].join('\n')
  assert.equal(scan(source).length, 0)
})

test('a ternary value is a finding when either branch is not a number', () => {
  assert.equal(scan("t('l9.catalogue.count', { count: paused ? String(n) : n.left })").length, 1)
  assert.equal(scan("t('l9.catalogue.count', { count: paused ? n : '0' })").length, 1)
  // Both branches are member accesses: not a wrong type, but still not provably finite.
  const both = scan("t('l9.catalogue.count', { count: paused ? n.left : n.right })")
  assert.equal(both.length, 1)
  assert.match(both[0].name, /\|may-be-undefined$/)
  assert.equal(scan("t('l9.catalogue.count', { count: maybe ?? 0 })").length, 0)
})

test('the shapes the crash sites have, read as one scan', () => {
  // OverviewPanel: the key is a ternary of literals and the value is String(...).
  assert.equal(
    scan(
      "t(kind === 'paused' ? 'l7.ov.notice.paused' : 'l7.ov.notice.failing', { n: String(n.failures) })",
    ).length,
    1,
  )
  // SessionOverlays: a local helper whose body formats the number.
  const source = [
    'const minutes = (s: number) => formatNumber(Math.round(s / 60), locale)',
    "t('l9.catalogue.count', { count: minutes(wrapUp.focusedSeconds) })",
  ].join('\n')
  assert.equal(scan(source).length, 1)
})
