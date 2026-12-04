'use client'

/**
 * Settings > Deletion log (spec 12-history-sync HIS-073).
 *
 * Everything deleted in the last 30 days, searchable, exportable as CSV. Rows are type, title
 * and time only: the log never stores content (rule 6). A restorable row points at its trash
 * entry; a permanent delete says so and offers no restore (rule 5).
 */
// React in scope for the classic JSX runtime vitest uses.
import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Search, Trash2 } from 'lucide-react'
import { formatDate, formatTime } from '@learning-hub/core/i18n/index'
import { daysLeft, sortByDeletedDesc } from '@learning-hub/core/trash/retention'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, PageHeader, Panel, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

interface DeletionRow {
  id: string
  itemType: string
  itemId: string
  title: string
  deletedAt: number
  trashEntryId: string | null
  permanent: boolean
}

export default function DeletionLogPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')

  const deletionsQuery = useQuery<{ ok: boolean; deletions: DeletionRow[] }>({
    queryKey: ['deletion-log', search],
    queryFn: () =>
      apiGet<{ ok: boolean; deletions: DeletionRow[] }>(
        `/api/recovery/deletions${search ? `?q=${encodeURIComponent(search)}` : ''}`,
      ),
  })

  const exportHref = `/api/recovery/deletions?format=csv${search ? `&q=${encodeURIComponent(search)}` : ''}`

  // HIS-004: newest first, and every restorable row states the days it has left. The log stores the
  // deletion as milliseconds; the retention rules read the ISO stamp HIS-001 stores, so each row
  // carries that form and everything below it reads one shape.
  const rows = sortByDeletedDesc(
    (deletionsQuery.data?.deletions ?? []).map((row) => ({
      ...row,
      deletedAt: new Date(row.deletedAt).toISOString(),
    })),
  )
  const now = new Date().toISOString()

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader title={t('deletions.title')} subtitle={t('deletions.subtitle')} />
      <p className="text-xs text-tertiary">{t('deletions.retention')}</p>

      <Panel className="space-y-4">
        <form
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault()
            setSearch(query.trim())
          }}
        >
          <div className="min-w-0 flex-1">
            <TextField
              label={t('deletions.search.label')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('deletions.search.placeholder')}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" type="submit" aria-label={t('deletions.search.action')}>
              <Search className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                window.location.assign(exportHref)
              }}
            >
              <Download className="h-4 w-4" /> {t('deletions.export')}
            </Button>
          </div>
        </form>

        {deletionsQuery.isPending ? (
          <div className="space-y-2" aria-busy="true">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : deletionsQuery.isError ? (
          <Callout tone="danger" title={t('deletions.error.title')}>
            {t('deletions.error.body')}
          </Callout>
        ) : deletionsQuery.data.deletions.length === 0 ? (
          <EmptyState icon={<Trash2 className="h-8 w-8" />} title={t('deletions.empty.title')}>
            {search ? t('deletions.empty.search') : t('deletions.empty.body')}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
            {rows.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                <div className="min-w-0">
                  {/* Titles are user text in any language; direction follows the title itself. */}
                  <div dir="auto" className="truncate font-semibold text-strong">
                    {row.title}
                  </div>
                  <div className="mt-0.5 text-tertiary">
                    {formatDate(new Date(row.deletedAt), locale, { dateStyle: 'medium' })}{' '}
                    {formatTime(new Date(row.deletedAt), locale)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone="neutral">
                    {['page', 'deck', 'note', 'canvas'].includes(row.itemType)
                      ? t(`deletions.type.${row.itemType}`)
                      : row.itemType}
                  </Badge>
                  {row.permanent ? (
                    <Badge tone="warning">{t('deletions.permanent')}</Badge>
                  ) : (
                    <>
                      <Badge tone="success">{t('deletions.restorable')}</Badge>
                      <Badge tone="neutral">
                        {t('deletions.daysLeft', {
                          n: daysLeft(row.deletedAt, now),
                        })}
                      </Badge>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
