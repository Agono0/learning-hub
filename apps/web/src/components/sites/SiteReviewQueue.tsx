'use client'

/**
 * The pages whose check is owed (spec 14.4 SIT-008), as the owner's dashboard names them.
 *
 * The queue is the server's: `pagesNeedingReview` in `@learning-hub/core/sites` decides which
 * pages appear and in what order, so this panel never sorts or filters on its own and cannot
 * disagree with the badge a reader sees. Each row carries the check itself, because a queue
 * nobody can act on is a nag rather than a list.
 */
import React from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import { Button } from '@/ui'
import type { SiteReviewRowView } from '@/lib/sites-api'

export interface SiteReviewQueueProps {
  rows: readonly SiteReviewRowView[]
  t: Translator['t']
  onVerify: (pageId: string) => void
}

export function SiteReviewQueue({ rows, t, onVerify }: SiteReviewQueueProps) {
  return (
    <section className="space-y-2" data-testid="site-review-queue">
      <h3 className="text-sm font-medium">{t('l7.siteReview.title')}</h3>
      <p className="text-xs text-tertiary">{t('l7.siteReview.hint')}</p>
      <p className="text-xs text-tertiary">{t('l7.siteReview.edits')}</p>
      {rows.length === 0 ? (
        <p className="text-xs text-secondary">{t('l7.siteReview.empty')}</p>
      ) : (
        <>
          <p className="text-xs text-secondary">
            {t('l7.siteReview.count', { count: rows.length })}
          </p>
          <ul className="space-y-1">
            {rows.map((row) => (
              <li key={row.pageId} className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{row.title.length > 0 ? row.title : row.pageId}</span>
                <span className="text-xs text-tertiary">
                  {t(`l7.siteReview.state.${row.state}`)}
                </span>
                <span className="text-xs text-tertiary">
                  {row.ageDays === null
                    ? t('l7.siteReview.never')
                    : t('l7.siteReview.age', { days: row.ageDays })}
                </span>
                <Button variant="ghost" onClick={() => onVerify(row.pageId)}>
                  {t('l7.siteReview.verify')}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
