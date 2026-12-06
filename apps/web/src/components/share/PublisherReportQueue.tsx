'use client'

/**
 * The publisher's queue of reported cards (spec 10.108 RCE-001).
 *
 * Grouped by card with counts, because forty subscribers flagging one wrong answer is one problem,
 * not forty messages. Reporter identity is not in this data at all: the queue knows how many, never
 * who, and abuse of the channel is the publisher's blocklist decision rather than a reply thread.
 */
import { useEffect, useState } from 'react'
import { Badge, Button, Callout, Panel } from '@/ui'
import { shareAction } from './api'
import { useAppTranslator } from '@/lib/use-app-translator'
import './share-lane-catalogs'

interface QueueReport {
  id: string
  kind: string
  note: string | null
  createdAt: string
}

interface QueueGroup {
  sourceKey: string
  count: number
  firstReportedAt: string
  kinds: string[]
  reports: QueueReport[]
}

export interface PublisherReportQueueProps {
  channelId: string
}

/** One page of open reports, with the channel's real total beside it. */
interface QueuePage {
  groups: QueueGroup[]
  /** Cards with open reports, all pages. */
  total: number
  /** Open reports, all cards and pages. */
  reportTotal: number
  limit: number
  offset: number
}

const formatDay = (iso: string): string => (iso.length >= 10 ? iso.slice(0, 10) : iso)

export function PublisherReportQueue({ channelId }: PublisherReportQueueProps) {
  const t = useAppTranslator().t
  const [page, setPage] = useState<QueuePage | null>(null)
  const [dismissed, setDismissed] = useState<string | null>(null)
  const [offset, setOffset] = useState(0)

  const load = async (nextOffset: number) => {
    const result = await shareAction<{
      ok: boolean
      queue: QueueGroup[]
      total?: number
      reportTotal?: number
      limit?: number
      offset?: number
    }>({
      action: 'report-queue',
      channelId,
      offset: nextOffset,
    })
    const groups = result.ok ? result.queue : []
    const reports = groups.reduce((sum, group) => sum + group.count, 0)
    setPage({
      groups,
      // A server that does not send a total is answered with the page's own count, so the controls
      // never claim a number the server did not give.
      total: result.total ?? groups.length,
      reportTotal: result.reportTotal ?? reports,
      limit: result.limit ?? 0,
      offset: result.offset ?? nextOffset,
    })
  }

  useEffect(() => {
    void load(offset)
  }, [channelId, offset])

  const dismiss = async (reportId: string) => {
    await shareAction({ action: 'report-dismiss', reportId })
    setDismissed(reportId)
    await load(offset)
  }

  if (page === null) return <Panel>{t('l11b.report.queue.title')}</Panel>
  if (page.total === 0) return <Panel>{t('l11b.report.queue.empty')}</Panel>

  // The page is a page of cards; the counts beside it are the channel's, not the page's.
  const shown = page.groups.length
  const first = page.offset + 1
  const last = page.offset + shown
  // A server that sends no page size still gets working controls: the step is what it sent.
  const step = page.limit > 0 ? page.limit : shown
  const hasPrev = page.offset > 0
  const hasNext = step > 0 && page.offset + shown < page.total

  return (
    <Panel className="space-y-3">
      <h2 className="text-base font-medium">{t('l11b.report.queue.title')}</h2>
      <p className="text-sm text-secondary">{t('l11b.report.queue.anonymous')}</p>
      <p className="text-xs text-secondary" data-testid="report-queue-total">
        {t('l11b.report.queue.total', { total: page.reportTotal })}
      </p>
      {dismissed && <Callout tone="accent">{t('l11b.report.queue.dismissed')}</Callout>}
      <ul className="space-y-2">
        {page.groups.map((group) => (
          <li key={group.sourceKey} className="rounded border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm">{group.sourceKey}</span>
              <Badge>{t('l11b.report.queue.count', { count: group.count })}</Badge>
            </div>
            <p className="text-xs text-tertiary">
              {t('l11b.report.queue.firstReported', { when: formatDay(group.firstReportedAt) })}
            </p>
            <ul className="mt-2 space-y-1">
              {group.reports.map((report) => (
                <li key={report.id} className="flex items-start justify-between gap-2 text-sm">
                  <span>
                    {t(`l11b.report.kind.${report.kind}`)}
                    {report.note ? ` — ${report.note}` : ''}
                  </span>
                  <Button variant="ghost" onClick={() => void dismiss(report.id)}>
                    {t('l11b.report.queue.dismiss')}
                  </Button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {(hasPrev || hasNext) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-secondary" data-testid="report-queue-range">
            {t('l11b.report.queue.range', { from: first, to: last, total: page.total })}
          </span>
          {/* Each control is drawn only when it goes somewhere. A disabled ghost button in this
              kit renders at the same weight as an enabled one (rendered and measured), so an inert
              "Previous" would read as a live link on the first page. */}
          <span className="flex items-center gap-2">
            {hasPrev && (
              <Button variant="ghost" onClick={() => setOffset(Math.max(0, page.offset - step))}>
                {t('l11b.report.queue.prev')}
              </Button>
            )}
            {hasNext && (
              <Button variant="ghost" onClick={() => setOffset(page.offset + step)}>
                {t('l11b.report.queue.next')}
              </Button>
            )}
          </span>
        </div>
      )}
    </Panel>
  )
}
