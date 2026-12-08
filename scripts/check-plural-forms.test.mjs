// Run: node --test scripts/check-plural-forms.test.mjs
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  analyse,
  fixedEntries,
  localeParityFindings,
  pluralisedCount,
  pluralisedCounts,
  regressions,
  scanValue,
  scannedCount,
  staleAllowlist,
  unclassifiedFindings,
  placeholderBeforeWord,
} from './plural-rules.mjs'

const AR =
  '{count, plural, zero {لا أسئلة} one {سؤال واحد} two {سؤالان} few {# أسئلة} many {# سؤالًا} other {# سؤال}}'

describe('plural analysis', () => {
  it('finds the arguments of a plain template', () => {
    assert.deepEqual(analyse('عرض أول {count} من {total}').args.sort(), ['count', 'total'])
  })

  it('records the block kind an argument selects on', () => {
    const { blocks } = analyse(AR)
    assert.equal(blocks.get('count'), 'plural')
  })

  it('scans branch bodies, so a count nested in another block is still an argument', () => {
    const { args } = analyse('{gender, select, male {{count} cards} other {{count} card}}')
    assert.ok(args.includes('count'))
  })
})

describe('count-not-plural', () => {
  it('reports a count in a fixed form', () => {
    const found = scanValue('exam.review.practice', 'تدرّب على {count} سؤالا أخطأت فيه')
    assert.equal(found.length, 1)
    assert.equal(found[0].why, 'count-not-plural: {count} reads as a fixed form')
  })

  it('reports n and total, not only count', () => {
    assert.equal(scanValue('a', '{n} دقيقة').length, 1)
    assert.equal(scanValue('b', '{total} صفوف').length, 1)
  })

  it('passes a message that selects on the count', () => {
    assert.deepEqual(scanValue('c', AR), [])
  })

  it('ignores numbers that are not counts', () => {
    assert.deepEqual(scanValue('d', '{minutes} دقيقة و{hidden} أخرى'), [])
  })

  it('ignores a value with no arguments at all', () => {
    assert.deepEqual(scanValue('e', 'لا أسئلة'), [])
  })
})

describe('ratchet', () => {
  it('treats a new finding as a regression', () => {
    const current = { 'k.a': 'count-not-plural: {count} reads as a fixed form' }
    assert.equal(regressions(current, {}).length, 1)
  })

  it('accepts a finding that is baselined with the same reason', () => {
    const current = { 'k.a': 'count-not-plural: {count} reads as a fixed form' }
    assert.equal(regressions(current, current).length, 0)
  })

  it('treats a changed reason as a regression', () => {
    const current = { 'k.a': 'count-not-plural: {n} reads as a fixed form' }
    const baseline = { 'k.a': 'count-not-plural: {count} reads as a fixed form' }
    assert.equal(regressions(current, baseline).length, 1)
  })

  it('lets an allowlisted key through', () => {
    const current = { 'k.a': 'count-not-plural: {count} reads as a fixed form' }
    assert.equal(regressions(current, {}, { 'k.a': 'does not inflect' }).length, 0)
  })
})

describe('catalog', () => {
  it('counts the Arabic messages that already select on a plural', () => {
    assert.equal(pluralisedCount({ a: AR, b: '{count} صف' }), 1)
  })

  it('reports keys and blocks separately, so one key with two blocks counts twice as blocks', () => {
    assert.deepEqual(pluralisedCounts({ a: AR, b: '{count} صف' }), { keys: 1, blocks: 1 })
    const two = AR.replace('{count', '{n').concat(' ' + AR)
    assert.deepEqual(pluralisedCounts({ a: two }), { keys: 1, blocks: 2 })
    assert.deepEqual(pluralisedCounts({}), { keys: 0, blocks: 0 })
  })

  it('finds the fixed-form message an earlier exam PR left on main', () => {
    // Copied from lanes/l8-platform-a11y.ts; the gate reports the live key.
    const found = scanValue('exam.review.practice', 'تدرّب على {count} سؤالا أخطأت فيه')
    assert.equal(found.length, 1)
  })
})

describe('the shape rule', () => {
  it('finds a count whose argument is not named count, n, total or num', () => {
    const found = scanValue(
      'fixture.recommended',
      'باعد بين المراجعات كل {recommended} أيام.',
      'space reviews every {recommended} days is a good default.',
    )
    assert.equal(found.length, 1)
    assert.match(found[0].why, /count-not-plural/)
  })

  it('does not fire on a copula that ends in s', () => {
    assert.deepEqual(
      scanValue('fixture.copula', 'مغلق لأن {parent} مغلق', 'Off because {parent} is off'),
      [],
    )
  })

  it('counts what it scanned, so an empty run cannot pass quietly', () => {
    assert.equal(scannedCount({}), 0)
    assert.equal(scannedCount({ 'a.b': 'نص', 'c.d': 3 }), 1)
  })
})

