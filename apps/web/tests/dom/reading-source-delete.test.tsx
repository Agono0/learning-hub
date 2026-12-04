/**
 * Deleting a reading item asks about annotations, cards and notes, and remembers the answer for the session only
 * (18/09 RDX-003). These assertions fail if the remembered answer stops pre-filling the next delete.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ReadingSourceTools } from '../../src/components/reading/ReadingSourceTools'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const source = {
  id: 5,
  title: 'Fractions',
  kind: 'book',
  content: 'text',
  position: 0,
  status: 'x',
}
const highlights = [{ id: 1, text: 'a', note: 'n', cardId: 9 }]

function mount() {
  return render(
    <ReadingSourceTools
      source={source}
      highlights={highlights}
      onChanged={() => {}}
      onDeleted={() => {}}
    />,
  )
}

function buttons(kind: string): HTMLButtonElement[] {
  const row = screen.getByText(new RegExp(`^${kind} \\(`)).parentElement as HTMLElement
  return Array.from(row.querySelectorAll('button'))
}
const pressed = (kind: string) =>
  buttons(kind).find((b) => b.getAttribute('aria-pressed') === 'true')?.textContent

describe('remembered delete answers', () => {
  it('pre-fills the next delete only when the person chose to remember', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ ok: true }))),
    )
    mount()
    fireEvent.click(screen.getByText(/^Delete Fractions/))
    expect(pressed('cards')).toBe('keep')
    fireEvent.click(buttons('cards').find((b) => b.textContent === 'delete')!)
    fireEvent.click(document.querySelector('[data-delete-remember]') as HTMLElement)
    fireEvent.click(screen.getByRole('button', { name: en_legacy['vault.files.delete'] }))
    await waitFor(() => expect(document.querySelector('[data-source-tools-note]')).toBeTruthy())
    cleanup()

    mount()
    fireEvent.click(screen.getByText(/^Delete Fractions/))
    expect(pressed('cards')).toBe('delete')
  })
})
