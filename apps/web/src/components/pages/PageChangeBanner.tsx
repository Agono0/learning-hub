'use client'
import React, { useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import type { ChangeDigest } from '@learning-hub/core/pages/change-digest'
import type { Translate } from './SuggestionPanel'

/**
 * The "since you last viewed" banner (spec 04.39 PGS-500 and PGS-503).
 *
 * Two jobs, in this order. It reads what changed on the page since this person last looked, and it
 * records the view itself: a page counts as viewed only after three seconds on screen (the rule is
 * `countsAsView` in `change-summary`, "more than three seconds"), so opening a page and leaving at
 * once never erases the changes it was about to show. The sentence comes from the stored counts, not from this component.
 */
export interface PageChangePayload {
  pageId: string
  lastViewedAt: number | null
  dismissedAt: number | null
  digest: ChangeDigest
}

/** A moment past the three seconds the rule names, because the rule is "more than". */
const VIEW_BASELINE_MS = 3000

export function PageChangeBanner({
  workspaceId,
  pageId,
  locale,
  arabicIndicDigits = false,
  onOpenHistory,
  t,
}: {
  workspaceId: string
  pageId: string
  locale: string
  arabicIndicDigits?: boolean
  onOpenHistory?: () => void
  t: Translate
}) {
  const [payload, setPayload] = useState<PageChangePayload | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setPayload(null)
    setFailed(false)
    if (!workspaceId || !pageId) return
    void apiGet<PageChangePayload>(`/api/pages/${encodeURIComponent(pageId)}/changes`, {
      workspaceId,
      locale: locale === 'ar' ? 'ar' : 'en',
      arabicIndicDigits: arabicIndicDigits ? '1' : '0',
    })
      .then((next) => {
        if (!cancelled) setPayload(next)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, pageId, locale, arabicIndicDigits])

  // The view baseline, once the digest for this view has been read. A failed read still records the
  // view: the person did look at the page, and the next visit should not report it as missed.
  useEffect(() => {
    if (!workspaceId || !pageId) return
    if (payload === null && !failed) return
    const timer = setTimeout(() => {
      void apiSend(`/api/pages/${encodeURIComponent(pageId)}/seen`, 'POST', {}).catch(() => {})
    }, VIEW_BASELINE_MS + 1)
    return () => clearTimeout(timer)
  }, [workspaceId, pageId, payload, failed])

  if (payload === null || !payload.digest.decision.show) return null

  const { digest } = payload
  const sentence = digest.summary || t('s6d.change.unknownCount')

  async function dismiss() {
    setPayload(null)
    try {
      await apiSend(`/api/pages/${encodeURIComponent(pageId)}/changes`, 'POST', {
        action: 'dismiss',
      })
    } catch {
      // A dismissal that could not be stored shows again next time; nothing else depends on it.
    }
  }

  return (
    <section
      data-testid="page-change-banner"
      role="status"
      aria-live="polite"
      className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-50/70 px-3 py-2 text-sm text-status-warning-text dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
    >
      <span className="font-medium">{t('s6d.change.title')}</span>
      <span data-testid="page-change-sentence" className="min-w-0 flex-1">
        {sentence}
      </span>
      {digest.uncountedVersions > 0 && (
        <span className="text-xs opacity-80">{t('s6d.change.floor')}</span>
      )}
      {onOpenHistory && (
        <button
          type="button"
          className="min-h-9 rounded-lg border border-amber-400/70 px-3 text-xs"
          onClick={onOpenHistory}
        >
          {t('s6d.change.view')}
        </button>
      )}
      <button
        type="button"
        className="min-h-9 rounded-lg px-3 text-xs underline"
        onClick={() => void dismiss()}
      >
        {t('s6d.change.dismiss')}
      </button>
    </section>
  )
}
