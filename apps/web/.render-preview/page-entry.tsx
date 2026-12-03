/** Page-level test: mount the route's own default export, not the components. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import BillingSettingsPage from '../app/settings/billing/page'

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'

createRoot(document.getElementById('root') as HTMLElement).render(<BillingSettingsPage />)
