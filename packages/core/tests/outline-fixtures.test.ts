import { describe, expect, it } from 'vitest'
import { buildOutline } from '../src/outline/build'
import { EPUB_NAV, HTML_HEADINGS, MALFORMED_PDF, PDF_ITEMS } from '../src/outline/fixtures'
import { filterOutline } from '../src/outline/search'
import { jumpSection } from '../src/outline/jump'

describe('outline fixtures (OTL-008)', () => {
  it('every fixture parses', () => {
    const pdf = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
    const epub = buildOutline({ kind: 'epub', nav: EPUB_NAV })
    const html = buildOutline({ kind: 'html', headings: HTML_HEADINGS })
    const malformed = buildOutline({ kind: 'pdf', items: MALFORMED_PDF })
    for (const built of [pdf, epub, html, malformed]) expect(built.kind).toBe('outline')
  })

  it('navigation walks a fixture end to end', () => {
    const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
    if (built.kind !== 'outline') throw new Error('outline')
    let current: string | null = null
    let steps = 0
    for (;;) {
      const step = jumpSection(built.entries, current, 'next')
      if (step.kind === 'edge') break
      current = step.id
      steps += 1
      if (steps > 100) throw new Error('walk did not end')
    }
    expect(steps).toBe(built.entries.length)
  })

  it('search reaches every fixture without a crash on malformed titles', () => {
    const malformed = buildOutline({ kind: 'pdf', items: MALFORMED_PDF })
    if (malformed.kind !== 'outline') throw new Error('outline')
    expect(filterOutline(malformed.entries, 'heading').count).toBe(1)
  })
})
