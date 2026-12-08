/** Page-level test: mount the route's own default export, not the components. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import BillingSettingsPage from '../app/settings/billing/page'
import { applyHarnessLocale } from './harness-locale'

applyHarnessLocale()

// The route this entry stands in for, so the shell highlights Billing (#8002).
setHarnessPathname('/settings/billing')

createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <BillingSettingsPage />
  </LayoutTree>,
)
