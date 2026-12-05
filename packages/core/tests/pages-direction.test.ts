/** Surface direction and mirroring (DSG-304). */
import { describe, expect, it } from 'vitest'
import {
  ARABIC_LETTER_THRESHOLD,
  DETECTION_SAMPLE_CHARS,
  arabicLetterShare,
  detectDirection,
  directionChangeKeepsContent,
  iconMirrors,
  isolateBlock,
  logicalToPhysicalX,
  resolveDirection,
  staysLtr,
  timeAxisDirection,
  yAxisSide,
} from '../src/pages/direction'

const arabicBody = 'هذا نص عربي طويل بما يكفي ليحدد اتجاه الصفحة كلها بلا شك'
const latinBody = 'This body is written in Latin letters so the surface stays left to right'

describe('resolution order', () => {
  it('takes the page override first, then the workspace default, then content, then LTR', () => {
    expect(resolveDirection({ page: 'ltr', workspace: 'rtl', content: arabicBody })).toBe('ltr')
    expect(resolveDirection({ page: 'auto', workspace: 'rtl', content: latinBody })).toBe('rtl')
    expect(resolveDirection({ page: 'auto', workspace: 'auto', content: arabicBody })).toBe('rtl')
    expect(resolveDirection({ page: 'auto', workspace: 'auto', content: latinBody })).toBe('ltr')
    expect(resolveDirection({})).toBe('ltr')
  })
})

describe('content detection', () => {
  it('switches only at sixty percent Arabic letters', () => {
    expect(ARABIC_LETTER_THRESHOLD).toBe(0.6)
    expect(arabicLetterShare('abc هه')).toBeCloseTo(0.4, 5)
    expect(detectDirection('abc هه')).toBe('ltr')
    expect(detectDirection('a هه')).toBe('rtl')
    // Exactly at the line: three Arabic letters of five is sixty percent, and the rule is "at least".
    expect(detectDirection('ابج de')).toBe('rtl')
  })

  it('reads only the first two hundred characters', () => {
    expect(DETECTION_SAMPLE_CHARS).toBe(200)
    expect(detectDirection(`${'a'.repeat(200)}${arabicBody}`)).toBe('ltr')
  })

  it('ignores digits when measuring the share', () => {
    expect(arabicLetterShare('١٢٣٤')).toBe(0)
  })
})

describe('mirroring', () => {
  it('maps logical x to a physical column without changing stored data', () => {
    expect(logicalToPhysicalX(0, 4, 'ltr')).toBe(0)
    expect(logicalToPhysicalX(0, 4, 'rtl')).toBe(8)
    expect(logicalToPhysicalX(8, 4, 'rtl')).toBe(0)
  })

  it('mirrors directional icons and leaves the rest alone', () => {
    expect(iconMirrors('back-arrow', 'rtl')).toBe(true)
    expect(iconMirrors('list-marker', 'rtl')).toBe(true)
    expect(iconMirrors('clock', 'rtl')).toBe(false)
    expect(iconMirrors('brand-mark', 'rtl')).toBe(false)
    expect(iconMirrors('back-arrow', 'ltr')).toBe(false)
    expect(iconMirrors('not-an-icon', 'rtl')).toBe(false)
  })

  it('keeps chart axes as they are', () => {
    expect(timeAxisDirection()).toBe('ltr')
    expect(yAxisSide('rtl')).toBe('left')
    expect(yAxisSide('rtl', true)).toBe('right')
  })

  it('keeps code, URLs, paths, formulas and phone numbers LTR', () => {
    expect(staysLtr('url')).toBe(true)
    expect(staysLtr('phone')).toBe(true)
    expect(staysLtr('paragraph')).toBe(false)
  })

  it('isolates mixed-direction text per block', () => {
    expect(isolateBlock('API')).toBe('\u2068API\u2069')
  })

  it('never changes content or block order when direction changes', () => {
    const page = { blockOrder: ['a', 'b'], content: '# Title\n\nBody' }
    expect(directionChangeKeepsContent(page, 'rtl')).toEqual(page)
  })
})
