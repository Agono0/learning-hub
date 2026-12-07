/**
 * `/pages` is a route a person can reach, and it is the same screen as `/p`.
 *
 * `/pages` holds the internal page screens (`aliases`, `canvas`, `designer`, `print`, `trash`),
 * and until this test existed it had no root at all: the bare address answered 404 while a
 * capture destination and a nav entry both pointed into the family (#2349). The root is the pages
 * list, which is the screen `/p` already renders - one screen at two addresses, not a second list
 * that drifts from the first.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'

vi.mock('@/components/pages/PageWorkspace', () => ({
  PageWorkspace: () => <div data-testid="page-workspace" />,
}))

import PagesRoot from '../../app/pages/page'
import PublishedRoot from '../../app/p/page'

;(globalThis as unknown as { React: typeof React }).React = React

afterEach(cleanup)

describe('the /pages route root', () => {
  it('renders the pages list rather than nothing', () => {
    const { getByTestId } = render(<PagesRoot />)
    expect(getByTestId('page-workspace')).toBeTruthy()
  })

  it('renders the same screen as /p, so the two addresses cannot drift', () => {
    const root = render(<PagesRoot />)
    expect(root.getByTestId('page-workspace')).toBeTruthy()
    cleanup()
    const published = render(<PublishedRoot />)
    expect(published.getByTestId('page-workspace')).toBeTruthy()
  })
})
