'use client'

/**
 * Importing a task list from a file (19.08): preview, commit with the counts that were shown, undo.
 *
 * Nothing is written until the commit, and the commit sends back the counts the preview displayed so
 * the route can refuse a confirm that no longer matches what the person saw.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import {
  PlanImportPanel,
  type BatchView,
  type PreviewView,
} from '@/components/plan-sharing/PlanImportPanel'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, PageHeader, Skeleton } from '@/ui'

function TaskImportScreen() {
  const search = useSearchParams()
  const storedLocale = useStoredSetting<string>('language.locale')
  const queryLang = search.get('lang')
  // The query parameter wins when it names a language; otherwise the reader's stored locale decides,
  // so this page cannot render in English while the rest of the app is in Arabic.
  const lang = queryLang === 'ar' || queryLang === 'en' ? queryLang : storedLocale === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [preview, setPreview] = useState<PreviewView | null>(null)
  const [batches, setBatches] = useState<BatchView[]>([])
  // A failed read of the past imports is its own state: it is not a refused import, and it is the one
  // failure on this page the reader can retry without touching the file.
  const [batchesError, setBatchesError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  // The file text the last preview was made from; declared here so `commit` never reads a binding
  // that is initialised later in the component body.
  const currentCsv = React.useRef('')

  const loadBatches = useCallback(async () => {
    try {
      const body = await apiGet<{ batches: BatchView[] }>('/api/tasks/import')
      setBatches(body.batches)
      setBatchesError(false)
    } catch {
      setBatchesError(true)
    }
  }, [])

  useEffect(() => {
    void loadBatches()
  }, [loadBatches])

  const previewFile = async (csv: string) => {
    setBusy(true)
    setNotice(null)
    try {
      const body = await apiSend<{ preview: PreviewView }>('/api/tasks/import', 'POST', { csv })
      setPreview(body.preview)
    } catch (error) {
      setNotice(`planShare.import.reason.${(error as { code?: string }).code ?? 'refused'}`)
      setPreview(null)
    }
    setBusy(false)
  }

  const commit = async () => {
    if (!preview) return
    setBusy(true)
    try {
      await apiSend('/api/tasks/import/commit', 'POST', {
        csv: currentCsv.current,
        counts: preview.counts,
      })
      setNotice('planShare.import.committed')
      setPreview(null)
      await loadBatches()
    } catch (error) {
      const code = (error as { code?: string }).code ?? 'refused'
      setNotice(`planShare.import.reason.${code}`)
      // The server refuses a commit whose counts no longer match what the preview showed. Without a
      // fresh preview the reader has no way back: pressing Import again sends the same stale counts.
      // Re-running the preview here makes the counts on screen the current ones, so the next press is
      // one the server will accept.
      if (code === 'counts-not-confirmed') {
        try {
          const body = await apiSend<{ preview: PreviewView }>('/api/tasks/import', 'POST', {
            csv: currentCsv.current,
          })
          setPreview(body.preview)
        } catch {
          setPreview(null)
        }
      }
    }
    setBusy(false)
  }

  const undo = async (batchId: string) => {
    setBusy(true)
    try {
      await apiSend(`/api/tasks/import/${batchId}/undo`, 'POST', {})
      await loadBatches()
    } catch {
      setNotice('planShare.import.refused')
    }
    setBusy(false)
  }

  const onPreview = (csv: string) => {
    currentCsv.current = csv
    void previewFile(csv)
  }

  return (
    <>
      <div className="px-6 pt-4">
        <PageHeader
          title={t.t('s4l.tasks-import.title')}
          subtitle={t.t('s4l.tasks-import.subtitle')}
        />
      </div>
      {batchesError ? (
        <div className="px-6 pt-4">
          <Callout tone="danger">
            <span className="flex flex-wrap items-center gap-3">
              <span>{t.t('s4l.tasks-import.readFailed')}</span>
              <Button variant="ghost" size="sm" onClick={() => void loadBatches()}>
                {t.t('s4l.tasks-import.retry')}
              </Button>
            </span>
          </Callout>
        </div>
      ) : null}
      {notice ? (
        <div className="px-6 pt-4">
          <Callout tone={notice === 'planShare.import.committed' ? 'success' : 'danger'}>
            {t.t(notice)}
          </Callout>
        </div>
      ) : null}
      <PlanImportPanel
        keyPrefix="s4l.tasks-import"
        showHeader={false}
        preview={preview}
        batches={batches}
        busy={busy}
        lang={lang}
        onPreview={onPreview}
        onCommit={() => void commit()}
        onUndo={(id) => void undo(id)}
        t={t}
      />
    </>
  )
}

export default function TaskImportPage() {
  return (
    <Suspense
      fallback={
        <div className="px-6 pt-4" aria-busy="true">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="mt-3 h-40 w-full rounded-xl" />
        </div>
      }
    >
      <TaskImportScreen />
    </Suspense>
  )
}
