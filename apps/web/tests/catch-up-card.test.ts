import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CatchUpCard } from '../src/components/planner/CatchUpCard'

/** Reads its day snapshots in effects, so the server render is empty and cannot mismatch the client. */
describe('CatchUpCard', () => {
  it('renders nothing on the server', () => {
    const html = renderToStaticMarkup(
      React.createElement(CatchUpCard, {
        blocks: [{ day: 1, minutes: 30 }],
        weeklyMinutes: 180,
        restDay: 5,
      }),
    )
    expect(html).toBe('')
  })
})
