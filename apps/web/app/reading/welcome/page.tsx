'use client'

/**
 * /reading/welcome: the first reading experience (spec 18/49). A sample to mark up, hints, defaults,
 * three ways to add a first file, an accessibility screen and a replayable tour.
 */
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/ui/PageHeader'
import { ReadingWelcome } from '@/components/reading/ReadingWelcome'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

export default function ReadingWelcomePage() {
  const { t } = useReadingTranslator()
  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <Link
        href="/reading"
        className="inline-flex min-h-11 items-center gap-1 text-sm text-tertiary"
      >
        <ArrowLeft aria-hidden className="h-4 w-4 rtl:rotate-180" />
        {t('wlc.back')}
      </Link>
      <PageHeader title={t('wlc.title')} subtitle={t('wlc.description')} />
      <ReadingWelcome />
    </main>
  )
}
