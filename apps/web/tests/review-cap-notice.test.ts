import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ReviewCapNotice } from '../src/components/ReviewCapNotice'

describe('ReviewCapNotice', () => {
  it('renders nothing when no review was held back', () => {
    expect(renderToStaticMarkup(React.createElement(ReviewCapNotice, { remainder: 0 }))).toBe('')
    expect(
      renderToStaticMarkup(React.createElement(ReviewCapNotice, { remainder: undefined })),
    ).toBe('')
  })

  it('says waiting with the count, never finished', () => {
    const html = renderToStaticMarkup(React.createElement(ReviewCapNotice, { remainder: 12 }))
    expect(html).toContain('Daily limit reached')
    expect(html).toContain('12')
    expect(html).not.toMatch(/finished|done/i)
  })
})
