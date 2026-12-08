'use client'

import React from 'react'

/**
 * Universal Ingest Page — turn a lecture transcript, an academic paper, code, or markdown notes
 * into review cards. Preview first, curate and edit cards, then save to any deck.
 */
import { Sparkles } from 'lucide-react'
import { PageHeader } from '@/ui/PageHeader'
import { UniversalIngestStudio } from '@/components/UniversalIngestStudio'
import { ScanToCards } from '@/components/capture/ScanToCards'
import { IntakeHub } from '@/components/capture/intake/IntakeHub'
import { WatchedFolderPanel } from '@/components/capture/intake/WatchedFolderPanel'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useOutboxScope } from '@/lib/outbox-scope'
// The capture-intake lane this page paints; the page's own keys live there with the
// surface they belong to rather than in a catalog of their own.
import '@/components/capture/capture-lane-catalogs'

export default function UniversalIngestPage() {
  // CAP-007: the offline outbox is tagged with the account this page is running under, so a
  // capture queued here never drains under the next account that signs in.
  useOutboxScope()
  const { t, dir } = useAppTranslator()
  return (
    <MotionSurface id="ingest.page" as="div" dir={dir} className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={t('ingest.page.title')}
        subtitle={t('ingest.page.subtitle')}
        icon={<Sparkles className="h-6 w-6 text-indigo-400" />}
      />

      <IntakeHub />

      <WatchedFolderPanel />

      <UniversalIngestStudio />

      <ScanToCards />
    </MotionSurface>
  )
}
