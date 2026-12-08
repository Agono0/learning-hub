/** Browser harness for the billing tax panel that sits on /billing. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BillingTaxPanel } from '@/components/BillingTaxPanel'
import { applyHarnessLocale } from './harness-locale'

applyHarnessLocale()

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="min-h-screen bg-surface text-strong">
    <div className="mx-auto max-w-3xl px-4 py-6">
      <BillingTaxPanel />
    </div>
  </div>,
)
