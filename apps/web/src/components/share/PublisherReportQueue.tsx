'use client'

/**
 * The publisher's queue of reported cards (spec 10.108 RCE-001).
 *
 * Grouped by card with counts, because forty subscribers flagging one wrong answer is one problem,
 * not forty messages. Reporter identity is not in this data at all: the queue knows how many, never
 * who, and abuse of the channel is the publisher's blocklist decision rather than a reply thread.
 */
import { useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { Badge, Button, Callout, Panel } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { shareAction } from './api'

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

const formatDay = (iso: string): string => (iso.length >= 10 ? iso.slice(0, 10) : iso)

export function PublisherReportQueue({ channelId }: PublisherReportQueueProps) {
  const t = createTranslator(useStoredSetting<string>('language.locale')).t
  const [queue, setQueue] = useState<QueueGroup[] | null>(null)
  const [dismissed, setDismissed] = useState<string | null>(null)

  const load = async () => {
    const result = await shareAction<{ ok: boolean; queue: QueueGroup[] }>({
      action: 'report-queue',
      channelId,
    })
    setQueue(result.ok ? result.queue : [])
  }

  useEffect(() => {
    void load()
  }, [channelId])

  const dismiss = async (reportId: string) => {
    await shareAction({ action: 'report-dismiss', reportId })
    setDismissed(reportId)
    await load()
  }

  if (queue === null) return <Panel>{t('l11b.report.queue.title')}</Panel>
  if (queue.length === 0) return <Panel>{t('l11b.report.queue.empty')}</Panel>

  return (
    <Panel className="space-y-3">
      <h2 className="text-base font-medium">{t('l11b.report.queue.title')}</h2>
      <p className="text-sm text-secondary">{t('l11b.report.queue.anonymous')}</p>
      {dismissed && <Callout tone="accent">{t('l11b.report.queue.dismissed')}</Callout>}
      <ul className="space-y-2">
        {queue.map((group) => (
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
    </Panel>
  )
}
