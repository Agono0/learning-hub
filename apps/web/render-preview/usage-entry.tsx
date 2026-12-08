/** Browser harness for the /billing usage section (B6): the rows, the warning, the automation meter. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BillingUsageSection } from '@/components/billing/BillingUsageSection'
import { applyHarnessLocale } from './harness-locale'

applyHarnessLocale()

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="min-h-screen bg-surface text-strong">
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Billing</h1>
      <BillingUsageSection workspaceId="ws-1" />
    </div>
  </div>,
)