it('a key with two counts is checked for both, not just the one Arabic happens to keep', () => {
  // The Arabic value dropped {lessons}: a scan of the Arabic alone never sees it, so the key looked
  // green on that argument. The English declares both, and both are counts.
  const ar = 'فيه {exercises} تمارين.'
  const en = 'It has {lessons} lessons and {exercises} exercises.'
  const found = scanValue('cls.courses.starterCounts', ar, en)
  const args = found.map((f) => f.arg).sort()
  assert.deepEqual(args, ['exercises', 'lessons'])
})

describe('staleAllowlist', () => {
  it('names an entry whose key this run does not flag', () => {
    assert.deepEqual(staleAllowlist({ 'a.b': 'a reason', 'c.d': 'a reason' }, { 'a.b': 'why' }), [
      'c.d',
    ])
  })

  it('leaves an entry alone while its key is still a finding', () => {
    assert.deepEqual(staleAllowlist({ 'a.b': 'a reason' }, { 'a.b': 'why' }), [])
  })

  it('names every entry when nothing is flagged', () => {
    assert.deepEqual(staleAllowlist({ b: 'r', a: 'r' }, {}), ['a', 'b'])
  })
})

describe('fixedEntries', () => {
  it('names an entry whose finding is gone', () => {
    assert.deepEqual(fixedEntries({ a: 'why', b: 'why' }, { a: 'why' }), ['b'])
  })

  it('names an entry the allowlist now covers, because that is allowance twice over', () => {
    assert.deepEqual(fixedEntries({ a: 'why' }, { a: 'why' }, { a: 'a reason' }), ['a'])
  })

  it('names nothing when every entry still earns its place', () => {
    assert.deepEqual(fixedEntries({ a: 'why' }, { a: 'why' }), [])
  })
})

describe('locale parity', () => {
  const AR_DAYS =
    '{days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}'

  it('reports a key whose Arabic value drops the count the English selects on', () => {
    const found = localeParityFindings(
      { k: '{days, plural, one {# day} other {# days}}' },
      { ar: { k: 'قبل {days} يوم' } },
    )
    assert.equal(found.length, 1)
    assert.equal(found[0].key, 'k')
    assert.equal(found[0].arg, 'days')
    assert.match(found[0].why, /locale-parity/)
  })

  it('says nothing when the Arabic selects on the same argument', () => {
    const found = localeParityFindings(
      { k: '{days, plural, one {# day} other {# days}}' },
      { ar: { k: AR_DAYS } },
    )
    assert.deepEqual(found, [])
  })

  it('does not report the reverse direction, where English is a fixed form and Arabic inflects', () => {
    const found = localeParityFindings({ k: '{n} min' }, { ar: { k: AR_DAYS } })
    assert.deepEqual(found, [])
  })

  it('covers an argument name no list would have held', () => {
    const found = localeParityFindings(
      { k: '{nights, plural, one {# night} other {# nights}}' },
      { ar: { k: '{nights} ليالٍ' } },
    )
    assert.equal(found.length, 1)
    assert.equal(found[0].arg, 'nights')
  })
})

describe('a counted noun and the clause it lives in', () => {
  // The window after a placeholder used to run across punctuation, so the next clause's verb was
  // read as a noun: "It {outcome}. A feature shows {feature}" reported `shows`, and
  // "{fsa}. Window controls overlay" reported `controls`. Both are verbs, not counts.
  it('does not read the next sentence as a noun', () => {
    const en = { k: 'It {outcome}. A network-only feature shows {feature}.' }
    const ar = { k: '{outcome}. وتعرض الميزة {feature}.' }
    assert.deepEqual(Object.keys(unclassifiedFindings(ar, en)), [])
  })

  it('does not read the next clause as a noun', () => {
    const en = { k: 'The prompt {blocks}, and the app own affordance appears.' }
    const ar = { k: 'والطلب {blocks}، ويظهر الزر.' }
    assert.deepEqual(Object.keys(unclassifiedFindings(ar, en)), [])
  })

  it('still finds a counted noun in the same clause', () => {
    const en = { k: 'It takes {min} more visits before the prompt.' }
    const ar = { k: 'محتاج {min} زيارات.' }
    assert.deepEqual(Object.keys(unclassifiedFindings(ar, en)), ['k'])
  })
})

describe('a placeholder followed by punctuation is not a count', () => {
  // The unclassified list counts the counts the noun rule cannot see. A value whose placeholder is
  // followed by a full stop, a comma or nothing at all has no counted noun beside it, and counting
  // it made the list hold down allowlist entries whose stated reasons had stopped being true.
  it('does not count a placeholder at the end of a clause', () => {
    assert.equal(placeholderBeforeWord('{outcome}. وتعرض الميزة {feature}.'), false)
    assert.equal(
      placeholderBeforeWord('الحجب بيستخدم {mechanism}؛ والصفحة المحجوبة {shames}.'),
      false,
    )
  })

  it('still counts a placeholder with a word after it in the same clause', () => {
    assert.equal(placeholderBeforeWord('محتاج {min} زيارات.'), true)
    assert.equal(placeholderBeforeWord('عرض أول {count} من {total}'), true)
  })
})
