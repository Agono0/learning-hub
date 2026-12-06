import { describe, expect, it } from 'vitest'
// The analyzer moved to scripts/touch-targets-rules.ts, beside the only thing that consumes it
// (scripts/check-touch-targets.mjs). It is imported from here rather than tested in scripts/ so it
// runs under the suite `npm test` already runs; the alternative is a node:test file in a suite
// nothing in the check chain invokes.
import {
  classTargetSize,
  findSmallTouchTargets,
  reachesCoarseTarget,
  sizeTokenPx,
} from '../../../scripts/touch-targets-rules'
import { COARSE_TARGET_PX, WCAG_MIN_TARGET_PX } from '../src/touch-targets'

describe('the floors', () => {
  it('keeps the coarse target and the WCAG minimum as product rules', () => {
    expect(COARSE_TARGET_PX).toBe(44)
    expect(WCAG_MIN_TARGET_PX).toBe(24)
    expect(COARSE_TARGET_PX).toBeGreaterThan(WCAG_MIN_TARGET_PX)
  })
})

describe('sizeTokenPx', () => {
  it('reads spacing, px and rem tokens', () => {
    expect(sizeTokenPx('11')).toBe(44)
    expect(sizeTokenPx('0.5')).toBe(2)
    expect(sizeTokenPx('[30px]')).toBe(30)
    expect(sizeTokenPx('[2.75rem]')).toBe(44)
    expect(sizeTokenPx('full')).toBeNull()
    expect(sizeTokenPx('auto')).toBeNull()
  })
})

describe('classTargetSize', () => {
  it('ignores hover and breakpoint variants for the base size', () => {
    const { fine } = classTargetSize(['h-9', 'md:h-12', 'hover:h-4'])
    expect(fine.h?.px).toBe(36)
  })
  it('keeps the coarse-pointer growth apart', () => {
    const { fine, coarse } = classTargetSize(['h-8', 'w-8', '[@media(pointer:coarse)]:h-11'])
    expect(fine.h?.px).toBe(32)
    expect(coarse.h?.px).toBe(44)
    expect(coarse.w).toBeUndefined()
  })
  it('size-N sets both axes', () => {
    const { fine } = classTargetSize(['size-7'])
    expect([fine.h?.px, fine.w?.px]).toEqual([28, 28])
  })
})

describe('reachesCoarseTarget', () => {
  it('fails a fixed 32px box with no coarse growth', () => {
    expect(reachesCoarseTarget(['h-8', 'w-8'])).toBe(false)
  })
  it('passes when both fixed axes grow to 44px', () => {
    expect(
      reachesCoarseTarget([
        'h-8',
        'w-8',
        '[@media(pointer:coarse)]:h-11',
        '[@media(pointer:coarse)]:w-11',
      ]),
    ).toBe(true)
  })
  it('fails when only one of two fixed axes grows', () => {
    expect(reachesCoarseTarget(['h-8', 'w-8', '[@media(pointer:coarse)]:h-11'])).toBe(false)
  })
  it('passes a fixed box already 44px, and a box with no fixed size', () => {
    expect(reachesCoarseTarget(['h-11', 'w-11'])).toBe(true)
    expect(reachesCoarseTarget(['px-3', 'py-1'])).toBe(true)
  })
  it('a fine-pointer min-h lifts a smaller fixed height', () => {
    expect(reachesCoarseTarget(['h-6', 'min-h-11'])).toBe(true)
  })
})

describe('findSmallTouchTargets', () => {
  it('flags a bare icon button and reports its line', () => {
    const src = `export const X = () => (\n  <div>\n    <button type="button" className="h-6 w-6 rounded">x</button>\n  </div>\n)`
    expect(findSmallTouchTargets(src)).toEqual([
      { line: 3, tag: 'button', kind: 'below-coarse-target', px: 24, token: 'h-6' },
    ])
  })
  it('flags a box under the WCAG 2.2 minimum separately', () => {
    const [f] = findSmallTouchTargets(`<button className="h-4 w-4">x</button>`)
    expect(f.kind).toBe('below-wcag-minimum')
    expect(f.px).toBe(16)
  })
  it('reads classes inside cn() and template literals, with braces in other props', () => {
    const src =
      "<button onClick={() => { go({ a: 1 }) }} className={cn('inline-flex', open && `h-7 w-7`)}>x</button>"
    expect(findSmallTouchTargets(src)).toHaveLength(1)
  })
  it('passes a control that grows on a coarse pointer', () => {
    const src = `<button className="h-8 w-8 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11" />`
    expect(findSmallTouchTargets(src)).toEqual([])
  })
  it('skips an anchor with no href and ignores non-controls', () => {
    expect(
      findSmallTouchTargets(`<a className="h-4 w-4">x</a><div className="h-4 w-4" />`),
    ).toEqual([])
  })
  it('does not match tags that merely start with a control name', () => {
    expect(findSmallTouchTargets(`<Anchor className="h-4 w-4" /><abbr className="h-4" />`)).toEqual(
      [],
    )
  })
  it('finds several controls in one file', () => {
    const src = `<button className="h-6">a</button>\n<Link href="/x" className="size-5">b</Link>`
    expect(findSmallTouchTargets(src).map((f) => f.tag)).toEqual(['button', 'Link'])
  })
  it('does not read quotes inside a comment between attributes as part of the tag', () => {
    // The apostrophe in "heading's" opens a quote the scanner then closes on a later apostrophe in
    // the button's own text, so the opening tag used to run on to the next "/>" and borrow the
    // icon's h-3.5. The button itself has no fixed height and grows on a coarse pointer.
    const src = [
      '<button',
      "  /* widening it eats into the heading's 227px */",
      '  className="relative [@media(pointer:coarse)]:min-h-11"',
      '>',
      "  it's here",
      '  <Zap className="h-3.5 w-3.5" />',
      '</button>',
    ].join('\n')
    expect(findSmallTouchTargets(src)).toEqual([])
  })
})
