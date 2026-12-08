'use client'

/**
 * "Undo import" for the last deck import (spec 17.70 IRS-002). A single line under the import
 * zone names the last import and offers the undo while the 7-day window is open; the button opens
 * a confirm dialog that states the deck name and card count, says how many cards have review
 * history, and focuses Cancel first (never the destructive choice). With reviewed cards the
 * person chooses "Keep reviewed cards" or "Delete everything"; without them there is one delete.
 *
 * The server decides again at undo time (the deck may have been renamed, edited, or the window may
 * have closed), so every answer it gives has its own message here. Nothing is deleted without the
 * explicit button press.
 */
import { useCallback, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Undo2 } from 'lucide-react'
import type { ImportUndoMode } from '@learning-hub/core/capture/import-undo'
import { IMPORT_UNDO_DAYS } from '@learning-hub/core/capture/import-undo'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { queryKeys } from '@/lib/query-keys'
import {
  LAST_IMPORT_EVENT,
  forgetLastImport,
  readLastImport,
  type LastImport,
} from '@/lib/last-import'
import { Button, Callout, Modal, useToast } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l6-learning-capture'

/** The Cancel button's id: the dialog moves focus here once it has its content. */
const CANCEL_ID = 'import-undo-cancel'

interface Preview {
  deckId: number
  deckName: string
  cardCount: number
  reviewedCount: number
  plan:
    | { allowed: true; choice: 'delete' | 'keep-or-delete' }
    | { allowed: false; reason: 'not-an-import' | 'window-closed' }
}

interface UndoDone {
  ok: true
  removed: number
  kept: number
  deckName: string
}

export function ImportUndoPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { toast } = useToast()
  const qc = useQueryClient()

  const [last, setLast] = useState<LastImport | null>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The remembered import is device-local storage, so it is read after mount and re-read when the
  // page records a new import.
  const refresh = useCallback(() => setLast(readLastImport()), [])
  useEffect(() => {
    refresh()
    window.addEventListener(LAST_IMPORT_EVENT, refresh)
    return () => window.removeEventListener(LAST_IMPORT_EVENT, refresh)
  }, [refresh])

  const preview = useQuery({
    queryKey: ['import-undo-preview', last?.deckId],
    enabled: open && last !== null,
    retry: false,
    queryFn: () => apiGet<Preview>(`/api/import/undo?deckId=${last!.deckId}`),
  })

  // Spec: the dialog focuses Cancel. The modal focuses its close button first, so move focus once
  // the preview has rendered the buttons.
  // The modal's focus trap moves focus to its close button on a later frame, and a fast preview
  // can resolve before that happens, so focus now and once more after the trap has settled.
  useEffect(() => {
    if (!open || !preview.data) return
    const focusCancel = () => document.getElementById(CANCEL_ID)?.focus()
    focusCancel()
    const timer = window.setTimeout(focusCancel, 120)
    return () => window.clearTimeout(timer)
  }, [open, preview.data])

  const undo = useMutation({
    mutationFn: (mode: ImportUndoMode) =>
      apiSend<UndoDone>('/api/import/undo', 'POST', { deckId: last!.deckId, mode }),
    onSuccess: (r) => {
      toast({
        title:
          r.kept > 0
            ? t('l6.importUndo.doneKept', { n: r.removed, k: r.kept })
            : t('l6.importUndo.done', { n: r.removed }),
      })
      forgetLastImport()
      setOpen(false)
      setError(null)
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
    },
    onError: (e) => {
      const msg = e instanceof Error ? e.message : ''
      // The API's own sentences carry the reason; map the two refusals to localized text.
      setError(
        msg.includes('window')
          ? t('l6.importUndo.errClosed', { days: IMPORT_UNDO_DAYS })
          : msg.includes('not an unchanged import')
            ? t('l6.importUndo.errEdited')
            : msg.includes('not found')
              ? t('l6.importUndo.errGone')
              : t('l6.importUndo.errGeneric'),
      )
    },
  })

  if (!last) return null

  const close = () => {
    setOpen(false)
    setError(null)
  }
  const p = preview.data
  const allowed = p?.plan.allowed === true
  const refusal =
    p && !p.plan.allowed
      ? p.plan.reason === 'window-closed'
        ? t('l6.importUndo.errClosed', { days: IMPORT_UNDO_DAYS })
        : t('l6.importUndo.errEdited')
      : null
  // The deck is gone (404): the remembered record is stale, so offer nothing and say so.
  const gone = preview.isError && /not found|404/i.test(preview.error?.message ?? '')

  return (
    <div dir={dir} className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-tertiary">
        {t('l6.importUndo.last', { name: last.deckName, n: last.imported })}
      </span>
      <Button variant="ghost" type="button" onClick={() => setOpen(true)}>
        <Undo2 className="h-4 w-4" aria-hidden /> {t('l6.importUndo.button')}
      </Button>

      <Modal
        open={open}
        onClose={close}
        title={t('l6.importUndo.confirmTitle')}
        role="alertdialog"
        size="sm"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button id={CANCEL_ID} variant="secondary" type="button" onClick={close}>
              {t('l6.importUndo.cancel')}
            </Button>
            {allowed && p.plan.allowed && p.plan.choice === 'delete' && (
              <Button
                variant="danger"
                type="button"
                disabled={undo.isPending}
                onClick={() => undo.mutate('delete-all')}
              >
                {undo.isPending ? t('l6.importUndo.working') : t('l6.importUndo.delete')}
              </Button>
            )}
            {allowed && p.plan.allowed && p.plan.choice === 'keep-or-delete' && (
              <>
                <Button
                  variant="primary"
                  type="button"
                  disabled={undo.isPending}
                  onClick={() => undo.mutate('keep-reviewed')}
                >
                  {t('l6.importUndo.keep')}
                </Button>
                <Button
                  variant="danger"
                  type="button"
                  disabled={undo.isPending}
                  onClick={() => undo.mutate('delete-all')}
                >
                  {t('l6.importUndo.deleteAll')}
                </Button>
              </>
            )}
          </div>
        }
      >
        <div dir={dir} className="space-y-3 text-sm">
          {preview.isLoading && (
            <p role="status" className="text-tertiary">
              {t('l6.importUndo.working')}
            </p>
          )}
          {gone && (
            <Callout tone="warning">
              <span>{t('l6.importUndo.errGone')}</span>{' '}
              <Button
                variant="ghost"
                type="button"
                onClick={() => {
                  forgetLastImport()
                  close()
                }}
              >
                {t('l6.importUndo.cancel')}
              </Button>
            </Callout>
          )}
          {preview.isError && !gone && (
            <Callout tone="danger">
              <span>{t('l6.importUndo.loadError')}</span>{' '}
              <Button variant="ghost" type="button" onClick={() => void preview.refetch()}>
                {t('l6.importUndo.retry')}
              </Button>
            </Callout>
          )}
          {p && (
            <>
              <p>{t('l6.importUndo.confirm', { name: p.deckName, n: p.cardCount })}</p>
              {allowed && p.reviewedCount > 0 && (
                <>
                  <p>{t('l6.importUndo.reviewed', { r: p.reviewedCount })}</p>
                  <p className="text-tertiary">{t('l6.importUndo.keepHint')}</p>
                </>
              )}
              {refusal && <Callout tone="warning">{refusal}</Callout>}
            </>
          )}
          {error && (
            <p dir="auto" role="alert" className="text-danger-text">
              {error}
            </p>
          )}
        </div>
      </Modal>
    </div>
  )
}
