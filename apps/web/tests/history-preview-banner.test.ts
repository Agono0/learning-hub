/**
 * HIS-021 rule 2: previewing an old version is read-only, says which version is on screen, and has a
 * clear way back to the live page.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PreviewBanner } from '../src/components/history/PreviewBanner'

const render = (version: number) =>
  renderToStaticMarkup(React.createElement(PreviewBanner, { version, onExit: () => {} }))

describe('preview banner', () => {
  it('names the version on screen', () => {
    expect(render(7)).toContain('Viewing version 7.')
    expect(render(12)).toContain('Viewing version 12.')
  })

  it('says the preview is read-only and that the page is unchanged', () => {
    const html = render(3)
    expect(html).toContain('read-only')
    expect(html).toContain('the page itself has not changed')
  })

  it('offers one clear way out', () => {
    const html = render(3)
    expect(html).toContain('Back to the page now')
    expect(html.match(/<button/g)).toHaveLength(1)
    expect(html).toContain('role="status"')
  })
})
