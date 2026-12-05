// @vitest-environment happy-dom
/**
 * Session notes offline and on a second device (spec 08 file 26, AMB-2604, F8) and attached to a
 * subject (AMB-2603, F6 panel half).
 *
 * The transport is the only thing replaced: the panel, the list, the queue and the conflict rules
 * are the real ones. "Reload" is a fresh mount over the same localStorage, which is what a reload
 * keeps.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const net = vi.hoisted(() => ({
  online: true,
  rows: [] as Array<Record<string, unknown>>,
  calls: [] as Array<{ method: string; url: string; body?: unknown }>,
}))

vi.mock('../src/lib/transport', async (importActual) => {
  const actual = await importActual<typeof import('../src/lib/transport')>()
  const down = () => Object.assign(new TypeError('Failed to fetch'), { status: undefined })
  return {
    ...actual,
    apiGet: vi.fn(async (url: string) => {
      if (!net.online) throw down()
      net.calls.push({ method: 'GET', url })
      return { notes: net.rows }
    }),
    apiSend: vi.fn(async (url: string, method: string, body?: Record<string, unknown>) => {
      if (!net.online) throw down()
      net.calls.push({ method, url, body })
      if (method === 'POST' && body) {
        net.rows = [
          ...net.rows.filter((r) => r.id !== body.id),
          {
            id: body.id,
            sessionId: null,
            kind: 'note',
            body: body.text,
            offsetSeconds: body.offsetSeconds,
            inBreak: false,
            subjectLabel: null,
            createdAt: new Date().toISOString(),
            editedAt: null,
          },
        ]
      }
      if (method === 'DELETE') net.rows = net.rows.filter((r) => !url.endsWith(String(r.id)))
      return undefined
    }),
  }
})

import {
  SessionNotePanel,
  SessionNotesList,
  flushNoteQueue,
} from '../src/components/focus/SessionNotes'
import { NOTE_QUEUE_KEY, readQueue } from '../../../packages/core/src/focus/notes/note-sync'

const posts = () => net.calls.filter((c) => c.method === 'POST')

function typeNote(text: string) {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: text } })
}

async function closePanel() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /done/i }))
  })
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  net.online = true
  net.rows = []
  net.calls = []
})
afterEach(() => cleanup())

describe('a note typed offline (F8)', () => {
  it('survives a reload and syncs once on reconnect', async () => {
    net.online = false
    const failing = vi.fn().mockRejectedValue(Object.assign(new TypeError('offline'), {}))
    const first = render(
      React.createElement(SessionNotePanel, {
        locale: 'en',
        noteId: 'note-offline-1',
        onSave: failing,
        onClose: () => {},
      }),
    )
    typeNote('the proof needs a base case')
    await closePanel()

    // On this device before any request succeeded, and marked as not synced.
    expect(readQueue(localStorage)).toHaveLength(1)
    expect(readQueue(localStorage)[0]).toMatchObject({
      id: 'note-offline-1',
      text: 'the proof needs a base case',
      synced: false,
    })
    first.unmount()

    // Reload: a fresh list over the same storage finds it, marked unsynced.
    render(React.createElement(SessionNotesList, { locale: 'en' }))
    await screen.findByText('the proof needs a base case')
    expect(screen.getByText(/focus\.notesList\.unsynced|Not synced yet/)).toBeTruthy()
    expect(posts()).toHaveLength(0)

    // Back online: it is sent once, and the queue is empty afterwards.
    net.online = true
    await act(async () => {
      window.dispatchEvent(new Event('online'))
      await flushNoteQueue()
    })
    await waitFor(() => expect(readQueue(localStorage)).toHaveLength(0))
    expect(posts().filter((p) => (p.body as { id: string }).id === 'note-offline-1')).toHaveLength(
      1,
    )

    await act(async () => {
      await flushNoteQueue()
    })
    expect(posts()).toHaveLength(1)
  })

  it('keeps an offline delete visible until it syncs', async () => {
    net.rows = [
      {
        id: 'note-server-1',
        sessionId: 's1',
        kind: 'note',
        body: 'keep me visible',
        offsetSeconds: 5,
        inBreak: false,
        subjectLabel: null,
        createdAt: '2026-12-04T10:00:00.000Z',
        editedAt: null,
      },
    ]
    render(React.createElement(SessionNotesList, { locale: 'en' }))
    await screen.findByText('keep me visible')
    net.online = false
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /delete/i }))
    })
    expect(screen.getByText('keep me visible')).toBeTruthy()
    expect(readQueue(localStorage)[0]).toMatchObject({ id: 'note-server-1', pendingDelete: true })

    net.online = true
    await act(async () => {
      await flushNoteQueue()
    })
    expect(net.calls.some((c) => c.method === 'DELETE' && c.url.endsWith('note-server-1'))).toBe(
      true,
    )
    expect(readQueue(localStorage)).toHaveLength(0)
  })
})

describe('two devices editing one note (F8)', () => {
  it('shows the newer text and keeps the older as a conflict copy', async () => {
    // Device B already wrote a newer version to the server.
    net.rows = [
      {
        id: 'note-shared-77',
        sessionId: null,
        kind: 'note',
        body: 'device B, written later',
        offsetSeconds: 3,
        inBreak: false,
        subjectLabel: null,
        createdAt: '2026-12-04T09:00:00.000Z',
        editedAt: '2026-12-04T12:00:00.000Z',
      },
    ]
    // Device A, offline since the morning, still holds its own edit of the same note.
    localStorage.setItem(
      NOTE_QUEUE_KEY,
      JSON.stringify([
        {
          id: 'note-shared-77',
          text: 'device A, written earlier',
          updatedAt: '2026-12-04T10:00:00.000Z',
          pendingDelete: false,
          synced: false,
          kind: 'note',
          offsetSeconds: 3,
          inBreak: false,
          sessionKey: 's1',
          queuedAt: '2026-12-04T10:00:00.000Z',
          baseAt: '2026-12-04T09:00:00.000Z',
        },
      ]),
    )
    await act(async () => {
      await flushNoteQueue()
    })
    const written = posts().map((p) => p.body as { id: string; text: string })
    // The newer text is not overwritten, and the older one is kept under a conflict id.
    expect(written.find((w) => w.id === 'note-shared-77')).toBeUndefined()
    const copy = written.find((w) => w.id.startsWith('note-shared-77-conflict-'))
    expect(copy?.text).toBe('device A, written earlier')
    expect(net.rows.find((r) => r.id === 'note-shared-77')?.body).toBe('device B, written later')
    expect(readQueue(localStorage)).toHaveLength(0)
  })
})

describe('attach to the subject the session started from (F6 panel half)', () => {
  const subject = { kind: 'course', id: 'course-9', label: 'Linear algebra' } as const

  it('offers the attach once, after the note is saved, and sends the one PATCH', async () => {
    const save = vi.fn().mockResolvedValue(undefined)
    render(
      React.createElement(SessionNotePanel, {
        locale: 'en',
        noteId: 'note-attach-1',
        subject,
        onSave: save,
        onClose: () => {},
      }),
    )
    typeNote('rank-nullity')
    await act(async () => {
      fireEvent.blur(screen.getByRole('textbox'))
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' })
    })
    const attach = await screen.findByRole('button', { name: /Attach to|focus\.notes\.attach/ })
    expect(screen.getAllByRole('button', { name: /Attach to|focus\.notes\.attach/ })).toHaveLength(
      1,
    )
    await act(async () => {
      fireEvent.click(attach)
    })
    const patch = net.calls.find((c) => c.method === 'PATCH')
    expect(patch?.url).toBe('/api/session-notes/note-attach-1')
    expect(patch?.body).toEqual({ subject })
    // Attached: the action is gone, so it is never offered twice for one note.
    expect(screen.queryByRole('button', { name: /Attach to|focus\.notes\.attach/ })).toBeNull()
  })

  it('offers nothing when the session did not start from a subject', async () => {
    render(
      React.createElement(SessionNotePanel, {
        locale: 'en',
        noteId: 'note-attach-2',
        onSave: vi.fn().mockResolvedValue(undefined),
        onClose: () => {},
      }),
    )
    typeNote('no subject here')
    expect(screen.queryByRole('button', { name: /Attach to|focus\.notes\.attach/ })).toBeNull()
  })

  it('shows the label as a link, and as plain text once the subject is gone', async () => {
    net.rows = [
      {
        id: 'n-linked',
        sessionId: 's1',
        kind: 'note',
        body: 'linked note',
        offsetSeconds: 1,
        inBreak: false,
        subjectLabel: 'Linear algebra',
        subjectKind: 'course',
        subjectId: 'course-9',
        createdAt: '2026-12-04T10:00:00.000Z',
        editedAt: null,
      },
      {
        id: 'n-orphan',
        sessionId: 's1',
        kind: 'note',
        body: 'orphan note',
        offsetSeconds: 1,
        inBreak: false,
        subjectLabel: 'Old course',
        subjectKind: null,
        subjectId: null,
        createdAt: '2026-12-04T09:00:00.000Z',
        editedAt: null,
      },
    ]
    render(React.createElement(SessionNotesList, { locale: 'en' }))
    const link = await screen.findByRole('link', { name: 'Linear algebra' })
    expect(link.getAttribute('href')).toBe('/courses/course?id=course-9')
    expect(screen.getByText('Old course').closest('a')).toBeNull()
  })
})
