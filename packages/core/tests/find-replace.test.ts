/**
 * Find and replace across cards (spec 10.99 FNR-001, FNR-002): literal only, count first, cloze
 * markers refused and listed, the media fields refused, and the two matching axes (case, Arabic
 * normalisation) independent of each other.
 */
import { describe, expect, it } from 'vitest'
import {
  REPLACE_REFUSED_FIELDS,
  REPLACE_TEXT_FIELDS,
  matchesLiteral,
  normalizeArabicText,
  planReplace,
  readField,
  replaceLiteral,
  replaceLogLine,
  touchesClozeMarker,
  writeField,
} from '../src/cards/find-replace'

const basic = (front: string, back = 'answer') => ({ basic: { front, back } })

describe('the replacement is literal', () => {
  it('replaces every occurrence of the exact string', () => {
    expect(replaceLiteral('us and us and US', 'us', 'we')).toBe('we and we and US')
  })

  it('never treats the find string as a pattern', () => {
    // A dot is a dot, and `$&` in the replacement is text, not a backreference.
    expect(replaceLiteral('a.b', '.', '$&')).toBe('a$&b')
    expect(replaceLiteral('abc', 'b*', 'x')).toBe('abc')
  })

  it('case sensitivity is one toggle, default on', () => {
    expect(matchesLiteral('US', 'us')).toBe(false)
    expect(matchesLiteral('US', 'us', { caseSensitive: false })).toBe(true)
    expect(replaceLiteral('US and us', 'us', 'we', { caseSensitive: false })).toBe('we and we')
  })
})

describe('Arabic matches follow the browser normalization', () => {
  it('drops diacritics, tatweel and unifies the alef and ya forms', () => {
    expect(normalizeArabicText('كِتَابَة')).toBe('كتابه')
    expect(normalizeArabicText('أحمد')).toBe('احمد')
    expect(normalizeArabicText('مصطفى')).toBe('مصطفي')
  })

  it('matches with the axis on and does not match with it off', () => {
    expect(matchesLiteral('كِتَاب', 'كتاب')).toBe(false)
    expect(matchesLiteral('كِتَاب', 'كتاب', { normalizeArabic: true })).toBe(true)
  })

  it('keeps the original text around the replaced span', () => {
    expect(replaceLiteral('كِتَاب جديد', 'كتاب', 'دفتر', { normalizeArabic: true })).toBe('دفتر جديد')
  })
})

describe('the plan names the count and refuses what it must', () => {
  it('replaces across a hundred cards and counts them all', () => {
    const cards = Array.from({ length: 100 }, (_, i) => ({
      id: i + 1,
      content: basic(`the us policy ${i}`),
    }))
    const plan = planReplace(cards, { field: 'basic.front', find: 'us', replace: 'our' })
    expect(plan.ok).toBe(true)
    expect(plan.count).toBe(100)
    expect(plan.matches[0]!.after).toBe('the our policy 0')
    expect(plan.refused).toEqual([])
  })

  it('refuses a match inside a cloze marker and lists the card', () => {
    const cards = [
      { id: 1, content: { cloze: { text: 'The {{c1::capital}} of {{c2::France}} is Paris' } } },
      { id: 2, content: { cloze: { text: 'Plain text about France' } } },
    ]
    const plan = planReplace(cards, { field: 'cloze.text', find: 'France', replace: 'Spain' })
    expect(plan.count).toBe(1)
    expect(plan.matches.map((m) => m.cardId)).toEqual([2])
    expect(plan.refused).toEqual([{ cardId: 1, reason: 'cloze_structure' }])
  })

  it('refuses media and generated fields, and an unknown field', () => {
    for (const field of REPLACE_REFUSED_FIELDS) {
      const plan = planReplace([{ id: 1, content: basic('x') }], { field, find: 'x', replace: 'y' })
      expect(plan.ok).toBe(false)
      expect(plan.refusal).toBe('refused_field')
    }
    const unknown = planReplace([{ id: 1, content: basic('x') }], {
      field: 'basic.nope',
      find: 'x',
      replace: 'y',
    })
    expect(unknown.refusal).toBe('no_field')
  })

  it('refuses an empty find string instead of rewriting every card', () => {
    const plan = planReplace([{ id: 1, content: basic('x') }], {
      field: 'basic.front',
      find: '',
      replace: 'y',
    })
    expect(plan.ok).toBe(false)
    expect(plan.refusal).toBe('empty_find')
  })

  it('skips a card that does not carry the field at all', () => {
    const plan = planReplace(
      [
        { id: 1, content: { mcq: { prompt: 'us' } } },
        { id: 2, content: basic('us') },
      ],
      { field: 'mcq.prompt', find: 'us', replace: 'we' },
    )
    expect(plan.matches.map((m) => m.cardId)).toEqual([1])
  })
})

describe('the field helpers leave the rest of the content alone', () => {
  it('reads and writes one text field without touching its neighbours', () => {
    const content = { basic: { front: 'q', back: 'a', imageId: 7 }, tags: ['x'] }
    expect(readField(content, 'basic.front')).toBe('q')
    const next = writeField(content, 'basic.front', 'Q') as typeof content
    expect(next.basic).toEqual({ front: 'Q', back: 'a', imageId: 7 })
    expect(next.tags).toEqual(['x'])
  })

  it('detects a marker only when the match lands inside it', () => {
    const text = 'The {{c1::capital}} of France'
    expect(
      touchesClozeMarker(text, 'capital', { field: 'cloze.text', find: 'capital', replace: '' }),
    ).toBe(true)
    expect(
      touchesClozeMarker(text, 'France', { field: 'cloze.text', find: 'France', replace: '' }),
    ).toBe(false)
  })

  it('logs the shape, never the strings', () => {
    const line = replaceLogLine({
      field: 'basic.front',
      count: 12,
      findLength: 2,
      replaceLength: 3,
    })
    expect(line).toBe('replaced text in basic.front on 12 cards (2 to 3 characters)')
  })
})

describe('the corpus is the visible one', () => {
  it('only ever plans over the cards it was handed', () => {
    const plan = planReplace([{ id: 1, content: basic('us') }], {
      field: 'basic.front',
      find: 'us',
      replace: 'we',
    })
    expect(plan.matches.every((m) => m.cardId === 1)).toBe(true)
    expect(REPLACE_TEXT_FIELDS.length).toBeGreaterThan(0)
  })
})
