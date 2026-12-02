import { test } from 'node:test'
import assert from 'node:assert/strict'
import { regressions, scanText } from './check-number-formatting.mjs'

test('flags a direct Intl.NumberFormat in a component', () => {
  const src = 'const s = new Intl.NumberFormat(locale).format(n)'
  assert.deepEqual(scanText(src, 'apps/web/src/components/Thing.tsx'), [
    { rule: 'direct-intl', count: 1 },
  ])
})

test('exempts the sanctioned app wrapper', () => {
  const src = 'return new Intl.NumberFormat(locale, options).format(value)'
  assert.deepEqual(scanText(src, 'apps/web/src/lib/format.ts'), [])
})

test('flags a formatted number joined to a noun', () => {
  assert.deepEqual(scanText('`${formatAppNumber(n)} cards`', 'apps/web/src/x.tsx'), [
    { rule: 'number-plus-noun', count: 1 },
  ])
  assert.deepEqual(scanText('<span>{formatCompact(n)} cards</span>', 'apps/web/src/x.tsx'), [
    { rule: 'number-plus-noun', count: 1 },
  ])
})

test('accepts a number passed to a plural message', () => {
  const src = "t('cards.count', { count: formatAppNumber(n) })"
  assert.deepEqual(scanText(src, 'apps/web/src/x.tsx'), [])
})

test('a file above its baseline is a regression; a new file is one too', () => {
  const current = {
    'a.tsx': { 'direct-intl': 2 },
    'b.tsx': { 'number-plus-noun': 1 },
  }
  const bad = regressions(current, { 'a.tsx': { 'direct-intl': 2 } })
  assert.deepEqual(bad, [{ file: 'b.tsx', rule: 'number-plus-noun', count: 1, allowed: 0 }])
})

test('counts that fall are fine', () => {
  assert.deepEqual(
    regressions({ 'a.tsx': { 'direct-intl': 1 } }, { 'a.tsx': { 'direct-intl': 4 } }),
    [],
  )
})

test('measurement abbreviations are units, not nouns', () => {
  assert.deepEqual(scanText('`${formatAppNumber(n)} KB`', 'apps/web/src/x.tsx'), [])
  assert.deepEqual(scanText('`${formatAppNumber(n)} ms`', 'apps/web/src/x.tsx'), [])
  assert.deepEqual(scanText('`${formatAppNumber(n)} cards`', 'apps/web/src/x.tsx'), [
    { rule: 'number-plus-noun', count: 1 },
  ])
})
