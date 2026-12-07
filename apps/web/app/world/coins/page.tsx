'use client'

/**
 * /world/coins — the signed study-coin history, newest first, paged calmly
 * with a load-more button. The ledger is append-only and signed; this page
 * only reads it (ECO-309 paging wired to the product surface).
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import Link from 'next/link'
import { ArrowLeft, Coins } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button, Callout, EmptyState, PageHeader, Skeleton, useToast } from '@/ui'

interface LedgerRow {
  id: number
  amount: number
  balanceAfter: number
  reason: string
  referenceId: string | null
  signature: string
  createdAt: string
}

interface LedgerPage {
  ok: boolean
  count: number
  offset: number
  hasMore: boolean
  transactions: LedgerRow[]
}

export const COINS_PAGE_SIZE = 20

/** The catalog key for a ledger reason, or null for a reason this build does not know. */
export function ledgerReasonKey(reason: string): string | null {
  switch (reason) {
    case 'verified_review':
      return 's4.el.worldCoins.reason.verifiedReview'
    case 'verified_focus_block':
      return 's4.el.worldCoins.reason.verifiedFocusBlock'
    case 'market_purchase':
      return 's4.el.worldCoins.reason.marketPurchase'
    case 'daily_study_goal':
      return 's4.el.worldCoins.reason.dailyStudyGoal'
    case 'welcome_bonus':
      return 's4.el.worldCoins.reason.welcomeBonus'
    case 'arena_session':
      return 's4.el.worldCoins.reason.arenaSession'
    case 'study_quest_reward':
      return 's4.el.worldCoins.reason.studyQuestReward'
    default:
      return null
  }
}

/**
 * The reason's word from the catalog, one literal call per reason, and the stored label for a reason
 * this build does not know. Literal calls because the subset generator cannot see a key that arrives
 * through a lookup, and these keys were dropped from the surface it built.
 */
export function ledgerReasonText(
  reason: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  switch (reason) {
    case 'verified_review':
      return t('s4.el.worldCoins.reason.verifiedReview')
    case 'verified_focus_block':
      return t('s4.el.worldCoins.reason.verifiedFocusBlock')
    case 'market_purchase':
      return t('s4.el.worldCoins.reason.marketPurchase')
    case 'daily_study_goal':
      return t('s4.el.worldCoins.reason.dailyStudyGoal')
    case 'welcome_bonus':
      return t('s4.el.worldCoins.reason.welcomeBonus')
    case 'arena_session':
      return t('s4.el.worldCoins.reason.arenaSession')
    case 'study_quest_reward':
      return t('s4.el.worldCoins.reason.studyQuestReward')
    default:
      return ledgerReasonLabel(reason)
  }
}

/** Human label for a ledger reason; unknown reasons show as stored. */
export function ledgerReasonLabel(reason: string): string {
  switch (reason) {
    case 'verified_review':
      return 'Verified review'
    case 'verified_focus_block':
      return 'Verified focus block'
    case 'market_purchase':
      return 'Marketplace purchase'
    case 'daily_study_goal':
      return 'Daily study goal'
    case 'welcome_bonus':
      return 'Welcome bonus'
    case 'arena_session':
      return 'Arena session'
    case 'study_quest_reward':
      return 'Study quest reward'
    default:
      return reason
  }
}

/** Signed coin amount, e.g. +50 or -30. */
export function formatSignedCoins(amount: number): string {
  return `${amount > 0 ? '+' : ''}${amount}`
}

