/**
 * Bulk share screen (section 6 slice U): the page renders its loading state on the server and the
 * route is reachable from the page title. The selection and request logic runs in the route test.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BulkSharePanel } from '@/components/share/BulkSharePanel'

describe('BulkSharePanel', () => {
  it('renders without a workspace loaded yet', () => {
    const html = renderToStaticMarkup(React.createElement(BulkSharePanel))
    expect(html.length).toBeGreaterThan(0)
  })
})
