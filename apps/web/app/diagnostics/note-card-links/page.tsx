'use client'

/**
 * Note ↔ card links that outlived one side (spec 22.9 REL-1001).
 *
 * A card made from a note bullet records the note and the bullet; the bullet records the card. None
 * of the three columns is a foreign key, so deleting a note leaves its cards naming it and deleting
 * a card leaves its bullet printing a chip that opens nothing. This screen shows what a bounded
 * read found and clears the dead pointers on request. The rows stay: only the pointer goes.
 *
 * The check runs when the screen opens, not on a schedule, so the count is as old as the badge
 * above it says and never reads as a measurement somebody else took.
 */
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link2Off, RefreshCw, Wrench } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { measuredAtText } from '@/lib/measurement-time'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import '../diagnostics-lane-catalogs'

interface LinkSummary {
  cards: number
  bullets: number
  total: number
  reachedLimit: boolean
}

interface LinkReport {
  checkedAt: string
  limit: number
  summary: LinkSummary
  findings: {
    cardsWithoutNote: number[]
    cardsWithoutBullet: number[]
    bulletsWithoutCard: number[]
    reachedLimit: boolean
  }
}

interface RepairResult {
  cleared: { cards: number; bullets: number }
  before: LinkSummary
  after: LinkSummary
  deferred: number
  record: string[]
}

export default function NoteCardLinksPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const queryClient = useQueryClient()
  const [fixed, setFixed] = useState<RepairResult | null>(null)
  const [confirming, setConfirming] = useState(false)

  const report = useQuery({
    queryKey: ['diagnostics', 'note-card-links'],
    queryFn: () => apiGet<LinkReport>('/api/diagnostics/note-card-links'),
  })

  const repair = useMutation({
    onError: (err) => {
      setConfirming(false)
      reportWriteFailure(err, 'that note link')
    },
    mutationFn: () =>
      apiSend<RepairResult>('/api/diagnostics/note-card-links', 'POST', { confirm: true }),
    onSuccess: (result) => {
      setConfirming(false)
      setFixed(result)
      void queryClient.invalidateQueries({ queryKey: ['diagnostics', 'note-card-links'] })
    },
  })

  const summary = report.data?.summary
  const dirty = (summary?.total ?? 0) > 0

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<Link2Off className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.links.title')}
        subtitle={t('diagnostics.links.subtitle')}
      />

      {report.isLoading && <Skeleton className="h-32 w-full" />}
      {report.isError && <Callout tone="warning">{t('diagnostics.links.error')}</Callout>}

      {report.data && summary && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
            <Badge tone={dirty ? 'warning' : 'success'}>
              {dirty ? t('diagnostics.links.state.dirty') : t('diagnostics.links.state.clean')}
            </Badge>
            <Badge tone="neutral">
              {t('diagnostics.links.checkedAt', {
                when: measuredAtText(locale, report.data.checkedAt),
              })}
            </Badge>
            <span>{t('diagnostics.links.limit', { count: report.data.limit })}</span>
          </div>

          {summary.reachedLimit && (
            <Callout tone="warning">{t('diagnostics.links.reachedLimit')}</Callout>
          )}

          {!dirty ? (
            <EmptyState
              icon={<Link2Off className="h-5 w-5" />}
              title={t('diagnostics.links.clean.title')}
            >
              {t('diagnostics.links.clean.body')}
            </EmptyState>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
                  <div className="text-xs text-tertiary">{t('diagnostics.links.cards')}</div>
                  <div className="text-2xl font-bold text-strong">{summary.cards}</div>
                  <p className="mt-1 text-xs text-secondary">{t('diagnostics.links.cards.body')}</p>
                </div>
                <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
                  <div className="text-xs text-tertiary">{t('diagnostics.links.bullets')}</div>
                  <div className="text-2xl font-bold text-strong">{summary.bullets}</div>
                  <p className="mt-1 text-xs text-secondary">
                    {t('diagnostics.links.bullets.body')}
                  </p>
                </div>
              </div>

              <p className="text-xs text-tertiary">{t('diagnostics.links.why')}</p>

              {confirming ? (
                <div
                  className="rounded-2xl border border-danger-text/40 p-3"
                  data-testid="note-card-links-confirm"
                >
                  <p className="text-sm text-strong">
                    {t('diagnostics.links.confirm.body', {
                      cards: summary.cards,
                      bullets: summary.bullets,
                    })}
                  </p>
                  <p className="mt-1 text-xs text-secondary">
                    {t('diagnostics.links.confirm.undo')}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Button
                      onClick={() => repair.mutate()}
                      disabled={repair.isPending}
                      data-testid="note-card-links-fix-confirm"
                    >
                      {t('diagnostics.links.confirm.yes')}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setConfirming(false)}
                      data-testid="note-card-links-fix-cancel"
                    >
                      {t('diagnostics.links.confirm.cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    onClick={() => setConfirming(true)}
                    disabled={repair.isPending}
                    data-testid="note-card-links-fix"
                  >
                    <Wrench className="me-1 h-4 w-4" aria-hidden />
                    {repair.isPending ? t('diagnostics.links.fixing') : t('diagnostics.links.fix')}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => void report.refetch()}
                    disabled={report.isFetching}
                    data-testid="note-card-links-recheck"
                  >
                    <RefreshCw className="me-1 h-4 w-4" aria-hidden />
                    {t('diagnostics.links.recheck')}
                  </Button>
                </div>
              )}
            </>
          )}

          {repair.isError && <Callout tone="warning">{t('diagnostics.links.failed')}</Callout>}

          {fixed && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-strong">{t('diagnostics.links.fixed')}</h2>
              <p className="text-xs text-secondary">
                {t('diagnostics.links.fixed.body', {
                  cards: fixed.cleared.cards,
                  bullets: fixed.cleared.bullets,
                  left: fixed.after.total,
                })}
              </p>
              {fixed.deferred > 0 && (
                <Callout tone="warning">
                  {t('diagnostics.links.deferred', { count: fixed.deferred })}
                </Callout>
              )}
              {fixed.record.length > 0 && (
                <ul className="rounded-2xl border border-neutral-200 p-2 font-mono text-11 text-tertiary dark:border-(--hub-border)">
                  {fixed.record.slice(0, 20).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                  {fixed.record.length > 20 && (
                    <li className="text-secondary" data-testid="note-card-links-record-more">
                      {t('diagnostics.links.recordMore', { count: fixed.record.length - 20 })}
                    </li>
                  )}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}
