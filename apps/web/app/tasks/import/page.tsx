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

function TaskImportScreen() {
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [preview, setPreview] = useState<PreviewView | null>(null)
  const [batches, setBatches] = useState<BatchView[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const loadBatches = useCallback(async () => {
    try {
      const body = await apiGet<{ batches: BatchView[] }>('/api/tasks/import')
      setBatches(body.batches)
    } catch {
      setNotice('planShare.import.refused')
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
      setNotice(`planShare.import.reason.${(error as { code?: string }).code ?? 'refused'}`)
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

  const currentCsv = React.useRef('')
  const onPreview = (csv: string) => {
    currentCsv.current = csv
    void previewFile(csv)
  }

  return (
    <>
      {notice ? <p className="px-6 pt-4 text-sm opacity-70">{t.t(notice)}</p> : null}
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
    <Suspense fallback={null}>
      <TaskImportScreen />
    </Suspense>
  )
}
