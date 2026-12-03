'use client'
import { useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { Markdown } from '@/ui/Markdown'
import { useStoredSetting } from '@/lib/settings-store'
import { pagesRequest, type StoredPageDetail } from '@/lib/pages-api'

export interface SplitPaneProps {
  workspaceId: string
  pageId: string
  onClose: () => void
  onMakePrimary: () => void
}

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; detail: StoredPageDetail }

/**
 * Read-only side pane. Fetches through pagesRequest and renders the body only
 * through <Markdown>. Never holds edits, so it cannot create a second dirty
 * state next to the primary editor. Stacks under the editor on narrow screens.
 */
export function SplitPane({ workspaceId, pageId, onClose, onMakePrimary }: SplitPaneProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  useEffect(() => {
    let live = true
    setLoad({ state: 'loading' })
    pagesRequest<StoredPageDetail>(`pages/${pageId}`, workspaceId).then(
      (detail) => live && setLoad({ state: 'ready', detail }),
      () => live && setLoad({ state: 'error' }),
    )
    return () => {
      live = false
    }
  }, [workspaceId, pageId])
  const title =
    load.state === 'ready'
      ? load.detail.page.title.trim() || t('editor.tabs.untitled')
      : t('editor.tabs.untitled')
  return (
    <aside
      aria-label={t('editor.tabs.splitLabel', { title })}
      className="min-w-0 border-t border-neutral-200 p-3 md:border-s md:border-t-0 dark:border-neutral-800"
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 dir="auto" className="min-w-0 flex-1 truncate text-base font-semibold">
          {title}
        </h2>
        <button type="button" onClick={onMakePrimary} className="min-h-9 px-2 text-sm">
          {t('editor.tabs.makePrimary')}
        </button>
        <button type="button" onClick={onClose} className="min-h-9 px-2 text-sm">
          {t('editor.tabs.closeSplit')}
        </button>
      </div>
      <p className="mb-2 text-xs opacity-70">{t('editor.tabs.readOnlyNote')}</p>
      {load.state === 'loading' ? <p role="status">{t('editor.tabs.loading')}</p> : null}
      {load.state === 'error' ? <p role="alert">{t('editor.tabs.loadError')}</p> : null}
      {load.state === 'ready' ? <Markdown>{load.detail.markdown}</Markdown> : null}
    </aside>
  )
}
