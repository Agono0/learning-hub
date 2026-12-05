/**
 * The course dependency panels follow the app language (#2600).
 *
 * The container pinned the translator to 'en', so the Arabic mirror that the catalogs carry for
 * every `l9.deps.*` key - and that the lane tests prove exists - never reached the screen: an
 * Arabic reader got an English panel inside an Arabic page. The container now reads the stored
 * locale the way every other panel does.
 */
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/settings-store', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/settings-store')>()),
  useStoredSetting: () => 'ar',
}))

vi.mock('@/lib/transport', () => ({
  apiGet: async (url: string) => {
    if (url.endsWith('/reach')) {
      return { reach: { deckId: 1, courses: [], shared: false, totalLearners: 0 } }
    }
    return { trackId: 1, mismatches: [], order: [] }
  },
}))

import { CourseDependencyPanels } from '../../src/components/CourseDependencyPanels'

afterEach(cleanup)

describe('the course dependency panels', () => {
  it('draws the deck reach panel in the reader language, not in English', async () => {
    render(<CourseDependencyPanels deckId={1} />)
    await waitFor(() => expect(screen.getByTestId('deck-reach')).toBeTruthy())
    expect(screen.getByTestId('deck-reach').textContent).toContain('من تصل إليهم هذه المجموعة')
    expect(screen.getByTestId('deck-reach').textContent).not.toContain('Who this deck reaches')
  })
})
