/**
 * The canvas toolbar at 390: two controls side by side, both shrinking below a readable width.
 *
 * The frame showed the page select rendering "Choose a p" clipped mid-word, "Jump to" wrapping
 * onto a second line inside its own label, and the jump field clipped at the right edge. Both
 * labels were `flex min-w-0 flex-1`, so at 390 each got half the row and the control inside took
 * what was left.
 *
 * What this holds: each control takes its own row at that width (so the select shows its whole
 * label) and the control itself is allowed to shrink inside the label rather than being clipped.
 * jsdom has no layout, so this asserts the classes that carry the behaviour; the frame after it
 * lands is what confirms the pixels.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createAppTranslator } from '@/lib/app-translator'

const pagesRequest = vi.fn()
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => pagesRequest(...args),
}))
vi.mock('@/lib/blocks-api', () => ({ fetchPageBlocks: vi.fn() }))
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/settings-store')>()
  return {
    ...original,
    useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
  }
})

import { PageCanvas } from '@/components/pages/PageCanvas'

const t = createAppTranslator('en', 'latn')
const at = (url: string) => window.history.replaceState({}, '', url)

beforeEach(() => {
  pagesRequest.mockReset()
  pagesRequest.mockResolvedValue({ pages: [] })
})
afterEach(() => {
  cleanup()
  at('/')
})

describe('the canvas toolbar at 390', () => {
  it('gives each control its own row instead of clipping the label', async () => {
    at('/pages/canvas?workspaceId=w-1')
    render(<PageCanvas />)
    const select = await screen.findByLabelText(t.t('pageCanvas.pickPage'))
    const input = screen.getByPlaceholderText(t.t('pageCanvas.switchPlaceholder'))
    for (const control of [select, input]) {
      const label = control.closest('label')
      expect(label?.className).toContain('basis-full')
      expect(control.className).toContain('min-w-0')
      expect(control.className).toContain('flex-1')
    }
  })
})
