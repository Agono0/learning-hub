/**
 * After-write notices: the refresh sentence must not name a save (#5079).
 *
 * A panel that writes, then re-reads the list it shows, composes one notice: the action's own
 * success sentence followed by `common.refresh-failed` when the re-read did not answer. The shared
 * sentence used to begin "Saved, but ...", so a delete read "Template removed. Saved, but the list
 * could not be refreshed." - a save that never happened, glued onto a delete that did.
 *
 * Two cases, both required: the notice has to be true when the write lands and the re-read fails,
 * and it has to stay the plain success sentence when the re-read answers.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

/** Set before the action: the re-read after the write rejects when true, answers when false. */
let failReload = false
let reads = 0

vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => {
    reads += 1
    if (path.includes('/api/templates')) {
      if (reads > 1 && failReload) throw new TypeError('Failed to fetch')
      return { templates: [] }
    }
    return {}
  },
  apiSend: async () => ({}),
}))

;(globalThis as unknown as { React: typeof React }).React = React

import { TemplateGalleryPanel } from '../../src/components/pages/TemplateGallery'

const { t } = createTranslator('en')

afterEach(() => {
  cleanup()
  failReload = false
  reads = 0
})

async function saveOnce() {
  const input = document.querySelector('input[type="text"]') as HTMLInputElement
  fireEvent.change(input, { target: { value: 'Weekly review' } })
  fireEvent.click(screen.getByRole('button', { name: t('template.gallery.save') }))
  return screen.findByTestId('template-gallery-notice')
}

describe('the refresh sentence after a landed write', () => {
  it('does not claim a save when a delete or a rename was what landed', () => {
    // The key is shared by every after-write notice, so it must not name any one action.
    expect(t('common.refresh-failed')).not.toMatch(/^Saved/)
  })

  it('keeps the success sentence and says the list may be out of date when the re-read fails', async () => {
    render(<TemplateGalleryPanel workspaceId="w1" pageId="p1" t={t} />)
    failReload = true
    const notice = await saveOnce()
    expect(notice.textContent).toContain(t('template.gallery.saved', { title: 'Weekly review' }))
    expect(notice.textContent).toContain(t('common.refresh-failed'))
    expect(notice.textContent).not.toMatch(/^Saved, but/)
  })

  it('says only the success sentence when the re-read answers', async () => {
    render(<TemplateGalleryPanel workspaceId="w1" pageId="p1" t={t} />)
    const notice = await saveOnce()
    expect(notice.textContent).toBe(t('template.gallery.saved', { title: 'Weekly review' }))
  })
})
