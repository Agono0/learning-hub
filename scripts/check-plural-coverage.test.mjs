/**
 * The instrument in check-plural-coverage.mjs has to be able to say no. Every case here hands it
 * fixture catalogs and watches the number it reports move, so a broken detector cannot report a
 * comfortable zero on the real tree (#2566, #3284).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coverage } from './check-plural-coverage.mjs'

const PLURAL = '{count, plural, one {عنصر} other {عناصر}}'

test('a key that takes a count and never selects on it is counted', () => {
  const report = coverage({
    en: { 'a.one': '{count} items' },
    ar: { 'a.one': '{count} عناصر' },
    allowlist: {},
  })
  assert.equal(report.findings.en, 1)
  assert.equal(report.findings.union, 1)
})

test('planting one more such key raises the union by one', () => {
  const before = coverage({
    en: { 'a.one': '{count} items' },
    ar: { 'a.one': '{count} عناصر' },
    allowlist: {},
  })
  const after = coverage({
    en: { 'a.one': '{count} items', 'a.two': '{total} rows' },
    ar: { 'a.one': '{count} عناصر', 'a.two': '{total} صفوف' },
    allowlist: {},
  })
  assert.equal(after.findings.union, before.findings.union + 1)
})

test('a value that does select on a count is not a finding', () => {
  const report = coverage({
    en: { 'a.ok': '{count, plural, one {# item} other {# items}}' },
    ar: { 'a.ok': PLURAL },
    allowlist: {},
  })
  assert.equal(report.findings.union, 0)
})

test('an exemption whose Arabic now selects on a count is reported as nowPlural', () => {
  const report = coverage({
    en: { 'a.ok': '{count, plural, one {# item} other {# items}}' },
    ar: { 'a.ok': PLURAL },
    allowlist: { 'a.ok': 'abbreviation' },
  })
  assert.deepEqual(report.allowlist.nowPlural, ['a.ok'])
  assert.deepEqual(report.allowlist.stale, ['a.ok'])
})

test('an exemption for a key that is gone is reported, not ignored', () => {
  const report = coverage({ en: {}, ar: {}, allowlist: { 'a.gone': 'removed' } })
  assert.deepEqual(report.allowlist.keyGone, ['a.gone'])
  assert.deepEqual(report.allowlist.stale, ['a.gone'])
})

test('an exemption whose string no longer takes a count is reported as dead, not false', () => {
  const report = coverage({
    en: { 'a.plain': 'Saved' },
    ar: { 'a.plain': 'تم الحفظ' },
    allowlist: { 'a.plain': 'was a count' },
  })
  assert.deepEqual(report.allowlist.noCountNow, ['a.plain'])
  assert.deepEqual(report.allowlist.nowPlural, [])
})

test('a live exemption is not reported stale', () => {
  const report = coverage({
    en: { 'a.live': '{count} items' },
    ar: { 'a.live': '{count} عناصر' },
    allowlist: { 'a.live': 'abbreviation' },
  })
  assert.deepEqual(report.allowlist.stale, [])
})
