/** S6-AG harness entry: mounts one screen chosen by ?screen=, with mocked transport. Locale and theme come from the query. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { makeMock } from './mock-data'
import { OperatorConsole } from '../../src/components/OperatorConsole'
import { InviteAcceptance } from '../../src/components/InviteAcceptance'
import PrintPage from '../../app/print/page'
import AccessibilitySettingsPage from '../../app/settings/accessibility/page'
import InboxPage from '../../app/inbox/page'

const q = new URLSearchParams(window.location.search)
const screen = q.get('screen') ?? 'operator'
const refuse = screen === 'invite-terms'
;(globalThis as unknown as { __mock: unknown }).__mock = makeMock(refuse)

// The Arabic catalog loads on demand in the app (api.ts); the harness registers it up front.
registerCatalog('ar', arabicCatalog)

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
function Screen() {
  switch (screen) {
    case 'invite':
    case 'invite-terms':
      return <InviteAcceptance token="tok" />
    case 'print':
      return <PrintPage />
    case 'a11y':
      return <AccessibilitySettingsPage />
    case 'inbox':
      return <InboxPage />
    default:
      return <OperatorConsole />
  }
}
createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <Screen />
  </QueryClientProvider>,
)
