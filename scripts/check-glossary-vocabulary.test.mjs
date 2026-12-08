// Run: node --test scripts/check-glossary-vocabulary.test.mjs
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { MATCHERS, strip } from './check-glossary-vocabulary.mjs'

/** The rows a key/value pair trips, the way the gate trips them. */
function hits(key, value) {
  const text = strip(value)
  const found = []
  for (const { row, term, re, keyPattern } of MATCHERS) {
    if (keyPattern && !keyPattern.test(key)) continue
    if (re.test(text)) found.push(`${row.id}:${term}`)
  }
  return found
}

describe('the glossary matcher', () => {
  it('strips tashkeel and tatweel before matching', () => {
    assert.equal(strip('حَزْمَـة'), 'حزمة')
    assert.deepEqual(hits('deck.somewhere', 'الحَزْمَة'), ['deck:حزمة'])
  })

  it('lets the definite article and the plural hit the same row', () => {
    assert.deepEqual(hits('palette.decks', 'تصفّح كل الحزم'), ['deck:حزم'])
    assert.deepEqual(hits('some.deck', 'الحزمة الهدف'), ['deck:حزمة'])
  })

  it('does not match a term inside a longer word', () => {
    assert.deepEqual(hits('some.deck', 'حزمتها معه'), [])
    assert.deepEqual(hits('some.key', 'بطاقات'), [])
  })

  it('fires the deck row only where the key says deck, so a pack keeps its word', () => {
    assert.deepEqual(hits('settings.packs.title', 'حزم الأصوات والتخزين'), [])
    assert.deepEqual(hits('palette.decks', 'حزم'), ['deck:حزم'])
  })

  it('catches the card word in every register, including dialect files', () => {
    assert.deepEqual(hits('s5.reading-callers.error.code.card_not_found', 'الكارت ده مش موجود.'), [
      'card:كارت',
    ])
    assert.deepEqual(hits('dash.sys.deck.control', 'عدّل الكروت'), ['card:كروت'])
    assert.deepEqual(hits('dash.sys.deck.control', 'عدّل البطاقات'), [])
  })

  it('catches the settings, note and session-credit words', () => {
    assert.deepEqual(hits('x.y', 'افتح التظبيطات'), ['settings:تظبيطات'])
    assert.deepEqual(hits('x.y', 'ملحوظة سريعة'), ['note:ملحوظة'])
    assert.deepEqual(hits('x.y', 'طاقة المراجعة خلصت'), ['session-credits:طاقة المراجعة'])
    assert.deepEqual(hits('x.y', 'طاقة الجلسة خلصت'), [])
  })
})
