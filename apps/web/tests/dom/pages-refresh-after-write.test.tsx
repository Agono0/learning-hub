/**
 * /pages panels: a write that landed, then a list read that did not (#5079).
 *
 * The defect was that the panel said two things at once - "Saved" and "could not be read" - and a
 * person reading it cannot tell whether their change is in. The write's notice must survive, and the
 * failed read gets the refresh sentence, never the sentence the action's own failure uses.
 *
 * Source-driven DOM test (jsdom), not a browser render. The read is mocked to answer once and then
 * reject, which is the sequence the issue describes: the write lands, the reload after it does not.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { REFRESH_AFTER_WRITE_FAILED } from '@/lib/write-failure'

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
import { TemplateGalleryPanel } from '../../src/components/pages/TemplateGallery'

const { t } = createTranslator('en')

afterEach(() => {
  cleanup()
  rejectNextRead = false
})

describe('a failed refresh after a landed write', () => {
  it('keeps the accepted-pair notice and says the list is stale, not that the pair failed', async () => {
    render(<SynthesisPanel workspaceId="w1" t={t} />)
    await screen.findByTestId('synthesis-row')
    rejectNextRead = true
    fireEvent.click(screen.getByRole('button', { name: t('synthesis.accept') }))
    const alert = await screen.findByTestId('synthesis-error')
    expect(alert.textContent).toBe(t(REFRESH_AFTER_WRITE_FAILED))
    expect(alert.textContent).not.toBe(t('synthesis.failed'))
    expect(alert.textContent).not.toBe(t('synthesis.failed-write'))
    // The write landed, so its own notice is still on the surface next to the stale-list sentence.
    expect((await screen.findByTestId('synthesis-done')).textContent).toBe(
      t('synthesis.accepted', { a: 'Alpha', b: 'Beta' }),
    )
  })

  it('keeps the saved notice when the template list cannot be reloaded', async () => {
    render(<TemplateGalleryPanel workspaceId="w1" pageId="p1" t={t} />)
    const block = await screen.findByTestId('template-save-from-page')
    fireEvent.change(within(block).getByRole('textbox'), {
      target: { value: 'Weekly review' },
    })
    rejectNextRead = true
    fireEvent.click(within(block).getByRole('button', { name: t('template.gallery.save') }))
    const notice = await screen.findByTestId('template-gallery-notice')
    expect(notice.textContent).toBe(t('template.gallery.saved', { title: 'Weekly review' }))
    const error = await screen.findByTestId('template-gallery-error')
    expect(error.textContent).toBe(t(REFRESH_AFTER_WRITE_FAILED))
    expect(error.textContent).not.toBe(t('template.gallery.failed-load'))
  })

  it('still says the list could not be read when no write came before it', async () => {
    rejectNextRead = true
    render(<TemplateGalleryPanel workspaceId="w1" pageId="p1" t={t} />)
    const error = await screen.findByTestId('template-gallery-error')
    expect(error.textContent).toBe(t('template.gallery.failed-load'))
    expect(error.textContent).not.toBe(t(REFRESH_AFTER_WRITE_FAILED))
  })
})
