/**
 * A failed catalogue load is not an empty catalogue.
 *
 * The page used to print one line of text for a failed request and leave the three filter
 * selects enabled and empty, so a reader could not tell "we could not reach the server" from
 * "this catalogue has no levels", and had no way to ask again. This renders the page with a
 * transport that always refuses and checks the three things a reader needs: the failure is
 * named, a retry is offered, and the selects are not presented as usable lists.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/courses/catalogue',
}))

// Keep the real module: pages reach it transitively for `ease` and friends, and a mock that
// replaces it whole leaves those imports undefined. Only the wrapper is flattened.
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => {
    throw new Error('the catalogue route is unreachable')
  }),
}))

import CataloguePage from '../../app/courses/catalogue/page'

describe('catalogue load failure', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('names the failure and offers a retry instead of three empty filters', async () => {
    render(<CataloguePage />)

    const failure = await waitFor(() => screen.getByTestId('catalogue-error'))
    expect((failure.textContent ?? '').trim().length).toBeGreaterThan(0)

    const retry = await waitFor(() => screen.getByRole('button', { name: 'Try again' }))
    expect(retry).toBeTruthy()

    const selects = screen.getAllByRole('combobox')
    expect(selects.length).toBe(3)
    for (const select of selects) {
      expect((select as HTMLSelectElement).disabled).toBe(true)
    }
  })
})
