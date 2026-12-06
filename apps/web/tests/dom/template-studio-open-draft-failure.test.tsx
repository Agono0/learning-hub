/**
 * A refused save while a draft is open (spec 25, T4).
 *
 * `TemplateStudio` drew its five failure lines (unreadable drafts, unreadable installs, dropped
 * drafts, a device store that would not write, a server that refused a save or a delete) only in the
 * list branch. The open-draft branch returns first, and that is the branch a person is in when they
 * press Release: the studio caught the refusal, set the state, and then rendered an editor with no
 * line about it, so a save the server refused looked like a save that worked.
 *
 * This case creates a starter on a device whose `localStorage` refuses writes. Creating a draft
 * commits it and flushes at once, so the store failure is set in the same click that opens the
 * editor. Before the fix the callout was on the list branch only and never appeared; the assertion
 * is the sentence a person reads.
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

// The studio asks the device store for drafts on mount. This case is about the write half, so the
// routes stay offline and the mount falls back to the local store, which is the path under test.
vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.reject(new Error('offline')),
  apiSend: () => Promise.reject(new Error('offline')),
  HubApiError: class extends Error {},
}))

const realLocalStorage = window.localStorage

/** A storage that reads like an empty device and refuses every write. */
function storageThatWillNotWrite() {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError: storage is full')
      },
      removeItem: () => {},
      clear: () => {},
      key: () => null,
      length: 0,
    },
  })
}

beforeEach(() => {
  storageThatWillNotWrite()
})

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('a save the device refused while a draft is open', () => {
  it('says the save failed instead of dropping it', async () => {
    render(<TemplateStudio />)

    // Two entry points open the picker (the header action and the empty state); either does.
    fireEvent.click(screen.getAllByRole('button', { name: 'New template' })[0])
    const starter = await screen.findByRole('button', { name: /Blank page/ })
    fireEvent.click(starter)

    await waitFor(() => {
      expect(document.body.textContent ?? '').toContain('Could not save on this device')
    })
  })
})
