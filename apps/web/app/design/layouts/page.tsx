'use client'

/**
 * Layout designer route (spec 06.01 DSG-001..DSG-008): the page that opens a saved layout and shows
 * its settings, accessibility, checks, preview, history, print plan and safe mode.
 *
 * This is not `/design`. That route edits a design system — the colour and type tokens a page is
 * drawn with. This one edits the layout document itself: which widgets a page carries, what each
 * widget's settings say, and whether the page can be published.
 */
import React, { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { LayoutGrid } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { PageHeader } from '@/ui'
import { LayoutDesigner } from '@/components/designer/layout/LayoutDesigner'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../design-lane-catalogs'

/** useSearchParams needs a Suspense boundary in the static (Tauri) export and at build time. */
export default function LayoutsPage() {
  return (
    <Suspense fallback={null}>
      <LayoutsPageInner />
    </Suspense>
  )
}

function LayoutsPageInner() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  // Read during render, not in an effect: the designer mounts with its id on the first paint.
  const layoutId = useSearchParams().get('id')

  return (
    <div dir={dir} className="space-y-5">
      <PageHeader
        icon={<LayoutGrid size={24} aria-hidden />}
        title={t('designerPanels.title')}
        subtitle={t('designerPanels.subtitle')}
      />
      <LayoutDesigner layoutId={layoutId} />
    </div>
  )
}
