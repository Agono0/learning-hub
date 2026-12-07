'use client'

/**
 * Deleted reading sources (section 5 slice S5-RV5j). Lists what is inside its 30 days, restores a
 * source with its highlights and book rows, or deletes one for good. Every refusal is named.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui'
import { useReadingTranslator } from '@/components/reading/reading-locale'

interface TrashSource {
  id: number
  sourceId: number
  title: string
  kind: string
  highlightCount: number
  deletedAt: string
  expiresAt: string
}

export function SourceTrashPanel({
  className,
  onRestored,
}: {
  className?: string
  onRestored?: () => void
}) {
  const { t } = useReadingTranslator()
  const [rows, setRows] = useState<TrashSource[]>([])
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ sources?: TrashSource[] }>('/api/reading/trash')
      // A response without the list blanks the panel instead of taking the page to the error
      // boundary. This panel renders on every reading page, so one unexpected shape must not cost
      // the reader the page: #3359 traced that crash to a stub answering {} where the route
      // answers { sources }.
      setRows(res.sources ?? [])
      setFailed(false)
    } catch {
      // "No deleted sources" is a claim about the trash. A read that failed cannot make it.
      setRows([])
      setFailed(true)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const restore = async (row: TrashSource) => {
    setBusy(true)
    try {
      await apiSend('/api/reading/trash', 'POST', { restoreTrashId: row.id })
      setNote(t('l6.sourceTrash.restored', { title: row.title }))
      onRestored?.()
    } catch (error) {
      // The route names the refusal; this screen chooses the sentence. Matching the route's English
      // instead would mean a reworded sentence silently changes what the person reads.
      const code = error instanceof HubApiError ? error.code : undefined
      setNote(
        code === 'duplicate'
          ? t('l6.sourceTrash.restoreDuplicate')
          : code === 'restore_window_closed' || code === 'expired'
            ? t('l6.sourceTrash.restoreExpired')
            : t('l6.sourceTrash.restoreFail'),
      )
    } finally {
      setBusy(false)
      void load()
    }
  }

  const purge = async (row: TrashSource) => {
    setBusy(true)
    try {
      await apiSend(`/api/reading/trash?id=${row.id}`, 'DELETE')
      setNote(t('l6.sourceTrash.purged', { title: row.title }))
    } catch {
      setNote(t('l6.sourceTrash.purgeFail'))
    } finally {
      setBusy(false)
      void load()
    }
  }

  // A row whose dates did not come back must not take the page down with it: the list still shows
  // the title and the count, and the sentence simply has no dates in it.
  const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '')
  return (
    <section className={className} aria-labelledby="source-trash-title" data-source-trash>
      <h3 id="source-trash-title" className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        {t('l6.sourceTrash.title')}
      </h3>
      {failed ? (
        <p className="text-xs text-danger-text" role="alert">
          {t('l18.inbox.error')}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-tertiary">{t('l6.sourceTrash.empty')}</p>
      ) : (
        <ul className="space-y-2 text-xs">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-2">
              <span>
                {t('l6.sourceTrash.row', {
                  title: row.title,
                  count: row.highlightCount ?? 0,
                  deleted: day(row.deletedAt),
                  until: day(row.expiresAt),
                })}
              </span>
              <span className="flex gap-1">
                <Button
                  variant="ghost"
                  className="text-xs"
                  disabled={busy}
                  onClick={() => void restore(row)}
                >
                  {t('l6.sourceTrash.restore')}
                </Button>
                <Button
                  variant="ghost"
                  className="text-xs text-danger-text"
                  disabled={busy}
                  onClick={() => void purge(row)}
                >
                  {t('l6.sourceTrash.purge')}
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <p className="mt-2 text-xs text-tertiary" data-source-trash-note>
          {note}
        </p>
      )}
    </section>
  )
}
