/** Browser harness for the five lane-B billing sections of /settings/billing. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BillingOwnerSections } from '@/components/billing/BillingOwnerSections'

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="min-h-screen bg-surface text-strong">
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Billing</h1>
    </div>
    <BillingOwnerSections />
  </div>,
)
