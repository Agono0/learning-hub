/**
 * S4-S34, the rest of the raw-error pattern: a failed load or action says a fixed sentence (or
 * renders LoadFailure with a retry), never the error's own message, which can be a fragment of a
 * server error page. The first test renders the triage route with a failing transport; the table
 * reads each changed file and fails if an error setter or notice is fed from `.message`.
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import TriagePage from '../../app/triage/page'

const RAW = 'RAW-SERVER-FRAGMENT <html>502 upstream</html>'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('triage when the highlights request fails', () => {
  it('renders LoadFailure with a retry and never the raw message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error(RAW)
      }),
    )
    const { container } = render(React.createElement(TriagePage))
    await waitFor(() => expect(screen.getByText(/Couldn't load your highlights\./)).toBeTruthy())
    expect(container.textContent).not.toContain('RAW-SERVER-FRAGMENT')
  })
})

const FILES = [
  'app/triage/page.tsx',
  'app/decks/page.tsx',
  'app/inbox/page.tsx',
  'app/sources/page.tsx',
  'app/ideas/page.tsx',
  'app/leagues/page.tsx',
  'app/context-variability/page.tsx',
  'src/components/tasks/AddTaskBar.tsx',
  'src/components/tasks/TrashView.tsx',
  'src/components/settings/HistoryRetentionSection.tsx',
  'src/components/decks/DeckPresetControls.tsx',
  'src/components/workspace-admin/DangerZonePanel.tsx',
  'src/components/exam-prep/ExamPrepPlanActions.tsx',
  'src/components/exam-prep/ExamPrepWizard.tsx',
  'src/components/marketplace/MarketplaceDetail.tsx',
  'src/components/marketplace/ReportQueuePanel.tsx',
  'src/components/pages/PageWorkspace.tsx',
  'src/components/pages/PrintView.tsx',
  'src/components/pages/designer/PageDesigner.tsx',
  'src/components/pages/AttachmentManager.tsx',
  'src/components/pages/blocks/BlockEditor.tsx',
  'src/components/MaxFocusAllowlistEditor.tsx',
]

describe('error setters never take the error message', () => {
  it.each(FILES)('%s', (file) => {
    const src = readFileSync(resolve(__dirname, '../..', file), 'utf8')
    const offenders = src
      .split('\n')
      .filter((line) => /set\w*Error\(.*(\.message|String\(\w+\))/.test(line))
    expect(offenders).toEqual([])
  })
})
