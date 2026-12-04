/**
 * ProgressBar and ProgressRing (spec 16, BRP-001 and BRP-002).
 *
 * AS-BUILT before this change: `ProgressBar.value` is a fraction 0..1, but five
 * call sites passed a percent, so the bar clamped to a full 100 while the number
 * beside it read 40%. Nothing said so. And `ProgressRing` was `role="img"` with a
 * fixed sentence, so a change in progress was never announced.
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProgressBar, ProgressRing } from '@/ui/Progress'

const bar = (props: { value?: number; percent?: number; label?: string }) =>
  renderToStaticMarkup(React.createElement(ProgressBar, props))
const ring = (props: { value: number; size?: number; label?: string }) =>
  renderToStaticMarkup(React.createElement(ProgressRing, props))

const valuenow = (html: string) => Number(/aria-valuenow="(\d+)"/.exec(html)?.[1])
const width = (html: string) => Number(/width:(\d+)%/.exec(html)?.[1])

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('ProgressBar value scale', () => {
  it('renders a fraction as its percent', () => {
    const html = bar({ value: 0.4 })
    expect(valuenow(html)).toBe(40)
    expect(width(html)).toBe(40)
    expect(html).toContain('role="progressbar"')
  })

  it('renders a percent passed through the percent prop', () => {
    expect(valuenow(bar({ percent: 40 }))).toBe(40)
  })

  it('throws outside production when a percent is passed as value', () => {
    expect(() => bar({ value: 40 })).toThrow(/fraction 0\.\.1, received 40/)
    expect(() => bar({ value: 44 })).toThrow(RangeError)
    expect(() => bar({ value: 1.5 })).toThrow(RangeError)
  })

  it('clamps an out-of-range value in production instead of throwing', () => {
    vi.stubEnv('NODE_ENV', 'production')
    try {
      expect(valuenow(bar({ value: 40 }))).toBe(100)
      expect(width(bar({ value: 40 }))).toBe(100)
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('accepts float noise just above 1 and clamps it', () => {
    expect(valuenow(bar({ value: 1.0000000002 }))).toBe(100)
  })

  it('clamps percent to 0..100 and never throws for it', () => {
    expect(valuenow(bar({ percent: 140 }))).toBe(100)
    expect(valuenow(bar({ percent: -5 }))).toBe(0)
    expect(valuenow(bar({ percent: 44 }))).toBe(44)
  })

  it('does not throw for a fraction at or below 1', () => {
    expect(() => bar({ value: 1 })).not.toThrow()
    expect(() => bar({ value: 0.5 })).not.toThrow()
  })

  it('treats a non-finite or negative value as zero and rounds at the edges', () => {
    expect(valuenow(bar({ value: Number.NaN }))).toBe(0)
    expect(valuenow(bar({ value: -3 }))).toBe(0)
    expect(valuenow(bar({ value: 0.995 }))).toBe(100)
    expect(valuenow(bar({ value: 0.004 }))).toBe(0)
  })

  it('names the bar only when the caller passes a label', () => {
    expect(bar({ value: 0.5, label: 'Course progress' })).toContain('aria-label="Course progress"')
    expect(bar({ value: 0.5 })).not.toContain('aria-label')
  })
})

describe('ProgressRing', () => {
  it('is a progressbar with a value, not a picture with a fixed sentence', () => {
    const html = ring({ value: 0.5 })
    expect(html).toContain('role="progressbar"')
    expect(html).not.toContain('role="img"')
    expect(valuenow(html)).toBe(50)
    expect(html).toContain('aria-label="50% complete"')
  })

  it('uses the caller label when given one', () => {
    expect(ring({ value: 0.25, label: 'Focus goal' })).toContain('aria-label="Focus goal"')
  })

  it('hides the drawn percent from the accessibility tree', () => {
    const html = ring({ value: 0.5 })
    expect(html).toContain('aria-hidden="true"')
    expect(html).toMatch(/aria-hidden="true"[^>]*>50%/)
  })

  it('raises a size below 40 to 40', () => {
    const html = ring({ value: 0.5, size: 30 })
    expect(html).toContain('width:40px')
    expect(html).toContain('height:40px')
    expect(ring({ value: 0.5, size: 64 })).toContain('width:64px')
  })

  it('draws no arc at exactly zero', () => {
    const zero = ring({ value: 0 })
    const half = ring({ value: 0.5 })
    expect((zero.match(/<circle/g) ?? []).length).toBe(1)
    expect((half.match(/<circle/g) ?? []).length).toBe(2)
    expect(zero).not.toContain('stroke-linecap="round"')
  })
})

describe('call sites use the fraction scale', () => {
  const files = [
    'src/ui/InquiryHUD.tsx',
    'src/ui/CognitiveApprenticeshipHUD.tsx',
    'src/ui/InformationGapHUD.tsx',
    'src/ui/KnowledgeSpaceHUD.tsx',
    'src/ui/SelfRegulatedLearningHUD.tsx',
    'src/components/KnowledgeSpaceStudio.tsx',
    'src/components/arena/NemesisPanel.tsx',
    'app/arena-3d/page.tsx',
    'app/weakness/page.tsx',
    'src/ui/Progress.tsx',
  ]

  it('no ProgressBar receives a percent expression', () => {
    for (const file of files) {
      const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
      const offenders = text
        .split('\n')
        .filter(
          (line: string) => line.includes('<ProgressBar') && /\*\s*100|Math\.round/.test(line),
        )
      expect(offenders, `${file} passes a percent to value`).toEqual([])
    }
  })
})

describe('call sites that held a percent now pass a fraction', () => {
  it('no ProgressBar value is named like a percent', () => {
    const files = [
      'src/ui/KnowledgeSpaceHUD.tsx',
      'src/ui/SelfRegulatedLearningHUD.tsx',
      'src/ui/InformationGapHUD.tsx',
      'src/components/KnowledgeSpaceStudio.tsx',
      'app/weakness/page.tsx',
    ]
    for (const file of files) {
      const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
      const offenders = text
        .split('\n')
        .filter((line: string) =>
          /<ProgressBar\s+value=\{\w*(Percent|Percentage|Pct|pct|cur)\}/.test(line),
        )
      expect(offenders, `${file} passes a percent to value`).toEqual([])
    }
  })

  it('ArenaProgressPanel feeds the 0-100 rank progress through percent', () => {
    const text = readFileSync(
      new URL('../src/components/arena/ArenaProgressPanel.tsx', import.meta.url),
      'utf8',
    )
    expect(text).toContain('percent={data.rank.progressPct}')
  })
})
