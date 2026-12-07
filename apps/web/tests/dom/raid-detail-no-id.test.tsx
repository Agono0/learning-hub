/**
 * `/community/raid/detail` with no id asks for nothing (#2946).
 *
 * The id is a query parameter, so a link without one used to build `/api/raids/` - the collection
 * path with a trailing slash - and the collection route exports `POST` only, so the answer was a
 * 405. The page caught that as a failed read and told the reader the raid was missing, which is not
 * what happened: no raid was selected.
 */
import React from 'react'
import { render, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

const requested: string[] = []

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
}))
vi.mock('@/lib/transport', () => ({
  apiGet: async (url: string) => {
    requested.push(url)
    return {}
  },
  apiSend: async () => ({}),
}))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, dir: 'ltr' }),
}))

import RaidPage from '../../app/community/raid/detail/page'

describe('raid detail with no id', () => {
  it('makes no request and says no raid is selected', async () => {
    const { container } = render(<RaidPage />)
    await waitFor(() => expect(container.textContent).toContain('l9.raid.noId'))
    expect(requested).toEqual([])
  })
})
