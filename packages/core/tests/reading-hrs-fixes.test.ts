import {
  highlightSnoozeUntil,
  nextFragment,
  resurfaceHighlights,
  resurfaceSeen,
  type HighlightRow,
} from '../src/reading'

const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ')
const TODAY = new Date('2026-11-30T12:00:00.000Z')

describe('daily chunk (HRS-001)', () => {
  it('cuts 2000 words into 800, 800 and 400, then an empty done chunk', () => {
    const text = words(2000)
    const a = nextFragment({ content: text, position: 0 }, 800)
    expect([a.words, a.nextPosition, a.done]).toEqual([800, 40, false])
    const b = nextFragment({ content: text, position: a.nextPosition }, 800)
    expect([b.fromWord, b.words, b.nextPosition]).toEqual([800, 800, 80])
    const c = nextFragment({ content: text, position: b.nextPosition }, 800)
    expect([c.words, c.nextPosition, c.done]).toEqual([400, 100, true])
    const d = nextFragment({ content: text, position: 100 }, 800)
    expect([d.text, d.fromWord, d.toWord, d.done]).toEqual(['', 2000, 2000, true])
  })

  it('treats a NaN day size as 800 and a NaN position as the start', () => {
    const t = words(2000)
    expect(nextFragment({ content: t }, Number.NaN).words).toBe(800)
    const f = nextFragment({ content: t, position: Number.NaN }, 800)
    expect(f.fromWord).toBe(0)
    expect(Number.isNaN(f.nextPosition)).toBe(false)
  })

  it('replaces a size outside 50 to 5000 with the default 800 (HLQ-003 rule 6); position 150 clamps', () => {
    const t = words(1000)
    expect(nextFragment({ content: t }, 0).words).toBe(800)
    expect(nextFragment({ content: t }, 49).words).toBe(800)
    expect(nextFragment({ content: t }, 7.9).words).toBe(800)
    const end = nextFragment({ content: words(100), position: 150 }, 100)
    expect([end.fromWord, end.done]).toEqual([100, true])
  })

  it('uses the exact word when the caller has it', () => {
    const t = words(1000)
    expect(nextFragment({ content: t, position: 0, positionWord: 123 }, 10).fromWord).toBe(123)
  })

  it('splits Arabic text on spaces', () => {
    const f = nextFragment({ content: Array.from({ length: 100 }, () => 'خلية').join(' ') }, 60)
    expect(f.words).toBe(60)
  })

})

const h = (over: Partial<HighlightRow> & { id: number }): HighlightRow => ({
  sourceId: 1,
  text: 't',
  strength: 0.5,
  triaged: 0,
  ...over,
})

describe('resurfacing queue (HRS-002)', () => {
  it('does not offer a highlight again on the day it was shown', () => {
    const rows = [h({ id: 1, lastShownOn: '2026-11-30' }), h({ id: 2 })]
    expect(resurfaceHighlights(rows, TODAY).map((r) => r.id)).toEqual([2])
    const tomorrow = new Date('2026-12-01T09:00:00.000Z')
    expect(resurfaceHighlights(rows, tomorrow).map((r) => r.id)).toEqual([1, 2])
  })

  it('treats a bad review date as never reviewed, with no NaN weight', () => {
    const [r] = resurfaceHighlights([h({ id: 1, lastReviewedAt: 'not a date' })], TODAY)
    expect(r.weight).toBe(0.75)
  })

  it('keeps the nine row sample order for non-weak rows', () => {
    const d = (n: number) => new Date(TODAY.getTime() - n * 86_400_000).toISOString()
    const rows = [
      h({ id: 1, strength: 0.5 }),
      h({ id: 2, strength: 1, triaged: 1, lastReviewedAt: d(0) }),
      h({ id: 3, strength: 1, lastReviewedAt: d(0) }),
      h({ id: 4, strength: 0.5, lastReviewedAt: d(14) }),
      h({ id: 5, strength: 0.5, lastReviewedAt: d(28) }),
      h({ id: 6, strength: 0.9, lastReviewedAt: d(60) }),
      h({ id: 7, strength: 0.5, triaged: 1, lastReviewedAt: d(3) }),
      h({ id: 8, strength: 0.5, triaged: 2 }),
    ]
    expect(resurfaceHighlights(rows, TODAY).map((r) => r.id)).toEqual([2, 3, 1, 7, 4, 5, 6])
  })

  it('snoozes for 7, 30 or 90 days only', () => {
    expect(highlightSnoozeUntil(TODAY, 7)).toBe('2026-12-07')
    expect(highlightSnoozeUntil(TODAY, 30)).toBe('2026-12-30')
    expect(highlightSnoozeUntil(TODAY, 5)).toBeNull()
    const rows = [h({ id: 1, snoozedUntil: '2026-12-07' })]
    expect(resurfaceHighlights(rows, TODAY)).toEqual([])
    expect(resurfaceHighlights(rows, new Date('2026-12-07T01:00:00.000Z')).length).toBe(1)
  })

  it('counts the seen bump once per day', () => {
    const first = resurfaceSeen(h({ id: 1, strength: 0.5 }), TODAY)
    expect(first.strength).toBeCloseTo(0.55, 5)
    expect(first.lastShownOn).toBe('2026-11-30')
    const again = resurfaceSeen(h({ id: 1, strength: 0.55, lastShownOn: '2026-11-30' }), TODAY)
    expect(again.strength).toBe(0.55)
  })
})
