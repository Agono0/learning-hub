'use client'

/**
 * Reading lists (spec 18/50 RLE-001 to RLE-007).
 *
 * The screen a reader opens to keep lists: create one, order it by hand, write a line about each
 * document, give a reading a due day, see what to read next, save a view and export the list. Every
 * list is local to this device, which is what the spec says a list is.
 */
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/ui/PageHeader'
import { ListsPanel } from '@/components/reading/lists/ListsPanel'
import { NextUpPanel } from '@/components/reading/lists/NextUpPanel'
import { ListViewsPanel } from '@/components/reading/lists/ListViewsPanel'
import { ListExportPanel } from '@/components/reading/lists/ListExportPanel'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'

import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

export default function ReadingListsPage() {
  const { t } = useReadingTranslator()
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4">
      <Link
        href="/reading"
        className="inline-flex min-h-11 items-center gap-1 text-sm text-tertiary"
      >
        <ArrowLeft aria-hidden className="h-4 w-4 rtl:-scale-x-100" />
        {t('l6u.lists.back')}
      </Link>
      <ReadingSubNav current="/reading/lists" />
      <PageHeader title={t('l6u.lists.pageTitle')} subtitle={t('l6u.lists.pageSubtitle')} />
      <div className="grid gap-3 lg:grid-cols-2">
        <ListsPanel />
        <NextUpPanel />
        <ListViewsPanel />
        <ListExportPanel />
      </div>
    </div>
  )
}
