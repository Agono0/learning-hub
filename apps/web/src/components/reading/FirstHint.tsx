'use client'

/**
 * One first-use hint (spec 18/49 WLC-002). It appears once for its control, can be dismissed, and can
 * be turned off for good. It is a polite live region, so a screen reader hears it without losing its
 * place, and it renders nothing in exam mode or once seen.
 */
import React from 'react'
import { hintFor, type HintId, type HintState } from '@learning-hub/core/firstread/hints'
import './reading-lane-catalogs'

export function FirstHint({
  id,
  state,
  examMode = false,
  onDismiss,
  onNever,
  t,
}: {
  id: HintId
  state: HintState
  examMode?: boolean
  onDismiss: (id: HintId) => void
  onNever: () => void
  t: (key: string) => string
}) {
  if (hintFor(state, id, examMode) === null) return null
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid={`hint-${id}`}
      className="mt-1 flex flex-wrap items-center gap-2 rounded-lg bg-ac-text/5 px-3 py-1 text-xs"
    >
      <span>{t(`wlc.hint.${id}`)}</span>
      <button type="button" className="min-h-11 px-2 underline" onClick={() => onDismiss(id)}>
        {t('wlc.hint.dismiss')}
      </button>
      <button type="button" className="min-h-11 px-2 underline" onClick={onNever}>
        {t('wlc.hint.never')}
      </button>
    </div>
  )
}
