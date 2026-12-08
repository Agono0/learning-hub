/**
 * The stale-list sentence, after a write that is not a save (#5079).
 *
 * `8eeff93a0` made a failed reload after a landed write say so instead of claiming the write failed.
 * It did that with one key, `common.refresh-failed`, whose words were "Saved, but the list could not
 * be refreshed.", and nine call sites glue that sentence onto whatever the write's own notice says.
 * After a rename, a delete, an accept or a rebuild, the surface therefore reads "Tag renamed to X."
 * followed by "Saved, but the list could not be refreshed." - two sentences that disagree about what
 * just happened, on the one line where the person is checking whether their change went in.
 *
 * The sentence is now about the list rather than about a save, so it composes after any write. This
 * test holds both halves: the sentence does not claim a save, and the composed line an accept
 * produces does not either.
 *
 * The read is mocked to answer once and then reject, which is the sequence the issue describes.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

/** Set before the action under test: the next read rejects, the one after it answers again. */
let rejectNextRead = false

const SYNTHESIS_ROW = {
  from: { id: 'a', title: 'Alpha' },
  to: { id: 'b', title: 'Beta' },
  shared: [{ id: 'c', title: 'Gamma', fromType: null, toType: null }],
  sharedCount: 1,
}

vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => {
    if (rejectNextRead) {
      rejectNextRead = false
      throw new TypeError('Failed to fetch')
    }
    if (path.includes('/api/pages/graph/syntheses')) return { rows: [SYNTHESIS_ROW], total: 1 }
    return { templates: [] }
  },
  apiSend: async () => ({}),
}))

// The DOM config transforms JSX with the classic runtime, so a source module that writes JSX
// without importing React resolves `React` from the global.
;(globalThis as unknown as { React: typeof React }).React = React

import { SynthesisPanel } from '../../src/components/pages/SynthesisPanel'

const { t } = createTranslator('en')
const REFRESH = t('common.refresh-failed')

afterEach(() => {
  cleanup()
  rejectNextRead = false
})

describe('the failed-refresh sentence after a landed write', () => {
  it('talks about the list, not about a save', () => {
    expect(REFRESH.length).toBeGreaterThan(0)
    expect(REFRESH).not.toMatch(/^\s*Saved\b/)
    expect(REFRESH.toLowerCase()).toContain('list')
  })

  it('composes after an accept without claiming the accept was a save', async () => {
    render(<SynthesisPanel workspaceId="w1" t={t} />)
    await screen.findByTestId('synthesis-row')
    rejectNextRead = true
    fireEvent.click(screen.getByRole('button', { name: t('synthesis.accept') }))

    const done = await screen.findByTestId('synthesis-done')
    const accepted = t('synthesis.accepted', { a: 'Alpha', b: 'Beta' })
    expect(done.textContent).toBe(`${accepted} ${REFRESH}`)
    // The notice still says the write landed, and the line as a whole does not claim a save.
    expect(done.textContent).toContain(accepted)
    expect(done.textContent).not.toContain('Saved')
  })
})
