import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  collectFindings,
  isIdentifierDigit,
  loadLanes,
  loadSideBySide,
  quantityDigits,
  regressions,
  runCheck,
  scanValue,
} from './check-arabic-quality.mjs'
import { CRASH_COPY } from '../packages/core/src/crash-client/index.ts'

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
  // A product or version name is not a quantity: the digit run follows a Latin-script word.
  assert.deepEqual(quantityDigits('ودجات Windows 11 تحتاج تطبيقًا محزمًا'), [])
  assert.deepEqual(quantityDigits('HTTP 404 يعني أن الصفحة غير موجودة'), [])
  // The exemption is the name, not the number: a digit beside an Arabic noun still reads as one.
  assert.deepEqual(quantityDigits('3 عناصر في القائمة'), ['3'])
  assert.deepEqual(quantityDigits('11'), ['11'])
  // The status class the server answers with: the run is "3" and the class is "3xx".
  assert.deepEqual(quantityDigits('تُعاد استجابة 3xx ويعيد المستدعي التحقق'), [])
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

test('a standard name such as DOI or ISBN is not untranslated prose', () => {
  assert.deepEqual(scanValue('k', 'DOI', 'DOI'), [])
  assert.deepEqual(scanValue('k', 'ISBN', 'ISBN'), [])
})

test('the 404 status code is a name, not a quantity', () => {
  assert.deepEqual(quantityDigits('تبقى الحالة 404'), [])
})

test('a numbered line inside sample input syntax is not a quantity', () => {
  assert.deepEqual(quantityDigits('# عنوان\n## وحدة\n1. درس (12 بطاقة، 15 دقيقة)'), [])
})

test('a `.en` key is a deliberately English twin and is never scanned', () => {
  assert.deepEqual(scanValue('l7.forms.estimate.five.en', 'About 5 minutes', 'About 5 minutes'), [])
  assert.equal(scanValue('l7.forms.estimate.five', 'About 5 minutes', 'حوالي 5 دقائق').length, 1)
})

// The wiring, not the unit: these four tests are the ones that would have caught the gate reading
// 582 single-locale files, finding nothing and passing. The unit tests above all passed while the
// real check was measuring an empty map.

test('loadLanes pairs every lane with its English and its Arabic map', async () => {
  const lanes = await loadLanes()
  assert.ok(lanes.length > 100, `read ${lanes.length} lanes`)
  const oneSided = lanes.filter(
    (l) => Object.keys(l.en).length === 0 || Object.keys(l.ar).length === 0,
  )
  assert.deepEqual(
    oneSided.map((l) => l.file),
    [],
  )
  // The id is the English file's name, which is what the baseline is keyed on.
  assert.ok(lanes.every((l) => l.file.endsWith('.ts') && !l.file.endsWith('.ar.ts')))
  // And the pairing is what makes the scan read values at all.
  assert.ok(Object.keys(await collectFindings(lanes)).length > 0)
})

test('a planted untranslated value makes the check exit non-zero', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arabic-lanes-'))
  writeFileSync(join(dir, 'demo.ts'), 'export const en = { "demo.save": "Save the deck" }\n')
  writeFileSync(join(dir, 'demo.ar.ts'), 'export const ar = { "demo.save": "Save the deck" }\n')
  const lanes = await loadLanes(dir)
  assert.equal(lanes.length, 1)
  assert.deepEqual(Object.keys(lanes[0].en), ['demo.save'])
  assert.deepEqual(Object.keys(lanes[0].ar), ['demo.save'])
  assert.equal(await runCheck({ lanes, baseline: {}, log: () => {} }), 1)
})

test('a planted hardcoded quantity makes the check exit non-zero', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arabic-lanes-'))
  writeFileSync(join(dir, 'demo.ts'), 'export const en = { "demo.hold": "Held for 30 days" }\n')
  writeFileSync(
    join(dir, 'demo.ar.ts'),
    'export const ar = { "demo.hold": "محفوظ لمدة 30 يومًا" }\n',
  )
  const lanes = await loadLanes(dir)
  assert.equal(await runCheck({ lanes, baseline: {}, log: () => {} }), 1)
})

test('a baselined finding is not reported again', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arabic-lanes-'))
  writeFileSync(join(dir, 'demo.ts'), 'export const en = { "demo.save": "Save the deck" }\n')
  writeFileSync(join(dir, 'demo.ar.ts'), 'export const ar = { "demo.save": "Save the deck" }\n')
  const lanes = await loadLanes(dir)
  const current = await collectFindings(lanes)
  assert.equal(await runCheck({ lanes, baseline: current, log: () => {} }), 0)
})

test('a plural branch is text, not a placeholder', () => {
  // The English branches are single Latin words, which the old brace regex read as {comments}.
  assert.deepEqual(
    scanValue(
      'k',
      '{count, plural, one {comment} other {comments}}',
      '{count, plural, one {تعليق} other {تعليقات}}',
    ),
    [],
  )
  // A placeholder inside every branch is still a placeholder on both sides.
  assert.deepEqual(
    scanValue(
      'k',
      '{count} items, {size} in total',
      '{count, plural, one {عنصر، {size} في المجموع} other {عناصر، {size} في المجموع}}',
    ),
    [],
  )
  // And a real missing placeholder is still found.
  assert.equal(scanValue('k', 'Held for {days} days', 'محفوظ لمدة أيام')[0].rule, 'literal-digit')
})

test('a word in another script is untranslated prose, not only English', () => {
  for (const [name, value] of [
    ['Cyrillic', 'Сохранить колоду'],
    ['Greek', 'Αποθήκευση τράπουλας'],
    ['French', 'Enregistrer le paquet'],
    ['Hebrew', 'שמור חפיסה'],
  ]) {
    const found = scanValue('k', 'Save the deck', value)
    assert.equal(found[0]?.rule, 'untranslated', name)
  }
})

