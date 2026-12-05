'use client'

import { ReliabilityPanel } from '@/components/ReliabilityPanel'

/** /diagnostics/reliability: error budgets, outage rules, nightly runs and targets. */
export default function ReliabilityPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <ReliabilityPanel />
    </div>
  )
}