export default function WorldCoinsPage() {
  const { t } = useAppTranslator()
  const [rows, setRows] = useState<LedgerRow[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending')
  const [loadingMore, setLoadingMore] = useState(false)
  const { toast } = useToast()

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      if (append) setLoadingMore(true)
      else setStatus('pending')
      try {
        const res = await apiGet<LedgerPage>('/api/world/ledger', {
          limit: COINS_PAGE_SIZE,
          offset,
        })
        // A page the server did not describe is not a page of history: `rows` below is read for
        // its length and mapped, so an unshaped body reads as no more rows.
        const transactions = Array.isArray(res.transactions) ? res.transactions : []
        setRows((prev) => (append ? [...prev, ...transactions] : transactions))
        setHasMore(res.hasMore)
        setStatus('success')
      } catch {
        if (append) {
          // A failed load-more keeps the rows already on screen.
          toast({
            tone: 'danger',
            title: t('s4.el.worldCoins.loadMoreFailed'),
            description: t('s4.el.worldCoins.loadMoreFailedBody'),
          })
        } else {
          setStatus('error')
        }
      } finally {
        setLoadingMore(false)
      }
    },
    [t, toast],
  )

  useEffect(() => {
    void loadPage(0, false)
  }, [loadPage])

  return (
    <div className="space-y-6" data-testid="world-coins">
      <PageHeader
        icon={<Coins className="h-6 w-6 text-status-warning-text" aria-hidden />}
        title={t('s4.page.world-coins.title')}
        subtitle={t('s4.page.world-coins.subtitle')}
        actions={
          <Link
            href="/world"
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-tertiary transition-colors hover:bg-neutral-100 dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2) [@media(pointer:coarse)]:min-h-11 h-6 [@media(pointer:coarse)]:min-h-11"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
            {t('s4.el.worldCoins.backToWorld')}
          </Link>
        }
      />

      {status === 'pending' && (
        <div className="space-y-2" data-testid="world-coins-loading" aria-busy="true">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      )}

      {status === 'error' && (
        <div data-testid="world-coins-error">
          <Callout tone="danger" title={t('s4.el.worldCoins.unavailable')}>
            <div className="space-y-2">
              <p>{t('s4.el.worldCoins.unavailableBody')}</p>
              <Button variant="secondary" onClick={() => void loadPage(0, false)}>
                {t('s4.el.worldCoins.retry')}
              </Button>
            </div>
          </Callout>
        </div>
      )}

      {status === 'success' && rows.length === 0 && (
        <EmptyState
          icon={<Coins className="h-5 w-5" aria-hidden />}
          title={t('s4.el.worldCoins.emptyTitle')}
        >
          <span data-testid="world-coins-empty">{t('s4.el.worldCoins.emptyBody')}</span>
        </EmptyState>
      )}

      {rows.length > 0 && (
        <>
          <ul className="space-y-2" data-testid="world-coins-list">
            {rows.map((row) => {
              return (
                <li
                  key={row.id}
                  data-testid="world-coins-row"
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-neutral-200 bg-white/60 p-3 text-sm dark:border-(--hub-border) dark:bg-white/5"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-strong">
                      {ledgerReasonText(row.reason, t)}
                    </div>
                    <div className="text-xs text-tertiary">
                      {formatMoment(row.createdAt, currentAppLocale(), 'date', {
                        format: {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        },
                      }) ?? ''}
                    </div>
                  </div>
                  <div className="text-end">
                    <div
                      className={`tabular-nums font-semibold ${
                        row.amount >= 0 ? 'text-status-success-text' : 'text-danger-text'
                      }`}
                    >
                      {row.amount >= 0
                        ? t('s4.el.worldCoins.amount.positive', { amount: row.amount })
                        : t('s4.el.worldCoins.amount.negative', { amount: Math.abs(row.amount) })}
                    </div>
                    <div className="text-xs tabular-nums text-faint">
                      {t('s4.el.worldCoins.balance', { balance: row.balanceAfter })}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          {hasMore && (
            <div className="flex justify-center pt-1">
              <Button
                variant="secondary"
                data-testid="world-coins-load-more"
                disabled={loadingMore}
                onClick={() => void loadPage(rows.length, true)}
              >
                {loadingMore
                  ? t('s4.el.worldCoins.loadingMore')
                  : t('s4.el.worldCoins.loadMore')}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