test('digits, a count and Arabic copy are not reported as another script', () => {
  assert.deepEqual(scanValue('k', '{count}', '{count}'), [])
  // A bare number is the quantity rule's business, never the untranslated rule's.
  assert.equal(
    scanValue('k', '1234', '1234').some((f) => f.rule === 'untranslated'),
    false,
  )
  assert.deepEqual(scanValue('k', 'Save the deck', 'احفظ المجموعة'), [])
})

test('an ICU style argument is formatting, not a number written into prose', () => {
  // {x, number, N}: the third element is fixed-fraction-digits. Rewriting it changes formatting.
  assert.deepEqual(quantityDigits('{seconds, number, 1}s per card'), [])
  assert.deepEqual(quantityDigits('{n, number, 0}%'), [])
  assert.deepEqual(quantityDigits('PDI Contribution: +{n, number, 2}'), [])
  assert.deepEqual(quantityDigits('{n, number, 1} per min'), [])
})

test('a digit inside a nested plural or select branch is still prose', () => {
  // The branch body is its own brace argument, so the style skip must not reach inside it: a
  // number written there is exactly the defect the rule exists for.
  // Arabic either side of the digit, so the Latin-product-name exemption cannot be what answers:
  // the only reason this is quiet is the ICU style skip, and it must not reach inside the branch.
  assert.notDeepEqual(quantityDigits('{count, plural, one {تبقى 1 يومًا} other {تبقى # أيام}}'), [])
  assert.notDeepEqual(quantityDigits('{n, select, a {عناصر 2} other {عناصر 3}}'), [])
  assert.notDeepEqual(quantityDigits('تبقى {count, plural, one {يوم 1} other {أيام}}'), [])
})

test('the file-name exemption covers machine syntax only', () => {
  assert.deepEqual(scanValue('k', 'vault-archive-{date}.json', 'vault-archive-{date}.json'), [])
  assert.deepEqual(scanValue('k', 'report-{n}.pdf', 'report-{n}.pdf'), [])
  // A placeholder with English prose around it is not a file name and is still reported.
  assert.equal(
    scanValue('k', 'Download {count} files', 'Download {count} files')[0].rule,
    'untranslated',
  )
  // Latin prose that merely ends in a word is not a file name either.
  assert.equal(scanValue('k', 'Export vault', 'Export vault')[0].rule, 'untranslated')
})

test('the style skip reads the containing argument, not any earlier brace', () => {
  // The old two-comma span looked back to an argument that had already closed and forward to a
  // later one, so a digit in prose between two arguments was skipped. It is prose, not a style.
  assert.notDeepEqual(quantityDigits('{a, b, c} نص 1 {d, e, f}'), [])
  assert.notDeepEqual(quantityDigits('{x, number, 0} ثم 2 صفحة {y}'), [])
  // A digit before and after a real style argument is still prose.
  assert.notDeepEqual(quantityDigits('1 {count, number, 0}'), [])
  assert.notDeepEqual(quantityDigits('{count, number, 0} و 3 عناصر'), [])
})

test('a plural or select branch is prose even when the branch itself has commas', () => {
  assert.notDeepEqual(quantityDigits('{n, plural, one {أ, ب, 1} other {#}}'), [])
  assert.notDeepEqual(quantityDigits('{n, select, a {س, ص, 2} other {س}}'), [])
})

test('an English key with no Arabic entry at all is reported', () => {
  const found = scanValue('k', 'Save the deck', undefined)
  assert.equal(found[0]?.rule, 'untranslated')
  assert.match(found[0].why, /no Arabic entry/)
})

test('collectFindings walks the union, so an en-only key is a finding', async () => {
  const lanes = [
    {
      file: 'lanes/x.ts',
      en: { 'a.save': 'Save the deck', 'b.keep': 'Keep it' },
      ar: { 'b.keep': 'احفظه' },
    },
  ]
  const current = await collectFindings(lanes)
  assert.equal(current['lanes/x.ts:a.save'], 'no Arabic entry for this key')
  assert.equal(current['lanes/x.ts:b.keep'], undefined)
})

test('a side-by-side module is a source, not only the lane pairs', async () => {
  const rows = await loadSideBySide()
  assert.equal(rows.length, 1)
  const crash = rows[0]
  assert.match(crash.file, /crash-client/)
  // Shape-independent: every top-level string of the module's Arabic map reaches the scan.
  for (const [key, value] of Object.entries(CRASH_COPY.ar)) {
    if (typeof value === 'string') assert.ok(key in crash.ar, key)
  }
  // Nested copy (fieldLabels) is flattened, not dropped.
  assert.ok('fieldLabels.errorName' in crash.ar)
  assert.equal(typeof crash.en.title, 'string')
})

test('the crash copy as it stands carries no finding', async () => {
  const findings = await collectFindings(await loadSideBySide())
  assert.deepEqual(Object.keys(findings), [])
})

test('a number written into the crash copy is a finding like any lane value', async () => {
  const findings = await collectFindings([
    {
      file: 'packages/core/src/crash-client/index.ts',
      en: { heldOffline: 'We can keep the report for 24 hours.' },
      ar: { heldOffline: 'يمكننا الاحتفاظ بالتقرير 24 ساعة.' },
    },
  ])
  assert.match(Object.keys(findings)[0], /heldOffline/)
  assert.match(
    findings['packages/core/src/crash-client/index.ts:heldOffline'],
    /hardcoded-quantity/,
  )
})
