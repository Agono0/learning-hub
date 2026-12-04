import { describe, expect, it } from 'vitest'
import { interpolateIsolated } from '../src/i18n/direction-rules'
import { isolateNumberRuns } from '../src/i18n/isolate'

const FSI = '\u2068'
const PDI = '\u2069'

describe('isolateNumberRuns', () => {
  const write = (name: string) => ({ n: '70', a: '3', b: '5' })[name]
  it('folds a percent sign, a sign and a ratio into the isolate', () => {
    expect(isolateNumberRuns('x {n}%', write)).toBe(`x ${FSI}70%${PDI}`)
    expect(isolateNumberRuns('~{n}٪', write)).toBe(`${FSI}~70٪${PDI}`)
    expect(isolateNumberRuns('{a}/{b}', write)).toBe(`${FSI}3/5${PDI}`)
  })
  it('leaves a bare slot and an unknown slot for the plain fill', () => {
    expect(isolateNumberRuns('{n} items', write)).toBe('{n} items')
    expect(isolateNumberRuns('{zz}%', write)).toBe('{zz}%')
    expect(isolateNumberRuns('{a}/{zz}', write)).toBe('{a}/{zz}')
  })
  it('is used by interpolateIsolated', () => {
    expect(interpolateIsolated('تطابق {score}٪', { score: 8 })).toBe(`تطابق ${FSI}8٪${PDI}`)
  })
})
