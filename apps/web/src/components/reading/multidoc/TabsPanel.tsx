'use client'

/**
 * Tabs for open documents (spec 18/62, WDW-005).
 *
 * A tab is a document the reader has open, and there are at most ten: at the limit the oldest makes
 * room, because refusing the document just asked for is the wrong answer. Restore on launch drops a
 * document that has since been deleted instead of opening an error, and the tab list says how many
 * were dropped.
 */
import React from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button, Panel, SelectField } from '@/ui'
import { TAB_LIMIT } from '@learning-hub/core/multidoc'
import type { StudioSource } from '@/components/reading/studio/use-studio-sources'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import type { MultidocApi } from './use-multidoc'
import '../reading-lane-catalogs'

export function TabsPanel({
  doc,
  sources,
  className,
}: {
  doc: MultidocApi
  sources: StudioSource[]
  className?: string
}) {
  const { t } = useReadingTranslator()

  return (
    <Panel className={className} title={t('l6m.tabs.title')} data-testid="tabs-panel">
      <p className="text-xs text-tertiary">{t('l6m.tabs.intro', { limit: TAB_LIMIT })}</p>
      <SelectField
        label={t('l6m.tabs.open')}
        value=""
        onChange={(event) => {
          const source = sources.find((item) => item.id === event.target.value)
          if (source) doc.openInTab({ documentId: source.id, title: source.title })
        }}
        className="w-full"
      >
        <option value="">{t('l6m.tabs.pick')}</option>
        {sources.map((source) => (
          <option key={source.id} value={source.id}>
            {source.title}
          </option>
        ))}
      </SelectField>

      {doc.tabs.tabs.length === 0 ? (
        <p className="text-sm text-tertiary">{t('l6m.tabs.empty')}</p>
      ) : (
        <ul className="space-y-1" role="tablist" aria-label={t('l6m.tabs.title')}>
          {doc.tabs.tabs.map((tab, index) => (
            <li
              key={tab.documentId}
              role="tab"
              aria-selected={doc.tabs.activeId === tab.documentId}
              tabIndex={doc.tabs.activeId === tab.documentId ? 0 : -1}
              className={`grid gap-1 rounded-lg border px-2 py-1.5 text-sm ${
                doc.tabs.activeId === tab.documentId
                  ? 'border-(--ac-strong)'
                  : 'border-neutral-200 dark:border-(--hub-border)'
              }`}
            >
              <span dir="auto" className="truncate">
                {tab.title}
              </span>
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={t('l6m.tabs.moveLeft')}
                  disabled={index === 0}
                  onClick={() => doc.moveTab(tab.documentId, index - 1)}
                >
                  <ArrowLeft className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={t('l6m.tabs.moveRight')}
                  disabled={index === doc.tabs.tabs.length - 1}
                  onClick={() => doc.moveTab(tab.documentId, index + 1)}
                >
                  <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => doc.closeTabById(tab.documentId)}>
                  {t('l6m.tabs.close')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => doc.closeOthers(tab.documentId)}>
                  {t('l6m.tabs.closeOthers')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
