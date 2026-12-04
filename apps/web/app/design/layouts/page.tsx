'use client'

/**
 * Layout designer route (spec 06.01 DSG-001..DSG-008): the page that opens a saved layout and shows
 * its settings, accessibility, checks, preview, history, print plan and safe mode.
 *
 * This is not `/design`. That route edits a design system — the colour and type tokens a page is
 * drawn with. This one edits the layout document itself: which widgets a page carries, what each
 * widget's settings say, and whether the page can be published.
 */
import React, { useEffect, useState } from 'react'
import { LayoutGrid } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { PageHeader } from '@/ui'
import { LayoutDesigner } from '@/components/designer/layout/LayoutDesigner'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../design-lane-catalogs'

export default function LayoutsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [layoutId, setLayoutId] = useState<string | null>(null)

  useEffect(() => {
    setLayoutId(new URLSearchParams(window.location.search).get('id'))
  }, [])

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
