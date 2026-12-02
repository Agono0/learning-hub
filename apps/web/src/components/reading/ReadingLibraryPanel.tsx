'use client'

import Link from 'next/link'
import { useTranslator } from '@/lib/use-translator'
import {
  SOURCE_KINDS,
  librarySourceLayout,
  SOURCE_STATUSES,
  selectedOutsideLibrary,
  type LibraryScope,
  type LibrarySource,
} from '@/lib/reading-library-state'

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
  const { scope, sources } = props
  const t = useTranslator()
  const filters = !!scope.query || scope.kind !== 'all' || scope.status !== 'all'
  const clear = () => props.onScope({ query: '', kind: 'all', status: 'all' })
  return (
    <div className="space-y-3">
      <div className="label px-1">Reading library, by priority</div>
      <label className="block text-xs">
        Search titles only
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
          Source kind
          <select
            className="input mt-1 w-full"
            aria-label="Source kind"
            value={scope.kind}
            onChange={(event) => props.onScope({ ...scope, kind: event.target.value })}
          >
            {SOURCE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {kind === 'all' ? 'All kinds' : kind}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          Reading status
          <select
            className="input mt-1 w-full"
            aria-label="Reading status"
            value={scope.status}
            onChange={(event) => props.onScope({ ...scope, status: event.target.value })}
          >
            {SOURCE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status === 'all' ? 'All statuses' : status}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {filters && (
          <button className="btn-ghost text-xs" onClick={clear}>
            Clear filters
          </button>
        )}
        <button
          className="btn-ghost text-xs"
          onClick={props.onRefresh}
          disabled={props.pending || props.fetchingMore}
        >
          Refresh from start
        </button>
      </div>
      <p className="text-xs text-secondary">
        Title search only. Pages can shift when sources or priorities change. Refresh restarts the
        list.
      </p>
      {selectedOutsideLibrary(props.activeId, sources) && (
        <p className="text-xs" role="note">
          Selected source is outside the loaded results. Your reading selection has not changed.
          {filters && (
            <button className="underline" onClick={clear}>
              Clear filters
            </button>
          )}
        </p>
      )}
      {props.pending ? (
        <p role="status">Loading library…</p>
      ) : props.error && !sources.length ? (
        <div role="alert">
          Could not load the library.{' '}
          <button className="underline" onClick={props.onRetry}>
            Retry library
          </button>
        </div>
      ) : (
        <>
          <p role="status" className="text-xs">
            {sources.length} sources loaded{props.hasMore ? ', more available' : ''}
          </p>
          {!sources.length && (
            <p>
              {filters
                ? 'No matching source titles or filters.'
                : 'Your Reading library is empty. Add a source to begin.'}
            </p>
          )}
          <div className="space-y-2">
            {sources.map((source) => (
              <div key={source.id}>
              <button
                key={source.id}
                className={`panel w-full text-left text-sm ${props.activeId === source.id ? 'border-indigo-500' : ''}`}
                aria-pressed={props.activeId === source.id}
                onClick={() => props.onSelect(source.id)}
              >
                <span className="block break-words font-medium">{source.title}</span>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-(--hub-border)">
                  <div
                    className="h-full bg-indigo-500"
                    style={{ width: `${Math.max(0, Math.min(100, source.position))}%` }}
                  />
                </div>
                <span className="mt-1 block text-xs text-tertiary">
                  {source.kind} · {Math.round(source.position)}% · priority {source.priority} ·{' '}
                  {source.status}
                </span>
                {librarySourceLayout(source).fixed && (
                  <span className="mt-1 block text-xs text-tertiary" data-library-layout="fixed">
                    {t('l6.reader.layout.fixed')} · {t('l6.reader.pageCount', { count: librarySourceLayout(source).pageCount })}
                  </span>
                )}
              </button>
              {source.kind === 'epub' && (
                <Link className="mt-1 inline-block text-xs underline" href={`/reading/book/${source.id}`}>
                  Open as book
                </Link>
              )}
              </div>
            ))}
          </div>
          {props.moreError && (
            <p role="alert">Could not load more. Loaded sources are unchanged.</p>
          )}
          {props.hasMore && (
            <button className="btn w-full" disabled={props.fetchingMore} onClick={props.onMore}>
              {props.fetchingMore
                ? 'Loading more…'
                : props.moreError
                  ? 'Retry next page'
                  : 'Load more sources'}
            </button>
          )}
          {!!sources.length && !props.hasMore && (
            <p className="text-xs">End of matching sources.</p>
          )}
        </>
      )}
    </div>
  )
}
