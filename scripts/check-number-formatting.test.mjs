import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  debt,
  debtSlack,
  regressions,
  scanText,
  totals,
  violations,
} from './check-number-formatting.mjs'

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

test('flags a core formatNumber call that stops before the numerals argument', () => {
  const imp = "import { formatNumber } from '@learning-hub/core/i18n/format-options'\n"
  assert.deepEqual(scanText(imp + 'const s = formatNumber(n, locale)', 'apps/web/src/x.tsx'), [
    { rule: 'formatnumber-arity', count: 1 },
  ])
  assert.deepEqual(
    scanText(
      imp + 'const s = formatNumber(n, locale, { maximumFractionDigits: 1 })',
      'apps/web/src/x.tsx',
    ),
    [{ rule: 'formatnumber-arity', count: 1 }],
  )
  assert.deepEqual(
    scanText(
      imp + 'const s = formatNumber(n, locale, undefined, currentNumerals())',
      'apps/web/src/x.tsx',
    ),
    [],
  )
})

test('a formatNumber that is a prop or hook result is not the arity rule', () => {
  const src = 'const s = formatNumber(n)\nconst u = formatNumber(n, locale)'
  assert.deepEqual(scanText(src, 'apps/web/src/components/Thing.tsx'), [])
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

test('flags a toLocale* with no locale argument', () => {
  assert.deepEqual(scanText('{new Date(at).toLocaleString()}', 'apps/web/src/x.tsx'), [
    { rule: 'locale-less-tolocale', count: 1 },
  ])
  assert.deepEqual(
    scanText(
      "new Date(at).toLocaleTimeString(undefined, { hour: '2-digit' })",
      'apps/web/src/x.tsx',
    ),
    [{ rule: 'locale-less-tolocale', count: 1 }],
  )
})

test('flags a literal locale passed to toLocale* or an Intl constructor', () => {
  assert.deepEqual(scanText("new Date(at).toLocaleDateString('en')", 'apps/web/src/x.tsx'), [
    { rule: 'hardcoded-tolocale-locale', count: 1 },
  ])
  assert.deepEqual(
    scanText("const f = new Intl.DateTimeFormat('en-US', { timeZone })", 'packages/core/src/x.ts'),
    [{ rule: 'hardcoded-format-locale', count: 1 }],
  )
  assert.deepEqual(
    scanText(
      "const f = new Intl.DateTimeFormat(\n  'en-CA',\n  { timeZone },\n)",
      'packages/core/src/x.ts',
    ),
    [{ rule: 'hardcoded-format-locale', count: 1 }],
  )
})

test('the locale rules do not apply to the i18n package, the wrappers, or tests', () => {
  const src = 'new Date(at).toLocaleString()'
  assert.deepEqual(scanText(src, 'packages/core/src/i18n/index.ts'), [])
  assert.deepEqual(scanText(src, 'apps/web/src/lib/app-locale.ts'), [])
  assert.deepEqual(scanText(src, 'apps/web/tests/x.test.ts'), [])
})

test('a locale that is not shown is a decision; a locale that is shown is debt', () => {
  const current = { 'packages/core/src/x.ts': { 'hardcoded-format-locale': 2 } }
  const allowlist = {
    'packages/core/src/x.ts': {
      'hardcoded-format-locale': { max: 1, reason: 'reads a field out of a zone' },
    },
  }
  assert.deepEqual(
    violations(current, allowlist, { 'packages/core/src/x.ts': { 'hardcoded-format-locale': 1 } }),
    [],
  )
  assert.deepEqual(
    totals(current, allowlist, { 'packages/core/src/x.ts': { 'hardcoded-format-locale': 1 } }),
    {
      defects: 0,
      decided: 1,
      debt: 1,
    },
  )
  const over = violations(current, {}, {})
  assert.deepEqual(over, [
    { file: 'packages/core/src/x.ts', rule: 'hardcoded-format-locale', count: 2, allowed: 0 },
  ])
})

test('a formatter module may construct Intl; a component may not', () => {
  const source = "export const n = new Intl.NumberFormat('ar').format(3)\n"
  assert.deepEqual(scanText(source, 'apps/web/src/lib/count-format.ts'), [])
  const component = scanText(source, 'apps/web/src/components/Counts.tsx')
  assert.ok(
    component.some((f) => f.rule === 'direct-intl'),
    'a component constructing Intl is still the finding',
  )
})

test('the count formatter on disk is clean', () => {
  // The file the rule was red on: read it rather than trust the set above.
  const file = 'apps/web/src/lib/count-format.ts'
  const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
  assert.deepEqual(scanText(text, file), [])
})

test('debt is the count above the allowlist, and nothing else', () => {
  const current = { 'apps/web/a.ts': { 'direct-intl': 3 }, 'apps/web/b.ts': { 'direct-intl': 1 } }
  const allowlist = { 'apps/web/a.ts': { 'direct-intl': { max: 1 } } }
  assert.deepEqual(debt(current, allowlist), {
    'apps/web/a.ts': { 'direct-intl': 2 },
    'apps/web/b.ts': { 'direct-intl': 1 },
  })
})

test('an allowlisted site owes no debt, so --update cannot record it twice', () => {
  const current = { 'apps/web/a.ts': { 'direct-intl': 1 } }
  const allowlist = { 'apps/web/a.ts': { 'direct-intl': { max: 1 } } }
  assert.deepEqual(debt(current, allowlist), {})
})

test('debt the tree no longer owes is slack', () => {
  const current = { 'apps/web/a.ts': { 'direct-intl': 1 } }
  const allowlist = { 'apps/web/a.ts': { 'direct-intl': { max: 1 } } }
  assert.deepEqual(debtSlack(current, allowlist, { 'apps/web/a.ts': { 'direct-intl': 2 } }), [
    'apps/web/a.ts direct-intl: baseline 2, now 0',
  ])
  assert.deepEqual(debtSlack(current, allowlist, {}), [])
})

test('a JSX attribute on the next line is not the noun a number is glued to', () => {
  // The shape that reported a finding in a card with no noun: the number's JSX closes, and the
  // next line opens a prop. `icon` is an attribute name, not a word the number is counted against.
  const attr = ['value={formatAppNumber(d.dueCount)}', '  icon={<Flame />}'].join('\n')
  assert.deepEqual(
    scanText(attr, 'apps/web/x.tsx').filter((f) => f.rule === 'number-plus-noun'),
    [],
  )
  // Control: the same call with a real noun after it is still a finding.
  const noun = scanText('{formatAppNumber(n)} cards', 'apps/web/x.tsx').filter(
    (f) => f.rule === 'number-plus-noun',
  )
  assert.equal(noun[0]?.count, 1)
})
