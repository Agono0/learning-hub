/**
 * The layout panel's comments section on a reading source (spec 18/50, 18/52).
 *
 * A reading source has no sharing of its own, so this panel can only ever say the comments are
 * private. The reply composer that used to sit here was gated on a `shared` prop whose only caller
 * passed `false`, so the composer and its submit path could never appear. The prop and the composer
 * are gone and the line is unconditional.
 *
 * The render half checks the section offers no composer on a mark that is open. The type-level half
 * is the `@ts-expect-error` at the bottom: a render cannot tell `shared={false}` from no prop at
 * all, so the thing that catches a returning prop is the web typecheck failing on an unused
 * suppression.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { LayoutPanel } from '../../src/components/reading/studio/LayoutPanel'

const mark = {
  key: 'mark-1',
  sourceId: 1,
  anchor: { version: 1, quote: 'the opening line', prefix: '', suffix: '', start: 0 },
  percent: 0.1,
  excerpt: 'the opening line',
  name: 'Mark one',
  color: 'blue',
  createdAt: '2026-01-01T00:00:00.000Z',
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('the layout panel on a private reading source', () => {
  it('says the comments are private and offers no reply composer', () => {
    window.localStorage.setItem('reading.studio.bookmarks', JSON.stringify([mark]))
    render(<LayoutPanel sourceId={1} direction="ltr" page={1} widthPx={1024} deviceId="device-1" />)

    // Open the mark: the replies section is what hangs off it.
    fireEvent.click(screen.getByRole('button', { name: /Mark one/ }))

    expect(screen.getByText(/A private document has no threads/)).toBeTruthy()
    // No composer, and nothing to submit one with.
    expect(document.querySelector('textarea')).toBeNull()
    expect(screen.queryByRole('button', { name: /reply/i })).toBeNull()
  })
})

/** Compile-time only: `shared` is not a prop any more, so passing it must not typecheck. */
export function __sharedPropIsGone(): React.ReactElement {
  // @ts-expect-error LayoutPanel no longer takes a `shared` prop
  return (
    <LayoutPanel sourceId={1} direction="ltr" page={1} widthPx={1024} deviceId="d" shared={false} />
  )
}
