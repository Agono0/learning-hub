/**
 * WFD-001 to WFD-005 on `/ingest`: a folder that cannot be read says why, and a folder that can be
 * read lists what it would take without taking anything until the person confirms (spec 17.12).
 *
 * The directory picker is the browser's, so it is the one thing stubbed here; every verdict after it
 * comes from the module the panel is built on (`packages/core/src/watch`).
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const { apiSend } = vi.hoisted(() => ({ apiSend: vi.fn(async () => ({})) }))
vi.mock('../../src/lib/transport', () => ({ apiSend }))

import { WatchedFolderPanel } from '../../src/components/capture/intake/WatchedFolderPanel'
import { WATCH_STORAGE_KEY } from '../../src/lib/watch-store'

const DAY_MS = 864e5

type PickerWindow = Window & { showDirectoryPicker?: () => Promise<unknown> }

afterEach(() => {
  cleanup()
  apiSend.mockClear()
  window.localStorage.clear()
  delete (window as PickerWindow).showDirectoryPicker
})

function folder(files: { name: string; text: string; age: number }[]) {
  return {
    name: 'Course notes',
    async *values() {
      for (const entry of files) {
        const file = new File([entry.text], entry.name, { lastModified: Date.now() - entry.age })
        yield { kind: 'file', name: entry.name, getFile: async () => file }
      }
    },
  }
}

function unreadable() {
  return {
    name: 'Gone',
    async *values() {
      throw new DOMException('the folder is gone', 'NotFoundError')
    },
  }
}

describe('watched folder panel', () => {
  it('says why a folder could not be read, and never shows an empty list', async () => {
    ;(window as PickerWindow).showDirectoryPicker = async () => unreadable()
    render(<WatchedFolderPanel />)

    fireEvent.click(await screen.findByRole('button', { name: /Choose a folder/i }))

    expect(await screen.findByText(/no longer at this path/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Choose the folder again/i })).toBeTruthy()
    // The one thing a person would misread: an empty preview.
    expect(screen.queryByText(/will become captures/i)).toBeNull()
  })

  it('lists the files it would import and imports nothing before the person confirms', async () => {
    ;(window as PickerWindow).showDirectoryPicker = async () =>
      folder([
        { name: 'lecture-01.md', text: '# one', age: 3 * DAY_MS },
        { name: 'notes.txt', text: 'two', age: 2 * DAY_MS },
        { name: 'handout.pdf', text: '%PDF-1.4', age: 4 * DAY_MS },
      ])
    render(<WatchedFolderPanel />)

    fireEvent.click(await screen.findByRole('button', { name: /Choose a folder/i }))

    expect(await screen.findByText(/2 files will become captures/i)).toBeTruthy()
    expect(screen.getByText('lecture-01.md')).toBeTruthy()
    // A PDF is a file the scan accepts and this surface cannot send, so it is not promised.
    expect(screen.queryByText('handout.pdf')).toBeNull()
    expect(apiSend).not.toHaveBeenCalled()
  })

  it('holds back a file written a moment ago, because the scan waits for ten stable seconds', async () => {
    ;(window as PickerWindow).showDirectoryPicker = async () =>
      folder([
        { name: 'settled.md', text: '# settled', age: 3 * DAY_MS },
        { name: 'just-saved.md', text: '# just saved', age: 2_000 },
      ])
    render(<WatchedFolderPanel />)

    fireEvent.click(await screen.findByRole('button', { name: /Choose a folder/i }))

    expect(await screen.findByText(/will become captures/i)).toBeTruthy()
    expect(screen.getByText('settled.md')).toBeTruthy()
    expect(screen.queryByText('just-saved.md')).toBeNull()
  })

  it('imports the files it listed when the person presses Import', async () => {
    ;(window as PickerWindow).showDirectoryPicker = async () =>
      folder([
        { name: 'lecture-01.md', text: '# one', age: 3 * DAY_MS },
        { name: 'notes.txt', text: 'two', age: 2 * DAY_MS },
      ])
    render(<WatchedFolderPanel />)

    fireEvent.click(await screen.findByRole('button', { name: /Choose a folder/i }))
    fireEvent.click(await screen.findByRole('button', { name: /^Import$/i }))

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(2))
    // WFD-003: the item is named by the module - the filename without its extension - and
    // `sourceTitle` still records where the text came from.
    expect(apiSend).toHaveBeenCalledWith('/api/hud/capture', 'POST', {
      text: '# one',
      sourceTitle: 'lecture-01.md',
      title: 'lecture-01',
    })
  })
})

describe('a watch that outlives the visit', () => {
  it('keeps the watch it made, and lets the person pause and remove it', async () => {
    ;(window as PickerWindow).showDirectoryPicker = async () =>
      folder([{ name: 'lecture-01.md', text: '# one', age: 3 * DAY_MS }])
    render(<WatchedFolderPanel />)

    fireEvent.click(await screen.findByRole('button', { name: /Choose a folder/i }))
    await screen.findByText(/will become captures/i)

    fireEvent.click(screen.getByRole('button', { name: /Pause the watch/i }))
    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(WATCH_STORAGE_KEY) ?? 'null')
      expect(stored?.health?.state).toBe('paused')
    })
    // A paused watch still has to be resumable and removable, not just quiet.
    expect(screen.getByRole('button', { name: /Resume the watch/i })).toBeTruthy()

    // WFD-006: the danger control asks first, and the question says what it affects. The confirm
    // carries its own label, so the two buttons are never the same words for different acts.
    fireEvent.click(screen.getByRole('button', { name: /Remove the watch/i }))
    expect(await screen.findByText(/Remove this watch\?/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Remove it$/i }))
    await waitFor(() => expect(window.localStorage.getItem(WATCH_STORAGE_KEY)).toBeNull())
  })

  it('says a stored folder is gone rather than showing an empty list', async () => {
    window.localStorage.setItem(
      WATCH_STORAGE_KEY,
      JSON.stringify({
        watch: {
          id: 'watch-previous',
          pathLabel: 'Course notes',
          includeSubfolders: false,
          enabled: true,
          createdAt: Date.now() - DAY_MS,
          lastScanAt: Date.now() - DAY_MS,
        },
        health: { state: 'active', failureCount: 0, lastErrorKind: null, failingSince: null },
        records: [],
      }),
    )
    render(<WatchedFolderPanel />)

    expect(await screen.findByText(/no longer at this path/i)).toBeTruthy()
    expect(screen.queryByText(/will become captures/i)).toBeNull()
  })
})
