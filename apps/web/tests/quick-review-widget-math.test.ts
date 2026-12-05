/**
 * The dashboard's 60-second review widget shows a card's front and its answer in plain-text fields,
 * so a formula arrives as the stored string: `$x^2$`. The full review screen typesets it (MathText),
 * and the same card must not read differently one screen over.
 *
 * Source contract, like review-bidi: the widget is a client component that needs the app, the query
 * client and a live `/api/hud/quick-review` to mount, and what is pinned here is which component the
 * two faces pass their text through.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(join(__dirname, '../src/components/QuickReviewWidget.tsx'), 'utf8')
const flat = src.replace(/\s+/g, ' ')

describe('the dashboard quick-review widget typesets a card formula', () => {
  it('renders the front through MathText', () => {
    expect(flat).toContain("<MathText text={frontOf(card, (id) => c('dash.quick.cardN'")
  })

  it('renders the answer through MathText', () => {
    expect(flat).toContain("<MathText text={backOf(card) ?? ''} />")
  })

  it('keeps the bidi isolation the faces already had', () => {
    expect(flat).toContain('<bdi> <MathText text={frontOf(card')
    expect(flat).toContain('<bdi> <MathText text={backOf(card)')
  })

  it('does not render either face as a bare string', () => {
    expect(flat).not.toContain('<bdi>{frontOf(card')
    expect(flat).not.toContain('<bdi>{backOf(card)}</bdi>')
  })
})
