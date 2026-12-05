'use client'

import React from 'react'

/** Check a certificate code without an account (LMS-133). Public: it shows no learner data. */
import { CertificateVerify } from '@/components/CertificateVerify'
import { useStoredSetting } from '@/lib/settings-store'

export default function VerifyPage() {
  const locale = useStoredSetting<string>('language.locale')
  return (
    <div className="mx-auto max-w-3xl p-4">
      <CertificateVerify locale={locale} />
    </div>
  )
}
