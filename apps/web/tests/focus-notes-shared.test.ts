// @vitest-environment happy-dom
/**
 * Session notes on a shared or borrowed device (spec 08 file 26, AMB-2605, F9): session scoped,
 * cleared, and never a view of anyone's past notes. The transport is replaced by a spy so the test
 * can assert that nothing was fetched or sent.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

const net = vi.hoisted(() => ({ gets: 0, sends: 0 }))

vi.mock('../src/lib/transport', async (importActual) => {
  const actual = await importActual<typeof import('../src/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async () => {
      net.gets += 1
      return {
        notes: [
          {
            id: 'past-1',
            sessionId: 'old',
            kind: 'note',
            body: 'someone else last week',
            offsetSeconds: 1,
            inBreak: false,
            subjectLabel: null,
            createdAt: '2026-11-01T10:00:00.000Z',
            editedAt: null,
          },
        ],
      }
    }),
    apiSend: vi.fn(async () => {
      net.sends += 1
      return undefined
    }),
  }
})

import { SessionNotePanel, SessionNotesList } from '../src/components/focus/SessionNotes'
import { writeStoredSetting } from '../src/lib/settings-store'
import { SHARED_NOTES_KEY } from '../../../packages/core/src/focus/notes/shared-device-notes'
import { NOTE_QUEUE_KEY } from '../../../packages/core/src/focus/notes/note-sync'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  net.gets = 0
  net.sends = 0
})
afterEach(() => cleanup())

describe('shared device on', () => {
  beforeEach(() => {
    writeStoredSetting('focus.shared.enabled', true)
  })

  it('hides the list and never fetches past notes when no session is running', async () => {
    render(React.createElement(SessionNotesList, { locale: 'en' }))
    await act(async () => {})
    expect(screen.queryByText('someone else last week')).toBeNull()
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(net.gets).toBe(0)
  })

  it('keeps a typed note in the session store only, and shows only that session', async () => {
    const send = vi.fn().mockResolvedValue(undefined)
    const panel = render(
      React.createElement(SessionNotePanel, {
        locale: 'en',
        sessionKey: 'session-A',
        onSave: send,
        onClose: () => {},
      }),
    )
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'my borrowed-laptop note' } })
    await act(async () => {
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' })
    })
    expect(send).not.toHaveBeenCalled()
    expect(net.sends).toBe(0)
    expect(localStorage.getItem(NOTE_QUEUE_KEY)).toBeNull()
    expect(sessionStorage.getItem(SHARED_NOTES_KEY)).toContain('my borrowed-laptop note')
    panel.unmount()

    // A note from an earlier session left in the store is not shown.
    const stored = JSON.parse(sessionStorage.getItem(SHARED_NOTES_KEY) ?? '[]')
    sessionStorage.setItem(
      SHARED_NOTES_KEY,
      JSON.stringify([
        ...stored,
        { ...stored[0], id: 'older', sessionId: 'session-OLD', text: 'earlier person' },
      ]),
    )
    render(
      React.createElement(SessionNotesList, {
        locale: 'en',
        sessionActive: true,
        sessionKey: 'session-A',
      }),
    )
    await screen.findByText('my borrowed-laptop note')
    expect(screen.queryByText('earlier person')).toBeNull()
    expect(net.gets).toBe(0)
  })

  it('is empty after the session ends', async () => {
    const view = render(
      React.createElement(SessionNotePanel, {
        locale: 'en',
        sessionKey: 'session-A',
        onSave: vi.fn(),
        onClose: () => {},
      }),
    )
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'gone at the end' } })
    await act(async () => {
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' })
    })
    view.unmount()
    const list = render(
      React.createElement(SessionNotesList, {
        locale: 'en',
        sessionActive: true,
        sessionKey: 'session-A',
      }),
    )
    await screen.findByText('gone at the end')
    list.rerender(
      React.createElement(SessionNotesList, {
        locale: 'en',
        sessionActive: false,
        sessionKey: 'session-A',
      }),
    )
    await act(async () => {})
    expect(screen.queryByText('gone at the end')).toBeNull()
    expect(sessionStorage.getItem(SHARED_NOTES_KEY)).toBeNull()
  })

  it('clears on the manual action and says only that local text was removed', async () => {
    sessionStorage.setItem(
      SHARED_NOTES_KEY,
      JSON.stringify([
        {
          id: 'm1',
          sessionId: 'session-A',
          text: 'clear me',
          deviceLabel: null,
          kept: false,
          offsetSeconds: 0,
          inBreak: false,
          createdAt: '2026-12-04T10:00:00.000Z',
        },
      ]),
    )
    render(
      React.createElement(SessionNotesList, {
        locale: 'en',
        sessionActive: true,
        sessionKey: 'session-A',
      }),
    )
    await screen.findByText('clear me')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Clear this device|sharedClear/ }))
    })
    expect(screen.queryByText('clear me')).toBeNull()
    expect(sessionStorage.getItem(SHARED_NOTES_KEY)).toBeNull()
    const status = screen.getByRole('status')
    expect(status.textContent).not.toMatch(/backup|erased/i)
  })
})

describe('shared device off', () => {
  it('changes nothing: the list fetches the account notes', async () => {
    writeStoredSetting('focus.shared.enabled', false)
    render(React.createElement(SessionNotesList, { locale: 'en' }))
    await screen.findByText('someone else last week')
    expect(net.gets).toBeGreaterThan(0)
  })
})
