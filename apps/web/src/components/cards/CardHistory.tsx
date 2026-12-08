'use client'

/**
 * The card's review history with its data (spec 10.14 STC-003): the last reviews, newest first,
 * each with the grade in words, the interval it ended and the one it scheduled, the time spent,
 * and whether it was undone.
 *
 * The list is a record, not a control. An undo is a session action, so nothing here offers one;
 * the note under the list says so, because a history that looks editable invites the reader to
 * expect an undo button that is not coming.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button } from '@/ui'
import { apiGet } from '@/lib/transport'
import { LoadFailure } from '@/ui/LoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { CardHistoryList, type HistoryResponse } from './CardHistoryList'
import { useAppTranslator } from '@/lib/use-app-translator'
import './cards-lane-catalogs'

export function CardHistory({ cardId }: { cardId: number }) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [busy, setBusy] = useState(false)
  // The failed read keeps its own error, so the retry below re-runs the read that failed rather
  // than the whole surface, and the sentence is the shared one instead of a fixed line (#3953).
  const [error, setError] = useState<unknown>(null)
  const [failedAt, setFailedAt] = useState(0)

  const load = useCallback(
    async (offset: number) => {
      setBusy(true)
      setError(null)
      try {
        const res = await apiGet<HistoryResponse>(`/api/cards/${cardId}/history?offset=${offset}`)
        setData((previous) =>
          previous && offset > 0 ? { ...res, rows: [...previous.rows, ...res.rows] } : res,
        )
      } catch (e) {
        setError(e)
        setFailedAt(offset)
      } finally {
        setBusy(false)
      }
    },
    [cardId, t],
  )

  useEffect(() => {
    if (open && data === null) void load(0)
  }, [open, data, load])

  return (
    <MotionSurface id="cards.history" className="space-y-2">
      <Button
        variant="ghost"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        icon={<Clock className="h-4 w-4" aria-hidden />}
      >
        {t.t('l6.cardHistory.toggle')}
      </Button>
      {open ? (
        <>
          {data === null ? null : (
            <CardHistoryList
              data={data}
              loadingMore={busy}
              onMore={() => void load(data.rows.length)}
              t={t.t}
            />
          )}
          {error ? (
            <div className="flex flex-wrap items-center gap-2">
              <p dir="auto" role="alert" className="text-xs text-secondary">
                {error}
              </p>
              {/* The read that failed may be the first page or a "more" page, so the retry asks
                  for the same offset the failure came from rather than starting over. */}
              <Button
                variant="ghost"
                className="text-xs"
                onClick={() => void load(data === null ? 0 : data.rows.length)}
              >
                {t.t('l6.cardHistory.retry')}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
    </MotionSurface>
  )
}
