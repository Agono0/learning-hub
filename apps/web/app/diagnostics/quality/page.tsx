'use client'

import { QualityChecksPanel } from '@/components/QualityChecksPanel'

/** /diagnostics/quality: accessibility and localisation checks, run on what the person can see. */
export default function QualityChecksPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <QualityChecksPanel />
    </div>
  )
}
