/**
 * The progress-bar rule the render harness runs, in both shapes a bar is drawn in.
 *
 * The arena setup page's step indicator reported "bar drawn 17% but aria-valuenow 1" for a bar that
 * was not drawn as a fill at all: it is five 16px marks with one current, so the first mark's width
 * over the 96px track is 16.7% at every step and says nothing about the position. The rule now
 * checks a continuous bar by its fill, exactly as before, and a step indicator by its marks and by
 * whether the announcement states the scale. These cases hold both halves still, including the
 * continuous one that must keep failing.
 */
import { describe, expect, it } from 'vitest'
import { barChecks } from '../render-preview/presets.mjs'

function continuous(over: Record<string, unknown> = {}) {
  return {
    now: 17,
    min: 0,
    max: 100,
    drawn: 17,
    marks: 1,
    currentIndex: -1,
    valuetext: '',
    announcedNow: null,
    announcedMax: null,
    printed: [],
    label: 'Progress',
    ...over,
  }
}

function indicator(over: Record<string, unknown> = {}) {
  return {
    now: 1,
    min: 1,
    max: 5,
    drawn: 16,
    marks: 5,
    currentIndex: 0,
    valuetext: 'Step 1 of 5',
    announcedNow: 1,
    announcedMax: 5,
    printed: [20],
    label: 'Progress',
    ...over,
  }
}

describe('a continuous bar is measured by its fill', () => {
  it('passes when the fill and the number agree', () => {
    expect(barChecks(continuous())).toEqual([])
  })

  it('still fails when the fill and the number disagree', () => {
    // The line the arena page produced, kept as the check's own control.
    expect(barChecks(continuous({ drawn: 17, now: 1, max: 100 }))).toEqual([
      'bar drawn 17% but aria-valuenow 1',
    ])
  })
})

describe('a step indicator is checked by its marks and its words', () => {
  it('passes when one mark is current and the announcement states the scale', () => {
    expect(barChecks(indicator())).toEqual([])
  })

  it('fails when the number is announced with no scale, which is what the arena page did', () => {
    const [message] = barChecks(
      indicator({ valuetext: '', announcedNow: null, announcedMax: null }),
    )
    expect(message).toContain('no aria-valuetext')
    expect(message).toContain('1 of 5')
  })

  it('fails when the announcement names a different step than the value', () => {
    expect(barChecks(indicator({ valuetext: 'Step 2 of 5', announcedNow: 2 }))).toEqual([
      'step indicator announces "Step 2 of 5" but its value is 1 of 5',
    ])
  })

  it('fails when no mark is current', () => {
    expect(barChecks(indicator({ currentIndex: -1 }))).toEqual([
      'a 5 mark step indicator draws no current step',
    ])
  })

  it('reads the scale out of an Arabic announcement, which isolates the digits', () => {
    expect(
      barChecks(
        indicator({
          valuetext: 'الخطوة \u20681\u2069 من \u20685\u2069',
          announcedNow: 1,
          announcedMax: 5,
        }),
      ),
    ).toEqual([])
  })
})
