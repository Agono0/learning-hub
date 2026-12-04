'use client'

/**
 * Reading several documents together (spec 18/62, WDW-001 to WDW-006).
 *
 * The screen a reader opens to put two documents side by side: pick a document for each pane, scroll
 * them on their own or linked, swap them, keep the pair, compare two versions of a text, and keep
 * the documents they have open in tabs. Every part of it is per-device state; nothing here has a
 * table or an API behind it, which is what the spec says for all four areas.
 *
 * The surface is a route of its own rather than a mode inside the studio: the studio already carries
 * one document and its tools, and a second document inside it would be a mode the spec does not
 * describe.
 */
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/ui'
import { useStudioSources } from '@/components/reading/studio/use-studio-sources'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { useMultidoc } from '@/components/reading/multidoc/use-multidoc'
import { SplitPanel } from '@/components/reading/multidoc/SplitPanel'
import { TabsPanel } from '@/components/reading/multidoc/TabsPanel'
import { ComparePanel } from '@/components/reading/multidoc/ComparePanel'
import { CopyPanel } from '@/components/reading/multidoc/CopyPanel'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'

import '../reading-lane-catalogs'

export default function ReadingSplitPage() {
  const { t } = useReadingTranslator()
  const { sources } = useStudioSources()
  const doc = useMultidoc(sources.map((source) => source.id))

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4">
      <Link
        href="/reading"
        className="inline-flex min-h-11 items-center gap-1 text-sm text-tertiary"
      >
        <ArrowLeft aria-hidden className="h-4 w-4 rtl:-scale-x-100" />
        {t('l6m.split.back')}
      </Link>
      <ReadingSubNav current="/reading/split" />
      <PageHeader title={t('l6m.split.pageTitle')} subtitle={t('l6m.split.pageSubtitle')} />
      <SplitPanel doc={doc} sources={sources} />
      <div className="grid gap-3 lg:grid-cols-2">
        <TabsPanel doc={doc} sources={sources} />
        <ComparePanel sources={sources} />
        <CopyPanel sources={sources} />
      </div>
    </div>
  )
}
