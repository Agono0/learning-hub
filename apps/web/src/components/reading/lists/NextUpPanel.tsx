'use client'

/**
 * Next up (spec 18/50 RLE-004).
 *
 * The queue is what to read next: pinned readings first, then by due day, then by the order of the
 * list the reading sits in. Five rows, each carrying the reason it is there, so the order is
 * explainable rather than mysterious. Skipping takes a reading out of this queue only; it is not
 * marked read and it stays in its list.
 */
import React, { useMemo } from 'react'
import { Button, Panel } from '@/ui'
import { QUEUE_LIMIT, nextUp } from '@learning-hub/core/lists/queue'
import { useStudioSources } from '@/components/reading/studio/use-studio-sources'
import { dueDayLabel } from './due-day'
import { useLists } from './use-lists'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

export function NextUpPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const lists = useLists()
  const { sources } = useStudioSources()
  const byId = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources])

  const queue = nextUp(lists.state.lists, {
    due: lists.state.due,
    pinned: lists.state.pinned,
    skipped: lists.state.skipped,
    limit: QUEUE_LIMIT,
  })

  return (
    <Panel className={className} title={t('l6u.next.title')} data-testid="next-up-panel">
      <p className="text-xs text-tertiary">{t('l6u.next.intro')}</p>
      {queue.length === 0 ? (
        <p className="text-sm text-tertiary">{t('l6u.next.empty')}</p>
      ) : (
        <ol className="space-y-1 text-sm">
          {queue.map((item) => (
            <li
              key={`${item.listId}:${item.docId}`}
              className="grid gap-1 rounded-lg border border-neutral-200 px-2 py-1.5 dark:border-(--hub-border)"
            >
              <span className="truncate" title={byId.get(item.docId)?.title ?? item.docId}>
                {byId.get(item.docId)?.title ?? t('l6u.lists.missingDoc')}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 text-xs text-tertiary">
                  {t(item.reason.key, {
                    dayKey: item.reason.dayKey ? dueDayLabel(item.reason.dayKey) : '',
                    listTitle: item.reason.listTitle ?? item.listTitle,
                  })}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-pressed={item.pinned}
                  onClick={() => lists.pin(item.docId, !item.pinned)}
                >
                  {item.pinned ? t('l6u.next.unpin') : t('l6u.next.pin')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => lists.skip(item.docId, true)}>
                  {t('l6u.next.skip')}
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {lists.state.skipped.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-tertiary">
            {t('l6u.next.skippedCount', { count: lists.state.skipped.length })}
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => lists.state.skipped.forEach((id) => lists.skip(id, false))}
          >
            {t('l6u.next.restore')}
          </Button>
        </div>
      ) : null}
    </Panel>
  )
}
