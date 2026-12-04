'use client'

/**
 * /reading/pen: pen settings (spec 18/32 PEN-001). Opens the sheet that sets the pressure curve,
 * tilt, hand, smoothing, hover and finger width for this device, with a pad to test them.
 */
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/ui/PageHeader'
import { PenSettings } from '@/components/reading/PenSettings'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

export default function ReadingPenPage() {
  const { t } = useReadingTranslator()
  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <Link
        href="/reading"
        className="inline-flex min-h-11 items-center gap-1 text-sm text-tertiary"
      >
        <ArrowLeft aria-hidden className="h-4 w-4 rtl:rotate-180" />
        {t('pen.back')}
      </Link>
      <PageHeader title={t('pen.title')} subtitle={t('pen.description')} />
      <PenSettings />
    </main>
  )
}
