/**
 * IMPLEMENTATION-STATUS.md:135 (spec 16.55): a destructive control asks first.
 *
 * Removing the learner profile PUTs `learnerProfile: null`, which overwrites the traits in place:
 * the row keeps no history, so nothing can put the old answers back. The case below clicks the
 * button, asserts nothing has been sent, then confirms and asserts the PUT goes out once; the
 * second case cancels and asserts it never does. On a tree without the gate the first assertion of
 * each case fails, because the PUT is already on its way.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const h = vi.hoisted(() => {
  const settings = {
    learnerProfile: {
      archetypeLabel: 'Steady builder',
      traits: {
        chronotype: 'intermediate',
        attentionStyle: 'sustained',
        goalHorizon: 'skill',
        challengeAppetite: 0.6,
        structureNeed: 0.5,
        noveltySeeking: 0.4,
      },
      appliedKnobs: {},
      createdAt: '2026-11-02T09:00:00.000Z',
    },
    aiProvider: 'openai',
    aiModel: null,
    aiBaseUrl: null,
    aiApiKey: null,
    hasApiKey: false,
    aiHeaders: null,
    hasHeaders: false,
    sessionMinutes: 25,
    desiredRetention: 0.9,
    fsrsWeights: null,
    reviewTarget: 20,
    theme: 'system',
    hapticsEnabled: true,
    remindersEnabled: false,
    remindersQuietStart: '22:00',
    remindersQuietEnd: '07:00',
    remindersDailyCap: 3,
    remindersKinds: [],
  }
  return {
    settings,
    apiSend: vi.fn((_url: string, _method?: string, _body?: unknown) =>
      Promise.resolve({ ok: true }),
    ),
  }
})

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    // The page reads its seat first (#7701), and this test is about the owner's page.
    apiGet: (url: string) =>
      Promise.resolve(
        url === '/api/settings'
          ? { settings: h.settings }
          : url === '/api/me'
            ? { isOwner: true }
            : {},
      ),
    apiSend: h.apiSend,
  }
})

// The sections around the learner profile each fetch their own data and mount their
// own widgets. They are not what this test is about, so they render as nothing and the
// profile section mounts on a page with no neighbour left to fail first.
vi.mock('@/components/SemanticIndexPanel', () => ({ SemanticIndexPanel: () => null }))
vi.mock('@/components/PushSettingsPanel', () => ({ PushSettingsPanel: () => null }))
vi.mock('@/components/settings/AddDevicePanel', () => ({ AddDevicePanel: () => null }))
vi.mock('@/components/settings/ShortcutsSection', () => ({ ShortcutsSection: () => null }))
vi.mock('@/components/settings/HotkeysSection', () => ({ HotkeysSection: () => null }))
vi.mock('@/components/settings/DiagnosticsSection', () => ({ DiagnosticsSection: () => null }))
vi.mock('@/components/settings/HistoryRetentionSection', () => ({
  HistoryRetentionSection: () => null,
}))
vi.mock('@/components/settings/PaletteContrastMarks', () => ({ PaletteContrastMarks: () => null }))
vi.mock('@/components/settings/InAppNotices', () => ({ InAppNotices: () => null }))
vi.mock('@/components/settings/SharedSpace', () => ({ SharedSpace: () => null }))
vi.mock('@/components/settings/SoundControls', () => ({ SoundControls: () => null }))
vi.mock('@/components/settings/SettingsSearchBar', () => ({ SettingsSearchBar: () => null }))
vi.mock('@/components/settings/SettingsStateShell', () => ({ SettingsStateShell: () => null }))
vi.mock('@/components/settings/UnsavedChanges', () => ({ UnsavedChanges: () => null }))
vi.mock('@/components/UpdatesSettingsSection', () => ({ UpdatesSettingsSection: () => null }))
vi.mock('@/components/editor-prefs/EditorPrefsSection', () => ({ EditorPrefsSection: () => null }))
vi.mock('@/components/cognitive/SimpleModeGate', () => ({ SimpleModeGate: () => null }))
vi.mock('@/components/DetoxWizard', () => ({ DetoxWizard: () => null }))

import SettingsPage from '../../app/settings/page'

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SettingsPage />
    </QueryClientProvider>,
  )
}

const REMOVE = 'Remove profile'

/** Lets a mutation queued by the click run, so a tree without the gate fails on the request. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50))

beforeEach(() => {
  h.apiSend.mockClear()
})
afterEach(cleanup)

describe('/settings learner profile', () => {
  it('asks before it removes the profile, and removes once on confirm', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: REMOVE }))
    await settle()
    expect(h.apiSend).not.toHaveBeenCalled()

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('Remove your learner profile?')
    expect(dialog.textContent).toContain('The answers you gave are not kept.')
    fireEvent.click(within(dialog).getByRole('button', { name: REMOVE }))

    await waitFor(() => expect(h.apiSend).toHaveBeenCalledTimes(1))
    expect(h.apiSend.mock.calls[0][0]).toBe('/api/settings')
    expect(h.apiSend.mock.calls[0][1]).toBe('PUT')
    expect(h.apiSend.mock.calls[0][2]).toEqual({ learnerProfile: null })
  })

  it('keeps the profile when the question is declined', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: REMOVE }))
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await settle()
    expect(h.apiSend).not.toHaveBeenCalled()
  })
})
