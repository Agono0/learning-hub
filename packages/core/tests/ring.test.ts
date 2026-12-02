import { describe, expect, it } from 'vitest'
import {
  RING,
  RING_FORCED_COLORS,
  RING_MIN_CONTRAST,
  auditOutlineRemovals,
  classifyOutline,
  ringContrast,
  ringDeclaration,
  ringFor,
} from '../src/focus/ring'

describe('TRF-005 one ring, stated once', () => {
  it('is 2px with a 2px gap by default', () => {
    expect(RING).toEqual({ widthPx: 2, offsetPx: 2, colorVar: '--ac-text' })
    expect(ringDeclaration('light')).toBe('outline: 2px solid var(--ac-text); outline-offset: 2px;')
    expect(ringDeclaration('dark')).toBe(ringDeclaration('light'))
  })

  it('gets thicker and system-coloured in e-ink and forced colors', () => {
    expect(ringFor('eink')).toEqual(RING_FORCED_COLORS)
    expect(ringFor('forced-colors')).toEqual(RING_FORCED_COLORS)
    expect(ringDeclaration('eink')).toContain('3px')
    expect(ringDeclaration('forced-colors')).toContain('CanvasText')
    expect(ringFor('light')).toEqual(RING)
  })
})

describe('TRF-005 the outline-removal audit', () => {
  it('treats a removed outline with a ring beside it as a replacement', () => {
    expect(classifyOutline('<input className="outline-none focus-visible:ring-2" />')).toBe(
      'removed-with-ring',
    )
    expect(classifyOutline('<div className="outline-none ring-(--ac-text)" />')).toBe(
      'removed-with-ring',
    )
  })

  it('flags a removed outline with nothing beside it', () => {
    expect(classifyOutline('<input className="w-full text-sm outline-none" />')).toBe(
      'removed-without-ring',
    )
    expect(classifyOutline('<div className="focus:outline-none" />')).toBe('removed-without-ring')
  })

  it('ignores lines that do not touch the outline at all', () => {
    expect(classifyOutline('<Button className="px-2 text-xs">')).toBe('none')
  })

  it('counts a set of sources by line and names the offenders', () => {
    const audit = auditOutlineRemovals([
      [
        'a.tsx',
        '<input className="outline-none focus-visible:ring-2" />\n<div className="outline-none" />',
      ],
      ['b.tsx', 'const x = 1\n<input className="outline-none" />'],
    ])
    expect(audit).toEqual({
      total: 3,
      removedWithRing: 1,
      removedWithoutRing: 2,
      offenders: ['a.tsx:2', 'b.tsx:2'],
    })
  })
})

describe('TRF-005 the ring clears 3 to 1 against both surfaces', () => {
  it('measures contrast rather than asserting it', () => {
    // The accent text step against the light page surface and the dark one.
    const light = ringContrast([67, 56, 202], [255, 255, 255])
    const dark = ringContrast([129, 140, 248], [17, 24, 39])
    expect(light).toBeGreaterThanOrEqual(RING_MIN_CONTRAST)
    expect(dark).toBeGreaterThanOrEqual(RING_MIN_CONTRAST)
    // A ring the same colour as its surface is the failure this guards against.
    expect(ringContrast([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5)
  })
})
