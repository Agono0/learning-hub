'use client'

import React, { Suspense } from 'react'

/** One question bank, edited with its reach stated before each save (LMS-210). */
import Link from 'next/link'
import { Library } from 'lucide-react'
import { QuestionBankEditor } from '@/components/QuestionBankEditor'
import { useIdParam } from '@/lib/use-id-param'
import { useStoredSetting } from '@/lib/settings-store'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

function Bank() {
  const id = useIdParam()
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/courses/banks" className="text-sm text-tertiary hover:underline">
        {t.t('l9.bank.listTitle')}
      </Link>
      <PageHeader
        title={t.t('l9.bank.title')}
        icon={<Library className="h-6 w-6 text-status-info-text" />}
      />
      <QuestionBankEditor bankId={id} locale={locale} />
    </div>
  )
}

/** `useSearchParams` needs a Suspense boundary in the native static export. */
export default function BankPage() {
  return (
    <Suspense fallback={null}>
      <Bank />
    </Suspense>
  )
}
