'use client'

/**
 * The library search face (SRCH-1): one box over documents, highlights and their notes, recognized handwriting and
 * the text inside attached files. The query is the page's own box; this panel asks `/api/search/library` and shows
 * what came back, in the state the server named. Three answers that look alike stay apart on screen: nothing
 * matched (with two ways to widen), the search took too long (with the kinds that did not finish), and the index is
 * not built (with the kind that was not searched). Truncation is stated, never implied.
 *
 * Handwriting is searched only for notebooks the reader turned on, and the panel at the foot is where they do it.
 */
import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import type { HighlightStateFilter } from '@learning-hub/core/search/highlights'
import type { LibrarySearchResult, ResultGroupView } from '@learning-hub/core/search/library-run'
import type { UnifiedHit } from '@learning-hub/core/search/unified'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge, Callout, EmptyState, Panel, Skeleton } from '@/ui'
import { ChipPicker } from '@/components/ui/chip-picker'
import { Marked } from '@/components/SearchMarks'

type LibraryResponse = LibrarySearchResult & { ok: boolean }

interface InkOwner {
  ownerType: string
  ownerId: string
  pages: number
  recognized: number
  optedIn: boolean
}

const STATES: readonly HighlightStateFilter[] = ['all', 'new', 'kept', 'discarded']
const KINDS = ['all', 'document', 'highlight', 'annotation', 'ink', 'attachment'] as const
type KindChoice = (typeof KINDS)[number]

const KIND_LABEL: Record<string, string> = {
  document: 'l6.search.kind.document',
  highlight: 'l6.search.kind.highlight',
  annotation: 'l6.search.kind.annotation',
  ink: 'l6.search.kind.ink',
  attachment: 's6b.search.kind.attachment',
}

type T = ReturnType<typeof useAppTranslator>['t']

function kindList(kinds: readonly string[], t: T): string {
  return kinds.map((kind) => t(KIND_LABEL[kind] ?? kind)).join(', ')
}

function HitRow({ hit, query, t }: { hit: UnifiedHit; query: string; t: T }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-sm">{hit.title}</span>
        <span className="flex shrink-0 flex-wrap items-center gap-2">
          {hit.stateKey ? <Badge tone="neutral">{t(hit.stateKey)}</Badge> : null}
          {hit.matchedField ? (
            <span className="text-xs text-tertiary">
              {t(`l6.search.matched.${hit.matchedField}`)}
            </span>
          ) : null}
        </span>
      </div>
      <p className="mt-1 text-sm text-tertiary leading-relaxed">
        <Marked text={hit.snippet.text} ranges={hit.snippet.ranges} />
      </p>
      <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-tertiary">
        {hit.kind === 'attachment' && hit.fileName ? (
          <>
            <span>{t('s6b.search.hit.page', { page: hit.title })}</span>
            <span>{t('s6b.search.hit.file', { file: hit.fileName })}</span>
          </>
        ) : null}
        {hit.kind === 'ink' ? (
          <>
            <span>{t('l6.search.ink.handwriting')}</span>
            {hit.band ? <span>{t(`s6b.search.band.${hit.band}`)}</span> : null}
            {typeof hit.page === 'number' ? (
              <span>{t('s6b.search.hit.handwritingPage', { page: hit.page + 1 })}</span>
            ) : null}
          </>
        ) : null}
        {hit.feedsReview ? <span>{t('s6b.search.hit.feedsReview')}</span> : null}
        {hit.needsReanchor ? <span>{t('s6b.search.hit.reanchor')}</span> : null}
        {hit.trashed ? <span>{t('s6b.search.hit.trashed')}</span> : null}
        {hit.href === null ? <span>{t('s6b.search.hit.noLink')}</span> : null}
      </p>
    </>
  )
  const className = 'panel block w-full text-start'
  if (hit.href === null) return <div className={className}>{body}</div>
  const join = hit.href.includes('?') ? '&' : '?'
  const href =
    hit.kind === 'attachment' ? hit.href : `${hit.href}${join}q=${encodeURIComponent(query)}`
  return (
    <Link href={href} className={`${className} transition-colors hover:border-indigo-400/60`}>
      {body}
    </Link>
  )
}

