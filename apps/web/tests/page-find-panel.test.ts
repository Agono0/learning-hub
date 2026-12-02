import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PageFindPanel } from '../src/components/search/PageFindPanel'

describe('PageFindPanel', () => {
  it('renders idle with the markdown it was handed, and no jump yet', () => {
    const html = renderToStaticMarkup(
      React.createElement(PageFindPanel, { markdown: 'a\n\nb', t: (k: string) => k }),
    )
    expect(html).toContain('collab.find.idle')
    expect(html).not.toContain(' / ')
  })
})
