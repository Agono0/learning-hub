'use client'

import Link from 'next/link'
import {
  SOURCE_KINDS,
  SOURCE_STATUSES,
  selectedOutsideLibrary,
  type LibraryScope,
  type LibrarySource,
} from '@/lib/reading-library-state'
import { useReadingTranslator } from '@/components/reading/reading-locale'

interface Props {
  scope: LibraryScope
  onScope: (scope: LibraryScope) => void
  sources: LibrarySource[]
  activeId: number | null
  onSelect: (id: number) => void
  pending: boolean
  error: boolean
  moreError: boolean
  fetchingMore: boolean
  hasMore: boolean
  onMore: () => void
  onRetry: () => void
  onRefresh: () => void
}
export function ReadingLibraryPanel(props: Props) {
  const { t, has } = useReadingTranslator()
  const { scope, sources } = props
  const filters = !!scope.query || scope.kind !== 'all' || scope.status !== 'all'
  // A stored enum the catalog does not know yet still reads as a word, never as its key.
  const kindLabel = (kind: string) =>
    kind === 'all'
      ? t('l6.rcopy.libAllKinds')
      : has(`l6x.kind.${kind}`)
        ? t(`l6x.kind.${kind}`)
        : t('l6x.kind.other')
  const statusLabel = (status: string) =>
    status === 'all'
      ? t('l6.rcopy.libAllStatuses')
      : has(`l6x.status.${status}`)
        ? t(`l6x.status.${status}`)
        : t('l6x.status.other')
  const clear = () => props.onScope({ query: '', kind: 'all', status: 'all' })
  return (
    <div className="space-y-3">
      <div className="label px-1">{t('l6x.lib.title')}</div>
      <label className="block text-xs">
        {t('l6.rlib.searchTitles')}
        <input
          className="input mt-1 w-full"
          type="search"
          maxLength={200}
          value={scope.query}
          onChange={(event) => props.onScope({ ...scope, query: event.target.value })}
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs">
          {t('l6.rlib.sourceKindLabel')}
          <select
            className="input mt-1 w-full"
            aria-label={t('l6.rlib.sourceKind')}
            value={scope.kind}
            onChange={(event) => props.onScope({ ...scope, kind: event.target.value })}
          >
            {SOURCE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {kindLabel(kind)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          {t('l6.rlib.statusLabel')}
          <select
            className="input mt-1 w-full"
            aria-label={t('l6.rlib.status')}
            value={scope.status}
            onChange={(event) => props.onScope({ ...scope, status: event.target.value })}
          >
            {SOURCE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {statusLabel(status)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {filters && (
          <button className="btn-ghost text-xs" onClick={clear}>
            {t('l6.rlib.clearFilters')}
          </button>
        )}
        <button
          className="btn-ghost text-xs"
          onClick={props.onRefresh}
          disabled={props.pending || props.fetchingMore}
        >
          {t('l6.rlib.refreshFromStart')}
        </button>
      </div>
      <p className="text-xs text-secondary">{t('l6.rlib.searchOnlyNote')}</p>
      {selectedOutsideLibrary(props.activeId, sources) && (
        <p className="text-xs" role="note">
          {t('l6.rlib.outsideNote')}
          {filters && (
            <button className="underline" onClick={clear}>
              {t('l6.rlib.clearFilters')}
            </button>
          )}
        </p>
      )}
      {props.pending ? (
        <p role="status">{t('l6x.lib.loading')}</p>
      ) : props.error && !sources.length ? (
        <div role="alert">
          {t('l6x.lib.loadError')}{' '}
          <button className="underline" onClick={props.onRetry}>
            {t('l6.rlib.retry')}
          </button>
        </div>
      ) : (
        <>
          <p role="status" className="text-xs">
            {props.hasMore
              ? t('l6.rcopy.libMoreAvailable', { count: sources.length })
              : t('l6.rcopy.libLoaded', { count: sources.length })}
          </p>
          {!sources.length && <p>{filters ? t('l6.rcopy.libNoMatch') : t('l6.rcopy.libEmpty')}</p>}
          <div className="space-y-2">
            {sources.map((source) => (
              <div key={source.id}>
                <button
                  key={source.id}
                  className={`panel w-full text-start text-sm ${props.activeId === source.id ? 'border-indigo-500' : ''}`}
                  aria-pressed={props.activeId === source.id}
                  onClick={() => props.onSelect(source.id)}
                >
                  <span dir="auto" className="block break-words font-medium">
                    {source.title}
                  </span>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-(--hub-border)">
                    <div
                      className="h-full bg-indigo-500"
                      style={{ width: `${Math.max(0, Math.min(100, source.position))}%` }}
                    />
                  </div>
                  <span className="mt-1 block text-xs text-tertiary">
                    {/* A finished source has no reading figure to report: it is at the end, so the
                        row names the state instead of printing `0% · done` for a source that
                        arrived finished and never had a percent to show (#3175). */}
                    {source.status === 'done'
                      ? t('l6x.lib.rowSummaryDone', {
                          kind: kindLabel(source.kind),
                          priority: source.priority,
                          status: statusLabel(source.status),
                        })
                      : t('l6x.lib.rowSummary', {
                          kind: kindLabel(source.kind),
                          percent: Math.round(source.position),
                          priority: source.priority,
                          status: statusLabel(source.status),
                        })}
                  </span>
                </button>
                {(source.kind === 'epub' || source.kind === 'markdown') && (
                  <Link
                    className="mt-1 inline-block text-xs underline"
                    href={`/reading/book/${source.id}`}
                  >
                    {t('l6.rlib.openAsBook')}
                  </Link>
                )}
              </div>
            ))}
          </div>
          {props.moreError && <p role="alert">{t('l6x.lib.moreError')}</p>}
          {props.hasMore && (
            <button className="btn w-full" disabled={props.fetchingMore} onClick={props.onMore}>
              {props.fetchingMore
                ? t('l6.rcopy.libLoadingMore')
                : props.moreError
                  ? t('l6.rcopy.libRetryNext')
                  : t('l6.rcopy.libLoadMore')}
            </button>
          )}
          {!!sources.length && !props.hasMore && <p className="text-xs">{t('l6x.lib.end')}</p>}
        </>
      )}
    </div>
  )
}