function Group({ group, query, t }: { group: ResultGroupView; query: string; t: T }) {
  return (
    <section aria-label={t(group.labelKey)} className="space-y-2">
      <h2 className="flex items-baseline justify-between text-sm font-semibold">
        <span>{t(group.labelKey)}</span>
        <span className="text-xs font-normal text-tertiary">
          {t('s6b.search.count', { shown: group.hits.length, matched: group.matched })}
        </span>
      </h2>
      <div className="space-y-2">
        {group.hits.map((hit) => (
          <HitRow key={`${hit.kind}:${hit.id}`} hit={hit} query={query} t={t} />
        ))}
      </div>
      {group.truncated ? (
        <p role="note" className="text-xs text-tertiary">
          {t('s6b.search.truncated', { shown: group.hits.length, matched: group.matched })}
        </p>
      ) : null}
    </section>
  )
}

/** The handwriting switch: which notebooks may be searched, and how many of their pages are recognized. */
function InkPanel({ t }: { t: T }) {
  const client = useQueryClient()
  const [failed, setFailed] = useState(false)
  const owners = useQuery({
    queryKey: ['search-ink-owners'],
    queryFn: () => apiGet<{ owners: InkOwner[] }>('/api/search/ink'),
  })
  async function toggle(owner: InkOwner) {
    setFailed(false)
    try {
      await apiSend('/api/search/ink', 'PUT', {
        ownerType: owner.ownerType,
        ownerId: owner.ownerId,
        enabled: !owner.optedIn,
      })
      await client.invalidateQueries({ queryKey: ['search-ink-owners'] })
      await client.invalidateQueries({ queryKey: ['library-search'] })
    } catch {
      setFailed(true)
    }
  }
  const list = owners.data?.owners ?? []
  return (
    <details className="rounded-lg border border-neutral-200 p-3 text-sm dark:border-(--hub-border)">
      <summary className="cursor-pointer font-medium">{t('s6b.search.ink.title')}</summary>
      <p className="mt-2 text-xs text-tertiary">{t('s6b.search.ink.hint')}</p>
      {owners.isSuccess && list.length === 0 ? (
        <p className="mt-2 text-xs text-tertiary">{t('s6b.search.ink.none')}</p>
      ) : null}
      <ul className="mt-2 space-y-2">
        {list.map((owner) => {
          const name = owner.ownerId
          return (
            <li key={`${owner.ownerType}:${owner.ownerId}`} className="flex items-center gap-3">
              <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  id={`ink-opt-${owner.ownerType}-${owner.ownerId}`}
                  type="checkbox"
                  checked={owner.optedIn}
                  onChange={() => void toggle(owner)}
                />
              </label>
              <label htmlFor={`ink-opt-${owner.ownerType}-${owner.ownerId}`} className="flex-1">
                <span className="block">{t('s6b.search.ink.enable', { name })}</span>
                <span className="block text-xs text-tertiary">
                  {t('s6b.search.ink.owner', {
                    name,
                    recognized: owner.recognized,
                    pages: owner.pages,
                  })}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      {failed ? (
        <p role="alert" className="mt-2 text-xs text-danger-text">
          {t('s6b.search.ink.error')}
        </p>
      ) : null}
    </details>
  )
}

export function LibrarySearch({
  query,
  onQuery,
}: {
  query: string
  /** Replace the page's query text; the page runs it. */
  onQuery(next: string): void
}) {
  const { t } = useAppTranslator()
  const [state, setState] = useState<HighlightStateFilter>('all')
  const [kind, setKind] = useState<KindChoice>('all')
  const text = query.trim()
  const result = useQuery<LibraryResponse>({
    queryKey: ['library-search', text, state, kind],
    queryFn: () =>
      apiGet<LibraryResponse>('/api/search/library', {
        q: text,
        state,
        kind: kind === 'all' ? undefined : kind,
      }),
    enabled: text !== '',
  })
  const data = result.data
  const stateKey = data?.state ?? (text === '' ? 'idle' : null)

  return (
    <div className="space-y-4">
      <Panel>
        <div className="space-y-3">
          <ChipPicker
            label={t('s6b.search.kind.legend')}
            items={KINDS.map((value) => ({
              value,
              label: value === 'all' ? t('s6b.search.kind.all') : t(KIND_LABEL[value] as string),
            }))}
            value={kind}
            onChange={(next) => setKind(next as typeof kind)}
          />
          <ChipPicker
            label={t('s6b.search.highlights.legend')}
            items={STATES.map((value) => ({ value, label: t(`s6b.search.highlights.${value}`) }))}
            value={state}
            onChange={(next) => setState(next as typeof state)}
          />
          <InkPanel t={t} />
        </div>
      </Panel>

      {result.isError ? (
        <Callout tone="danger" title={t('s6b.search.error')}>
          <button type="button" className="underline" onClick={() => void result.refetch()}>
            {t('s6b.search.retry')}
          </button>
        </Callout>
      ) : null}

      {stateKey === 'idle' || stateKey === 'too-short' ? (
        <EmptyState
          title={t(stateKey === 'idle' ? 'l6.search.state.idle' : 'l6.search.state.too-short')}
          icon={<Search className="h-10 w-10 text-faint" />}
        />
      ) : null}
      {result.isFetching && !data && text !== '' ? <Skeleton className="h-16 w-full" /> : null}

      {data ? (
        <div className="space-y-4" data-state={data.state}>
          {data.state === 'building' ? (
            <Callout tone="neutral">
              {t(
                `s6b.search.state.building.${data.indexState === 'missing' ? 'missing' : 'building'}`,
              )}
            </Callout>
          ) : null}
          {data.state === 'timeout' ? (
            <Callout tone="neutral">
              {t('s6b.search.state.timeout', { kinds: kindList(data.pendingKinds, t) })}
            </Callout>
          ) : null}
          {data.state === 'partial' ? (
            <Callout tone="neutral">
              {t('s6b.search.state.partial', { kinds: kindList(data.pendingKinds, t) })}
            </Callout>
          ) : null}
          {data.skippedKinds.length > 0 ? (
            <p className="text-xs text-tertiary">
              {t('s6b.search.skipped', { kinds: kindList(data.skippedKinds, t) })}
            </p>
          ) : null}
          {data.line.map((item) => (
            <p key={item.key + item.value} className="text-xs text-tertiary">
              {t(item.key, { value: item.value })}
            </p>
          ))}
          {data.unapplied.length > 0 ? (
            <p className="text-xs text-tertiary">
              {t('s6b.search.unapplied', { list: data.unapplied.join(', ') })}
            </p>
          ) : null}

          {data.state === 'no-match' ? (
            <EmptyState
              title={t('l6.search.state.no-match')}
              icon={<Search className="h-10 w-10 text-faint" />}
            >
              <div className="flex flex-wrap justify-center gap-2">
                {data.actions.includes('l6.search.action.titlesOnly') ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onQuery(`title:"${text.replace(/"/g, '')}"`)}
                  >
                    {t('l6.search.action.titlesOnly')}
                  </button>
                ) : null}
                {data.actions.includes('l6.search.action.insideDocument') ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onQuery(`${text} title:""`)}
                  >
                    {t('l6.search.action.insideDocument')}
                  </button>
                ) : null}
              </div>
            </EmptyState>
          ) : null}

          {data.groups.map((group) => (
            <Group key={group.kind} group={group} query={text} t={t} />
          ))}

          {data.inkCountLineKey ? (
            <p className="text-xs text-tertiary">
              {t(data.inkCountLineKey, { count: data.inkUnrecognized })}
            </p>
          ) : null}
          <p className="text-xs text-tertiary">{t('s6b.search.privacy.local')}</p>
        </div>
      ) : null}
    </div>
  )
}
