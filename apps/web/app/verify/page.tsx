'use client'

import React, { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Skeleton } from '@/ui'

/** Check a certificate code without an account (LMS-133). Public: it shows no learner data. */
import { CertificateVerify } from '@/components/CertificateVerify'
import { useStoredSetting } from '@/lib/settings-store'

function VerifyFromParams() {
  const params = useSearchParams()
  const locale = useStoredSetting<string>('language.locale')
  return (
    <div className="mx-auto max-w-3xl p-4">
      <CertificateVerify locale={locale} initialCode={params.get('code') ?? ''} />
    </div>
  )
}

/** Search parameters stay below Suspense so static route rendering remains valid. */
export default function VerifyPage() {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-40" />}>
      <VerifyFromParams />
    </Suspense>
  )
}
