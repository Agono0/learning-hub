/**
 * A draft opens in preview from its own row (#2584).
 *
 * The audit's finding was that the template studio is the app's most powerful customisation surface
 * and its least explained: a reader had to open the 1,444-line editor before seeing what a template
 * renders as. The editor already had preview mode (VTB-220 rule 3) - outlines hidden, the page's own
 * actions live - but the only way in was the toggle inside it.
 *
 * This holds the entry point: the drafts row has a preview action, and a draft opened through it
 * arrives with preview mode already on rather than needing a second click inside the editor.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TemplateStudio } from '../../src/components/template-studio/TemplateStudio'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/templates',
}))

// The routes stay offline, so the studio works from the device store - the path this case exercises.
vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.reject(new Error('offline')),
  apiSend: () => Promise.reject(new Error('offline')),
  HubApiError: class extends Error {},
}))

const realLocalStorage = window.localStorage

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('opening a draft from its preview action', () => {
  it('arrives in preview mode instead of the editor', async () => {
    render(<TemplateStudio />)

    // Make a draft, then come back to the list the way a reader would.
    fireEvent.click(screen.getAllByRole('button', { name: 'New template' })[0])
    fireEvent.click(await screen.findByRole('button', { name: /Blank page/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'All drafts' }))

    const preview = await screen.findByRole('button', { name: 'Preview mode' })
    fireEvent.click(preview)

    await waitFor(() => {
      expect(document.querySelector('[data-preview="on"]')).not.toBeNull()
    })
  })
})
