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
import { Button, Callout, Skeleton } from '@/ui'

function TaskImportScreen() {
  const search = useSearchParams()
  const storedLocale = useStoredSetting<string>('language.locale')
  const queryLang = search.get('lang')
  // The query parameter wins when it names a language; otherwise the reader's stored locale decides,
  // so this page cannot render in English while the rest of the app is in Arabic.
  const lang =
    queryLang === 'ar' || queryLang === 'en' ? queryLang : storedLocale === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [preview, setPreview] = useState<PreviewView | null>(null)
  const [batches, setBatches] = useState<BatchView[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  // A failed read of the batch list is a different thing from a refused import: it gets its own line
  // and a retry, instead of the refusal sentence with nothing to press.
  const [loadFailed, setLoadFailed] = useState(false)
  // The file text the last preview was made from; declared here so `commit` never reads a binding
  // that is initialised later in the component body.
  const currentCsv = React.useRef('')

  const loadBatches = useCallback(async () => {
    try {
      const body = await apiGet<{ batches: BatchView[] }>('/api/tasks/import')
      setBatches(body.batches)
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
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
      const code = (error as { code?: string }).code
      if (code === 'counts-not-confirmed') {
        // The file no longer matches what was shown. Drop the stale preview so the person previews
        // the file again; retrying the same commit would only be refused again.
        setPreview(null)
        setNotice('planShare.import.previewAgain')
      } else {
        setNotice(`planShare.import.reason.${code ?? 'refused'}`)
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
      {loadFailed ? (
        <div className="px-6 pt-4">
          <Callout tone="danger">
            <span>{t.t('planShare.import.loadFailed')}</span>{' '}
            <Button variant="secondary" onClick={() => void loadBatches()}>
              {t.t('planShare.import.retry')}
            </Button>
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
