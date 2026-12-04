'use client'

/**
 * Reading studio route (spec 18/07 RAX, 18/23 BMK, 18/24 CIT, 18/39 LKP).
 *
 * The screen a reader opens to set up how they read: the shelf, their progress, annotations, citations,
 * the page layout, the words they keep, the display and the voice. Every control acts on the reader's
 * own library, so the route is the entry point that makes those behaviours reachable rather than a
 * preview of components.
 */
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/ui/PageHeader'
import { ReadingStudio } from '@/components/reading/studio/ReadingStudio'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'

import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

export default function ReadingStudioPage() {
  const { t } = useReadingTranslator()
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4">
      <Link
        href="/reading"
        className="inline-flex min-h-11 items-center gap-1 text-sm text-tertiary"
      >
        <ArrowLeft aria-hidden className="h-4 w-4 rtl:-scale-x-100" />
        {t('l6d.studio.back')}
      </Link>
      <ReadingSubNav current="/reading/studio" />
      <PageHeader title={t('l6d.studio.title')} subtitle={t('l6d.studio.description')} />
      <ReadingStudio />
    </div>
  )
}
