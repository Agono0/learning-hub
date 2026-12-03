/** The rating surface (SOC-403 rule 5): an aggregate from three up, nothing at all below. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RatingSummary } from '../src/components/TutorRatingSummary'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('RatingSummary', () => {
  it('draws nothing at all when there is no aggregate', () => {
    const out = html(React.createElement(RatingSummary, { aggregate: null }))
    expect(out).toBe('')
    expect(out).not.toMatch(/\d/)
  })

  it('draws the average and the count once an aggregate exists', () => {
    const out = html(React.createElement(RatingSummary, { aggregate: { average: 4.3, count: 3 } }))
    expect(out).toContain('4.3 out of 5, from 3 ratings')
    expect(out).toContain('No one rating is shown')
    expect(out).toContain('data-testid="rating-aggregate"')
  })

  it('mirrors in Arabic and carries no person', () => {
    const out = html(
      React.createElement(RatingSummary, {
        aggregate: { average: 4, count: 4 },
        locale: 'ar',
      }),
    )
    expect(out).toContain('من 5')
    expect(out).not.toMatch(/ann|bob/)
  })
})
