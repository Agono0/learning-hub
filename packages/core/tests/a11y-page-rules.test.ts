/**
 * Page accessibility checks (spec 04 PGS-012): one fixture per rule, a callout that resolves to its
 * own background, code that is ignored, and a page long enough to need the cap.
 */
import { describe, expect, it } from 'vitest'
import {
  A11Y_LARGE_PAGE_FINDINGS,
  A11Y_MAX_FINDINGS_SHOWN,
  checkPageA11y,
  effectiveBackground,
  pageContrastRatio,
} from '../src/a11y/page-rules'

describe('image alt text', () => {
  it('flags an image with no alt text and passes one that has it', () => {
    expect(checkPageA11y({ markdown: '![](cat.png)' }).groups[0].rule).toBe('image-alt')
    expect(checkPageA11y({ markdown: '![A cat](cat.png)' }).total).toBe(0)
  })
})

describe('heading levels', () => {
  it('flags a jump from one level to three and passes steps of one', () => {
    const jump = checkPageA11y({ markdown: '# Title\n\n### Deep' })
    expect(jump.groups[0].rule).toBe('heading-jump')
    expect(jump.groups[0].findings[0].detail).toBe('1 to 3')
    expect(checkPageA11y({ markdown: '# Title\n\n## Next\n\n### Deep' }).total).toBe(0)
  })
})

describe('vague link text', () => {
  it('flags click here in both directions and passes a naming link', () => {
    expect(checkPageA11y({ markdown: 'See [click here](a.md)' }).groups[0].rule).toBe('link-text')
    expect(checkPageA11y({ markdown: 'See [اضغط هنا](a.md)' }).groups[0].rule).toBe('link-text')
    expect(checkPageA11y({ markdown: 'See [the budget](a.md)' }).total).toBe(0)
  })
})

describe('table header row', () => {
  it('flags a table whose first row is data and passes one with a separator', () => {
    expect(checkPageA11y({ markdown: '| a | b |\n| c | d |' }).groups[0].rule).toBe('table-header')
    expect(checkPageA11y({ markdown: '| a | b |\n| --- | --- |\n| c | d |' }).total).toBe(0)
  })
})

describe('contrast', () => {
  it('computes the ratio and uses the innermost painted background', () => {
    expect(pageContrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1)
    expect(pageContrastRatio('#777777', '#ffffff')).toBeLessThan(4.5)
    expect(effectiveBackground(['#ffffff', 'transparent', '#eeeeee'])).toBe('#eeeeee')
    expect(effectiveBackground(['#ffffff', 'transparent', 'inherit'])).toBe('#ffffff')
  })

  it('flags a low contrast pair inside a callout and passes a readable one', () => {
    const low = checkPageA11y({
      markdown: 'note',
      colors: [
        { line: 1, text: 'note', foreground: '#999999', backgrounds: ['#ffffff', '#f5f5f5'] },
      ],
    })
    expect(low.groups[0].rule).toBe('contrast')
    const ok = checkPageA11y({
      markdown: 'note',
      colors: [
        { line: 1, text: 'note', foreground: '#111111', backgrounds: ['#ffffff', '#f5f5f5'] },
      ],
    })
    expect(ok.total).toBe(0)
  })
})

describe('block ids', () => {
  it('a finding carries the id of the block that closes with its token', () => {
    // Block ids normalize to upper case, which is how the editor stores them.
    const first = 'A1'.repeat(13)
    const second = 'B2'.repeat(13)
    const report = checkPageA11y({
      markdown: `![](cat.png) ^${first}\n\n![](dog.png) ^${second}`,
    })
    expect(report.groups[0].findings.map((f) => f.blockId)).toEqual([first, second])
  })

  it('a block with no token has no id, so it has no jump', () => {
    const report = checkPageA11y({ markdown: '![](cat.png)' })
    expect(report.groups[0].findings[0].blockId).toBeNull()
  })

  it('reads the token above the text as well as below', () => {
    const id = 'C3'.repeat(13)
    const report = checkPageA11y({ markdown: `^${id}\n![](cat.png)` })
    expect(report.groups[0].findings[0].blockId).toBe(id)
  })
})

describe('what the checker ignores', () => {
  it('never reads inside a fenced code block', () => {
    expect(checkPageA11y({ markdown: '```\n![](x.png)\n[click here](a)\n```' }).total).toBe(0)
  })
})

describe('a very long page', () => {
  it('shows the first hundred findings grouped and reports the total', () => {
    const markdown = Array.from({ length: 600 }, (_, i) => `![](img-${i}.png)`).join('\n\n')
    const report = checkPageA11y({ markdown })
    expect(report.total).toBe(600)
    expect(report.total).toBeGreaterThan(A11Y_LARGE_PAGE_FINDINGS)
    expect(report.shown).toBe(A11Y_MAX_FINDINGS_SHOWN)
    expect(report.truncated).toBe(true)
    expect(report.groups[0].findings).toHaveLength(A11Y_MAX_FINDINGS_SHOWN)
  })
})
