/**
 * Sharing a graph preset, when the copy is refused (#5661).
 *
 * The copy caught the rejection and set `copied` false, so the button kept saying "Copy link":
 * the same view as a button nobody pressed. It now says the copy failed.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en as graphEn } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'

import { SharePreset } from '../../src/components/graph/SharePreset'

const t = createTranslator('en').t

afterEach(cleanup)

const props = {
  t,
  presetId: 'p1',
  scope: 'workspace' as const,
  ownerName: 'ann',
  updatedAt: '2026-01-01',
  isOwner: true,
  onSetScope: () => {},
  onCopyToMine: () => {},
}

const stubClipboard = (write: () => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } })

describe('the preset share row', () => {
  it('says the copy failed instead of leaving the button unchanged', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')))
    render(<SharePreset {...props} />)
    fireEvent.click(screen.getByText(graphEn['graph.share.copy-link']))
    await act(async () => {
      await Promise.resolve()
    })

    const alert = screen.queryByRole('alert')
    expect(alert?.textContent ?? '').toMatch(/could not copy the link/i)
  })

  it('says the link was copied when the copy landed', async () => {
    stubClipboard(() => Promise.resolve())
    render(<SharePreset {...props} />)
    fireEvent.click(screen.getByText(graphEn['graph.share.copy-link']))
    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.getByText(graphEn['graph.share.link-copied'])).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
