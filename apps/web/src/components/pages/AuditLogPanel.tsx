'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { Button } from '@/ui'
import { apiGet } from '@/lib/transport'
import { AUDIT_ACTIONS, type AuditAction } from '@learning-hub/core/pages/audit'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'audit.title': 'Page activity',
  'audit.empty': 'Nothing has happened to this page yet.',
  'audit.action.create': 'Created',
  'audit.action.edit': 'Edited',
  'audit.action.rename': 'Renamed',
  'audit.action.lock': 'Locked',
  'audit.action.unlock': 'Unlocked',
  'audit.action.trash': 'Moved to trash',
  'audit.action.restore': 'Restored',
  'audit.action.share': 'Shared',
  'audit.by': 'by {actor}',
  'audit.detail': 'Detail: {detail}',
  'audit.failed': 'The activity could not be read.',
  'audit.retry': 'Try again',
  'audit.filter': 'Show only',
  'audit.all': 'Everything',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface AuditEntryRow {
  id: string
  pageId: string
  action: AuditAction
  actorId: string
  detail: string | null
  createdAt: number
}

export function auditTime(createdAt: number): string {
  return (
    formatMoment(createdAt, currentAppLocale(), 'date', {
      format: {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        year: undefined,
      },
    }) ?? ''
  )
}

export interface AuditLogViewProps {
  entries: readonly AuditEntryRow[]
  filter: AuditAction | 'all'
  onFilterChange: (value: AuditAction | 'all') => void
  t?: Translate
}

/** What happened to the page, newest first, with a filter by action (spec 04 PGS-560 to PGS-562). */
export function AuditLogView({ entries, filter, onFilterChange, t = t0 }: AuditLogViewProps) {
  const shown = filter === 'all' ? entries : entries.filter((e) => e.action === filter)
  return (
    <section
      data-testid="audit-log-panel"
      aria-label={t('l2.audit.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('l2.audit.title')}
      </h2>
      <label htmlFor="audit-filter" className="sr-only">
        {t('audit.filter')}
      </label>
      <select
        id="audit-filter"
        value={filter}
        onChange={(event) => onFilterChange(event.target.value as AuditAction | 'all')}
        className="mt-2 min-h-11 rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-xs dark:border-neutral-700/70 dark:bg-neutral-900/70"
      >
        <option value="all">{t('audit.all')}</option>
        {AUDIT_ACTIONS.map((action) => (
          <option key={action} value={action}>
            {t(`audit.action.${action}`)}
          </option>
        ))}
      </select>
      {shown.length === 0 ? (
        <p className="mt-2 text-xs opacity-60">{t('audit.empty')}</p>
      ) : (
        <ul className="mt-2 space-y-1 text-xs">
          {shown.map((entry) => (
            <li key={entry.id}>
              <span>{t(`audit.action.${entry.action}`)}</span>{' '}
              <span className="opacity-60">
                {t('audit.by', { actor: entry.actorId })} {auditTime(entry.createdAt)}
              </span>
              {entry.detail === null ? null : (
                <span className="block opacity-60">
                  {t('audit.detail', { detail: entry.detail })}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** The panel as the app mounts it: the page's rows, with a filter that stays on the client. */
export function AuditLogPanel({
  workspaceId = '',
  pageId = '',
  t,
}: {
  workspaceId?: string
  pageId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [entries, setEntries] = useState<AuditEntryRow[]>([])
  const [filter, setFilter] = useState<AuditAction | 'all'>('all')
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    if (!workspaceId || !pageId) return
    try {
      const body = await apiGet<{ entries: AuditEntryRow[] }>(
        `/api/pages/${encodeURIComponent(pageId)}/audit`,
        { workspaceId },
      )
      setEntries(body.entries)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [pageId, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  if (failed)
    return (
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {translate('audit.failed')}
        </p>
        <Button variant="secondary" onClick={() => void load()}>
          {translate('audit.retry')}
        </Button>
      </div>
    )
  return <AuditLogView entries={entries} filter={filter} onFilterChange={setFilter} t={translate} />
}
