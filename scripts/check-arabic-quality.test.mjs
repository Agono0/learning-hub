import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  isIdentifierDigit,
  quantityDigits,
  regressions,
  scanValue,
} from './check-arabic-quality.mjs'

test('flags Arabic copy that is really English prose', () => {
  const found = scanValue('k', 'Save the deck', 'Save the deck')
  assert.equal(found[0].rule, 'untranslated')
})

test('a product name is not untranslated prose', () => {
  assert.deepEqual(scanValue('k', 'macOS', 'macOS'), [])
  assert.deepEqual(scanValue('k', 'Three.js Low-Poly', 'Three.js Low-Poly'), [])
})

test('a placeholder-only value is not untranslated', () => {
  assert.deepEqual(scanValue('k', '{count} / {max}', '{count} / {max}'), [])
  assert.deepEqual(scanValue('k', '{source} · {format}', '{source} · {format}'), [])
})

test('a quantity in Arabic prose is a literal digit', () => {
  const found = scanValue('k', 'You can pin at most 50 pages.', 'يمكنك تثبيت 50 صفحة كحد أقصى.')
  assert.equal(found[0].rule, 'literal-digit')
  assert.match(found[0].why, /hardcoded-quantity: "50"/)
})

test('an English placeholder the Arabic lacks is named as the reason', () => {
  const found = scanValue('k', 'The last {cap} versions are kept.', 'تُحفظ آخر الإصدارات.')
  assert.match(found[0].why, /placeholder-missing: en has \{cap\}/)
})

test('identifiers, versions and citations are not quantities', () => {
  assert.deepEqual(quantityDigits('إعداد FSRS-6 للمجموعة'), [])
  assert.deepEqual(quantityDigits('نموذج بايفيو (1971) ثنائي القناة'), [])
  assert.deepEqual(quantityDigits('تنفّس 0.1 هرتز'), [])
  assert.deepEqual(quantityDigits('المفاتيح: 1-4 تقييم'), [])
  assert.deepEqual(quantityDigits('الساعة {hour}:00 بتوقيتك'), [])
  assert.deepEqual(quantityDigits('الرمز c1::answer'), [])
})

test('a limit written into the sentence is a quantity', () => {
  assert.deepEqual(quantityDigits('استخدم عدداً صحيحاً من 1 إلى 50'), ['1', '50'])
  assert.deepEqual(quantityDigits('مستحق خلال 7 أيام'), ['7'])
})

test('isIdentifierDigit sees the glue on either side', () => {
  assert.equal(isIdentifierDigit('FSRS-6', 5, 1), true)
  assert.equal(isIdentifierDigit('خلال 7 أيام', 6, 1), false)
})

test('a new finding and a changed reason are both regressions', () => {
  const bad = regressions(
    {
      'a.ts:k1': 'hardcoded-quantity: "7" written into the sentence',
      'b.ts:k2': 'no Arabic letters; carries "x"',
    },
    { 'b.ts:k2': 'hardcoded-quantity: "7" written into the sentence' },
  )
  assert.deepEqual(
    bad.map((b) => b.id),
    ['a.ts:k1', 'b.ts:k2'],
  )
})

test('an unchanged finding is not a regression', () => {
  const why = 'hardcoded-quantity: "7" written into the sentence'
  assert.deepEqual(regressions({ 'a.ts:k1': why }, { 'a.ts:k1': why }), [])
})
