/** Browser harness for the billing tax panel that sits on /billing. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BillingTaxPanel } from '@/components/BillingTaxPanel'

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="min-h-screen bg-surface text-strong">
    <div className="mx-auto max-w-3xl px-4 py-6">
      <BillingTaxPanel />
    </div>
  </div>,
)
