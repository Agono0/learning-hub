/**
 * An access refusal says what the server said (#3946).
 *
 * The panel used to throw the refusal away and say "That decision did not save." while the server
 * knew exactly why. Three cases: the sentence with the number the server sent, the plain line when
 * no detail came back, and the plain line when a key with a placeholder arrives without its value -
 * that last one is the guard that keeps `{max}` off the screen.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AccessRequestPanel } from '@/components/pages/AccessRequestPanel'
import { en as pagesGraph } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'

const h = vi.hoisted(() => ({ failure: null as unknown }))

const ROW = {
  id: 'r1',
  pageId: 'p1',
  userId: 'u1',
  level: 'comment' as const,
  note: 'I need the meeting notes.',
  state: 'open' as const,
  createdAt: 1_760_000_000_000,
  decidedBy: null,
  decidedAt: null,
}

vi.mock('@/lib/pages-api', () => ({
  pagesRequest: async (path: string) => {
    if (path.endsWith('/decide')) throw h.failure
    return { requests: [ROW] }
  },
}))

/** The panel's own words, plus the refusal, interpolated the way the app's translator does it. */
const CATALOG: Record<string, string> = {
  'access.panel.title': pagesGraph['access.panel.title']!,
  'access.panel.loading': pagesGraph['access.panel.loading']!,
  'access.panel.empty': pagesGraph['access.panel.empty']!,
  'access.panel.failed': pagesGraph['access.panel.failed']!,
  'access.panel.action-failed': pagesGraph['access.panel.action-failed']!,
  'access.panel.approve': 'Approve',
  'access.panel.deny': 'Deny',
  'access.panel.note': pagesGraph['access.panel.note']!,
  'access.request.note-too-long': pagesGraph['access.request.note-too-long']!,
}

const ACTION_FAILED = pagesGraph['access.panel.action-failed']!
const NOTE_TOO_LONG = (max: number) =>
  pagesGraph['access.request.note-too-long']!.replace('{max}', String(max))

const t = (key: string, params?: Record<string, string | number>) => {
  const text = CATALOG[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.split(`{${name}}`).join(String(value)),
    text,
  )
}

const decide = async () => {
  render(<AccessRequestPanel workspaceId="w1" pageId="p1" t={t} />)
  const approve = await screen.findByText('Approve')
  await act(async () => {
    fireEvent.click(approve)
  })
}

afterEach(() => {
  cleanup()
  h.failure = null
})

describe('an access refusal on screen', () => {
  it('draws the sentence with the number the server sent', async () => {
    h.failure = Object.assign(new Error('Conflict'), {
      detail: { messageId: 'access.request.note-too-long', params: { max: 300 } },
    })
    await decide()
    await waitFor(() => {
      expect(screen.getByText(NOTE_TOO_LONG(300))).toBeTruthy()
    })
  })

  it('keeps the plain line when the refusal carries no detail', async () => {
    h.failure = new Error('Conflict')
    await decide()
    await waitFor(() => {
      expect(screen.getByText(ACTION_FAILED)).toBeTruthy()
    })
  })

  it('keeps the plain line rather than print a placeholder with no value behind it', async () => {
    h.failure = Object.assign(new Error('Conflict'), {
      detail: { messageId: 'access.request.note-too-long' },
    })
    await decide()
    await waitFor(() => {
      expect(screen.getByText(ACTION_FAILED)).toBeTruthy()
    })
    expect(screen.queryByText(/\{max\}/)).toBeNull()
  })
})
