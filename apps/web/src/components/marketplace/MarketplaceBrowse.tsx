'use client'

/**
 * Marketplace browse (MKT-300, MKT-303): search, combinable filters shown as removable chips, an explicit sort
 * control, a 24-item grid with "load more", and the offline behaviour: the last catalog page is cached, shown
 * with a stale banner and a Retry, and install buttons are disabled while it is not live.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { RefreshCw, Search, WifiOff, X } from 'lucide-react'
import { Button, Callout, EmptyState, SelectField, Skeleton, TextField, Toggle } from '@/ui'
import { apiGet } from '@/lib/transport'
import {
  DEFAULT_FILTERS,
  browseUrl,
  readCatalogCache,
  writeCatalogCache,
  type BrowseFilters,
  type BrowseItem,
  type BrowseResponse,
} from '@/lib/marketplace-client'
import { ListingCard } from './ListingCard'
import './marketplace-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

const SORTS = ['newest', 'installed', 'updated', 'name'] as const

export function MarketplaceBrowse({ t, onOpen }: { t: T; onOpen: (id: string) => void }) {
  const [filters, setFilters] = useState<BrowseFilters>(DEFAULT_FILTERS)
  const [debounced, setDebounced] = useState(filters)
  const [data, setData] = useState<BrowseResponse | null>(null)
  const [extra, setExtra] = useState<BrowseItem[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [stale, setStale] = useState(false)
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(filters), 200)
    return () => clearTimeout(id)
  }, [filters])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiGet<BrowseResponse>(browseUrl(debounced))
      setData(res)
      setExtra([])
      setCursor(res.nextCursor)
      setStale(false)
      const isDefault = JSON.stringify(debounced) === JSON.stringify(DEFAULT_FILTERS)
      if (isDefault) writeCatalogCache('default', String(res.total), res)
    } catch {
      const cached = readCatalogCache()
      if (cached) {
        setData(cached.res)
        setExtra([])
        setCursor(null)
        setStale(true)
      } else {
        setData(null)
        setStale(true)
      }
    } finally {
      setLoading(false)
    }
  }, [debounced])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const online = () => void load()
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  }, [load])

  async function loadMore() {
    if (!cursor) return
    setMore(true)
    try {
      const res = await apiGet<BrowseResponse>(browseUrl(debounced, cursor))
      setExtra((prev) => [...prev, ...res.items])
      setCursor(res.nextCursor)
    } finally {
      setMore(false)
    }
  }

  // `data.items` is spread and then mapped, so a body that carries the key without a list would
  // throw before the empty state could render.
  const items = useMemo(
    () => (data ? [...(Array.isArray(data.items) ? data.items : []), ...extra] : []),
    [data, extra],
  )
  const set = <K extends keyof BrowseFilters>(key: K, value: BrowseFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }))

  const chips: Array<{ id: string; label: string; clear: () => void }> = []
  if (filters.q.trim())
    chips.push({ id: 'q', label: `“${filters.q.trim()}”`, clear: () => set('q', '') })
  if (filters.source)
    chips.push({
      id: 'source',
      label: t(`marketplace.source.${filters.source}`),
      clear: () => set('source', ''),
    })
  if (filters.arabic)
    chips.push({
      id: 'arabic',
      label: t('marketplace.filter.arabic'),
      clear: () => set('arabic', false),
    })
  if (filters.aa)
    chips.push({ id: 'aa', label: t('marketplace.filter.aa'), clear: () => set('aa', false) })
  if (filters.license)
    chips.push({
      id: 'license',
      label: t(`marketplace.license.${filters.license}`),
      clear: () => set('license', ''),
    })
  if (filters.recent)
    chips.push({
      id: 'recent',
      label: t('marketplace.filter.recent', { days: filters.recent }),
      clear: () => set('recent', 0),
    })

  return (
    <div className="space-y-4">
      {stale && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] bg-amber-500/15 px-3 py-2 text-sm text-status-warning-text"
        >
          <span className="inline-flex items-center gap-2">
            <WifiOff size={16} aria-hidden />
            {data
              ? t('marketplace.stale.banner', {
                  time:
                    formatMoment(new Date(data.fetchedAt), currentAppLocale(), 'date-time') ?? '',
                })
              : t('marketplace.stale.none')}
          </span>
          <Button
            variant="secondary"
            icon={<RefreshCw size={14} aria-hidden />}
            onClick={() => void load()}
          >
            {t('marketplace.stale.retry')}
          </Button>
        </div>
      )}

      <div className="panel space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <TextField
              label={t('marketplace.search.label')}
              type="search"
              value={filters.q}
              placeholder={t('marketplace.search.placeholder')}
              onChange={(e) => set('q', e.target.value)}
            />
          </div>
          <SelectField
            label={t('marketplace.sort.label')}
            value={filters.sort}
            onChange={(e) => set('sort', e.target.value as BrowseFilters['sort'])}
          >
            {SORTS.map((s) => (
              <option key={s} value={s}>
                {t(`marketplace.sort.${s}`)}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Toggle
            label={t('marketplace.filter.arabic')}
            checked={filters.arabic}
            onChange={(v: boolean) => set('arabic', v)}
          />
          <Toggle
            label={t('marketplace.filter.aa')}
            checked={filters.aa}
            onChange={(v: boolean) => set('aa', v)}
          />
          <SelectField
            label={t('marketplace.filter.source')}
            value={filters.source}
            onChange={(e) => set('source', e.target.value)}
          >
            <option value="">{t('marketplace.filter.any')}</option>
            {['builtin', 'own', 'imported'].map((s) => (
              <option key={s} value={s}>
                {t(`marketplace.source.${s}`)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('marketplace.filter.license')}
            value={filters.license}
            onChange={(e) => set('license', e.target.value)}
          >
            <option value="">{t('marketplace.filter.any')}</option>
            {['cc0', 'cc-by', 'all-rights'].map((s) => (
              <option key={s} value={s}>
                {t(`marketplace.license.${s}`)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('marketplace.filter.recency')}
            value={String(filters.recent)}
            onChange={(e) => set('recent', Number(e.target.value))}
          >
            <option value="0">{t('marketplace.filter.any')}</option>
            {[7, 30, 90].map((d) => (
              <option key={d} value={d}>
                {t('marketplace.filter.recent', { days: d })}
              </option>
            ))}
          </SelectField>
        </div>
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label={t('marketplace.chips.label')}>
            {chips.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={c.clear}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-600/15 px-2.5 py-1 text-xs font-medium text-ac-text"
                  aria-label={t('marketplace.chips.remove', { filter: c.label })}
                >
                  {c.label} <X size={12} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {data && data.total > 0 ? (
        <p className="text-xs text-secondary" aria-live="polite">
          {t('marketplace.results.count', {
            count: data.total,
            sort: t(`marketplace.sort.${data.sort}`),
          })}
        </p>
      ) : null}

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Search size={20} aria-hidden />}
          title={t('marketplace.empty.title')}
          action={
            data?.suggestRemove ? (
              <Button
                variant="secondary"
                onClick={() => {
                  const k = data.suggestRemove!.key
                  setFilters((f) => ({
                    ...f,
                    ...(k === 'q'
                      ? { q: '' }
                      : k === 'arabic'
                        ? { arabic: false }
                        : k === 'aa'
                          ? { aa: false }
                          : k === 'license'
                            ? { license: '' }
                            : k === 'source'
                              ? { source: '' }
                              : k === 'recentDays'
                                ? { recent: 0 }
                                : {}),
                  }))
                }}
              >
                {t('marketplace.empty.suggest', { filter: data.suggestRemove.key })}
              </Button>
            ) : undefined
          }
        >
          {chips.length > 0
            ? t('marketplace.empty.filters', { filters: chips.map((c) => c.label).join(', ') })
            : t('marketplace.empty.none')}
        </EmptyState>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id} className="flex">
                <ListingCard
                  item={item}
                  installedVersion={data?.installs[item.id]}
                  t={t}
                  onOpen={onOpen}
                />
              </li>
            ))}
          </ul>
          {cursor && (
            <div className="flex justify-center">
              <Button variant="secondary" loading={more} onClick={() => void loadMore()}>
                {t('marketplace.more')}
              </Button>
            </div>
          )}
        </>
      )}
      {data && stale && <Callout tone="neutral">{t('marketplace.stale.installOff')}</Callout>}
    </div>
  )
}
