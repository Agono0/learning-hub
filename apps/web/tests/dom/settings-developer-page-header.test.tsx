/**
 * `/settings/developer` had no page heading: the page rendered its panels directly under the
 * shell, so the document had no h1 and a screen reader user met the first panel with no statement
 * of what page they were on. Every other settings page starts with PageHeader.
 *
 * What this proves: the page renders a level-one heading with the route's title, above the panels.
 * What it does not prove: any styling.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@/components/settings/InboundEndpointsPanel', () => ({
  InboundEndpointsPanel: () => <div data-testid="inbound" />,
}))
vi.mock('@/components/SyncDiagnosticsPanel', () => ({ SyncDiagnosticsPanel: () => null }))
vi.mock('@/components/settings/WebhookSubscriptionsPanel', () => ({
  WebhookSubscriptionsPanel: () => null,
}))
vi.mock('@/components/pages/LinkIndexDiagnosticsSection', () => ({
  LinkIndexDiagnosticsSection: () => null,
}))
vi.mock('@/components/diagnostics/DeveloperToolLinks', () => ({ DeveloperToolLinks: () => null }))

import DeveloperSettingsPage from '../../app/settings/developer/page'

describe('/settings/developer', () => {
  it('starts with a page heading', () => {
    render(<DeveloperSettingsPage />)
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.textContent).toBe('Developer')
    // The heading comes before the first panel, not after it.
    const inbound = screen.getByTestId('inbound')
    expect(heading.compareDocumentPosition(inbound) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
