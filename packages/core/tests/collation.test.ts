/**
 * Spec 10.40 LCL-001 and LCL-003: card text sorts the way the reader's language expects, in one
 * stated order that survives paging, editing and a second device.
 *
 * The order under test is the one stated in `collation.ts`: the reader's script group first, the
 * locale's collation inside a group, digits by value, ties on the card id ascending.
 */
import { describe, expect, it } from 'vitest'
import {
  cardTextComparator,
  compareInGroup,
  groupRank,
  scriptOf,
  sortCardsByText,
  type OrderableCard,
} from '../src/cards/collation'

const card = (id: number, text: string): OrderableCard => ({ id, text })
const texts = (cards: readonly OrderableCard[]) => cards.map((c) => c.text)
const arabic = { locale: 'ar-EG', primary: 'arabic' as const }

describe('which script a row opens in', () => {
  it('names the script, and nothing for digits or punctuation', () => {
    expect(scriptOf('كتاب')).toBe('arabic')
    expect(scriptOf('Book')).toBe('latin')
    expect(scriptOf('2 apples')).toBe('latin')
    expect(scriptOf('٢ تفاحات')).toBe('arabic')
    expect(scriptOf('123')).toBe('other')
    expect(scriptOf('٢٠٢٦')).toBe('other')
    expect(scriptOf('…')).toBe('other')
  })

  it("ranks the reader's own script first, the other second, neither last", () => {
    expect(groupRank('كتاب', 'arabic')).toBe(0)
    expect(groupRank('Book', 'arabic')).toBe(1)
    expect(groupRank('123', 'arabic')).toBe(2)
    expect(groupRank('Book', 'latin')).toBe(0)
  })
})

describe('LCL-001 sorting follows the reader', () => {
  it('sorts a mixed Arabic and Latin list: primary script first, then the rest', () => {
    const list = [card(1, 'Zebra'), card(2, 'بيت'), card(3, 'Apple'), card(4, 'أمل')]
    expect(texts(sortCardsByText(list, arabic))).toEqual(['أمل', 'بيت', 'Apple', 'Zebra'])
  })

  it('puts Latin first when the reader reads Latin', () => {
    const list = [card(1, 'بيت'), card(2, 'Zebra'), card(3, 'أمل'), card(4, 'Apple')]
    expect(texts(sortCardsByText(list, { locale: 'en-US', primary: 'latin' }))).toEqual([
      'Apple',
      'Zebra',
      'أمل',
      'بيت',
    ])
  })

  it('orders Arabic by Arabic letter order, not by code point', () => {
    const list = [card(1, 'يد'), card(2, 'سطر'), card(3, 'أمل'), card(4, 'بيت')]
    expect(texts(sortCardsByText(list, arabic))).toEqual(['أمل', 'بيت', 'سطر', 'يد'])
  })

  it('ignores case, tatweel and diacritics inside a group', () => {
    expect(compareInGroup('كتاب', 'كـــتاب', 'ar-EG')).toBe(0)
    expect(compareInGroup('محمد', 'مُحَمَّد', 'ar-EG')).toBe(0)
    expect(compareInGroup('cafe', 'CAFÉ', 'en-US')).toBe(0)
  })

  it('breaks a tie on the card id, ascending, in both directions', () => {
    const rows = [card(9, 'same'), card(4, 'same'), card(7, 'same')]
    expect(sortCardsByText(rows, arabic).map((c) => c.id)).toEqual([4, 7, 9])
    expect(sortCardsByText(rows, { ...arabic, direction: 'desc' }).map((c) => c.id)).toEqual([
      4, 7, 9,
    ])
  })

  it('reverses text order but not the tie-break when the direction is descending', () => {
    const list = [card(1, 'أمل'), card(2, 'بيت'), card(3, 'يد')]
    expect(texts(sortCardsByText(list, { ...arabic, direction: 'desc' }))).toEqual([
      'يد',
      'بيت',
      'أمل',
    ])
  })

  it('paginates equal texts without repeating or dropping a row', () => {
    const list = Array.from({ length: 7 }, (_, i) => card(i + 1, 'نفس النص'))
    const ordered = sortCardsByText(list, arabic)
    const pages = [ordered.slice(0, 3), ordered.slice(3, 6), ordered.slice(6)]
    const seen = pages.flat().map((c) => c.id)
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(new Set(seen).size).toBe(7)
  })

  it('moves a card when its text changes', () => {
    const before = sortCardsByText([card(1, 'أمل'), card(2, 'بيت'), card(3, 'يد')], arabic)
    expect(texts(before)).toEqual(['أمل', 'بيت', 'يد'])
    const after = sortCardsByText([card(1, 'زهرة'), card(2, 'بيت'), card(3, 'يد')], arabic)
    // ز sits early in the Arabic alphabet, so card 1 leaves first place rather than taking last.
    expect(texts(after)).toEqual(['بيت', 'زهرة', 'يد'])
    expect(before.findIndex((c) => c.id === 1)).toBe(0)
    expect(after.findIndex((c) => c.id === 1)).toBe(1)
  })

  it('gives two clients the same order from the same rows', () => {
    const rows = [
      card(5, 'باب'),
      card(2, 'Apple'),
      card(8, '٢'),
      card(1, 'أمل'),
      card(3, '10'),
      card(4, '2'),
    ]
    const clientA = sortCardsByText(rows, arabic).map((c) => c.id)
    const clientB = sortCardsByText([...rows].reverse(), arabic).map((c) => c.id)
    expect(clientA).toEqual(clientB)
  })
})

describe('LCL-003 mixed scripts and numbers', () => {
  it('sorts numbers by value, so chapter 2 sits before chapter 10', () => {
    const list = [card(1, 'فصل 10'), card(2, 'فصل 2'), card(3, 'فصل 1')]
    expect(texts(sortCardsByText(list, arabic))).toEqual(['فصل 1', 'فصل 2', 'فصل 10'])
  })

  it('sorts a Latin list numerically too', () => {
    const list = [card(1, 'chapter 10'), card(2, 'chapter 2'), card(3, 'appendix')]
    expect(texts(sortCardsByText(list, { locale: 'en-US' }))).toEqual([
      'appendix',
      'chapter 2',
      'chapter 10',
    ])
  })

  it('treats an Arabic-digit numeral and a Latin-digit numeral as the same number', () => {
    expect(compareInGroup('٢', '2', 'ar-EG')).toBe(0)
    const list = [card(7, '١٠'), card(3, '2'), card(5, '١')]
    expect(sortCardsByText(list, arabic).map((c) => c.id)).toEqual([5, 3, 7])
  })

  it('keeps a padded numeral beside its value', () => {
    const list = [card(1, '007'), card(2, '7'), card(3, '70')]
    expect(texts(sortCardsByText(list, { locale: 'en-US' }))).toEqual(['007', '7', '70'])
  })

  it('compares mixed script lists with the comparator directly', () => {
    const cmp = cardTextComparator(arabic)
    expect(cmp(card(1, 'أمل'), card(2, 'Apple'))).toBeLessThan(0)
    expect(cmp(card(1, '123'), card(2, 'أمل'))).toBeGreaterThan(0)
  })
})
