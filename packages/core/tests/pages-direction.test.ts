/** Surface direction and mirroring (DSG-304). */
import { describe, expect, it } from 'vitest'
import {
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
  it('reads the first strong letter, and digits state nothing', () => {
    expect(detectDirection('مرحبا hello there friend')).toBe('rtl')
    expect(detectDirection('hello world')).toBe('ltr')
    expect(detectDirection('123 مرحبا')).toBe('rtl')
    expect(detectDirection('123 456')).toBe('ltr')
  })

  it('keeps Arabic prose right to left when it carries English terms', () => {
    // Latin outweighs the Arabic here, which is the case a lesson with code in it hits. A share of
    // the letters turned this page around; the first strong letter does not.
    const body = 'شغّل npm run build ثم اكتب git commit -m "fix" قبل أن تدفع إلى main.'
    expect(detectDirection(body)).toBe('rtl')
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
