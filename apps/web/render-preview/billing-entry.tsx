/** Browser harness for /settings/billing, whose sections are the BillingSettings screen. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BillingSettings } from '@/components/BillingSettings'
import { applyHarnessLocale } from './harness-locale'

applyHarnessLocale()

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="min-h-screen bg-surface text-strong">
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Billing</h1>
    </div>
    <BillingSettings />
  </div>,
)
