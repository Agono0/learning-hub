'use client'

/**
 * The course catalogue (?level=&language=&hours=&lang=): the filters are the fields the courses actually
 * store, the order is course order and the page says so, and an empty result names the filter that
 * emptied it instead of showing an empty grid.
 *
 * The filters live in the URL, so a filtered view can be shared. The link carries no learner id: the
 * catalogue is the same for everyone and nobody's progress reorders it.
 */
import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import type { ZodType } from 'zod'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

import type {
  CatalogueFilters,
  CatalogueResult,
  CourseLevel,
  HoursBandId,
} from '@learning-hub/core/course-path'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LoadFailure } from '@/ui/LoadFailure'
import { MotionSurface } from '@/motion'
import '../courses-lane-catalogs'

/**
 * The bounds a band label needs. Each band key names the bound it uses, so a band without a lower or
 * an upper edge passes only the one it has and the numeral follows the reader's numeral setting.
 */
function bandParams(band: { min?: number; max?: number }): Record<string, number> {
  const params: Record<string, number> = {}
  if ('min' in band && typeof band.min === 'number') params.min = band.min
  if ('max' in band && typeof band.max === 'number') params.max = band.max
  return params
}

interface CatalogueResponse extends CatalogueResult {
  levels: readonly CourseLevel[]
  bands: readonly { id: HoursBandId; label: string; min?: number; max?: number }[]
  languages: string[]
}

/**
 * The catalogue's body, checked at the boundary (rule 5: zod at every boundary). `apiGet<T>` is a
 * type assertion, so a 200 was taken as a CatalogueResponse and the first render read `count` and
 * mapped `rows`: a body without `rows` threw inside the page and took the whole catalogue down
 * instead of landing on the page's own error line.
 *
 * Only the fields this page reads are modelled. Row shapes inside `rows` are not: the defect is the
 * top-level dereference, and a row contract that drifts is a different failure with a different fix.
 */
type CatalogueResponseShape = { [K in keyof CatalogueResponse]: unknown }

/**
 * The schema is built on first use, not at import.
 *
 * `zod` is a heavy package and this is a page: importing it at module scope put it in the route's
 * eager bundle (`check:perf` flagged it: zod direct, 3 routes). It is needed only when a response
 * comes back, so it is imported then and kept for the next load.
 */
let schemaPromise: Promise<ZodType<CatalogueResponseShape>> | null = null
function catalogueResponseSchema(): Promise<ZodType<CatalogueResponseShape>> {
  schemaPromise ??= import('zod').then(({ z }) =>
    z.object({
      count: z.number(),
      rows: z.array(z.unknown()),
      levels: z.array(z.unknown()),
      bands: z.array(z.unknown()),
      languages: z.array(z.unknown()),
      emptyReason: z.object({ kind: z.string() }).nullable().optional(),
    }),
  )
  return schemaPromise
}

const CATALOGUE_WAIT_MS = 20000

function Catalogue() {
  const router = useRouter()
  const params = useSearchParams()
  const langParam = params.get('lang')
  // `?lang=` is an explicit override only; otherwise the reader's stored locale applies.
  const t = useAppTranslator(langParam === 'ar' || langParam === 'en' ? langParam : undefined)
  const filters = useMemo(
    () => ({
      level: (params.get('level') as CourseLevel | null) ?? undefined,
      language: params.get('language') ?? undefined,
      hours: (params.get('hours') as HoursBandId | null) ?? undefined,
    }),
    [params],
  )
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [data, setData] = useState<CatalogueResponse | null>(null)
  const [failure, setFailure] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // `attempt` is the retry trigger, not a value this reads: bumping it is how the error line
    // asks for the catalogue again.
    void attempt
    let alive = true
    setStatus('loading')
    // A request that never settles would leave the page on "Loading" with no way out. After the wait
    // the page shows the failure and its retry; a late answer still replaces it.
    const watchdog = setTimeout(() => {
      if (alive) setStatus('error')
    }, CATALOGUE_WAIT_MS)
    const query: Record<string, string> = {}
    if (filters.level) query.level = filters.level
    if (filters.language) query.language = filters.language
    if (filters.hours) query.hours = filters.hours
    apiGet<CatalogueResponse>('/api/curriculum/courses/catalogue', query)
      .then(async (res) => {
        if (!alive) return
        const schema = await catalogueResponseSchema()
        if (!alive) return
        if (!schema.safeParse(res).success) {
          // A body the page cannot read is a failed load, not an empty catalogue.
          setStatus('error')
          return
        }
        setData(res)
        setStatus('ready')
      })
      .catch((err: unknown) => {
        if (alive) {
          setFailure(err)
          setStatus('error')
        }
      })
      .finally(() => clearTimeout(watchdog))
    return () => {
      alive = false
      clearTimeout(watchdog)
    }
  }, [filters, attempt])

  const setFilter = useCallback(
    (key: keyof CatalogueFilters, value: string) => {
      const next = new URLSearchParams(params.toString())
      if (value === '') next.delete(key)
      else next.set(key, value)
      const query = next.toString()
      router.replace(`/courses/catalogue${query ? `?${query}` : ''}`)
    },
    [params, router],
  )

  const emptyMessage = () => {
    if (!data?.emptyReason) return t.t('l9.catalogue.empty')
    const reason = data.emptyReason
    if (reason.kind === 'level') return t.t('l9.catalogue.empty.level', { level: reason.level })
    if (reason.kind === 'language')
      return t.t('l9.catalogue.empty.language', { language: reason.language })
    if (reason.kind === 'hours') return t.t('l9.catalogue.empty.hours', { band: reason.hours })
    return t.t('l9.catalogue.empty.combination')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6" dir={t.dir}>
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">{t.t('l9.catalogue.title')}</h1>
        <p className="text-sm text-tertiary">{t.t('l9.catalogue.order')}</p>
      </header>

      <div className="flex flex-wrap items-end gap-3" data-testid="catalogue-filters">
        <label className="text-sm">
          {t.t('l9.catalogue.level')}
          <select
            className="input ms-2"
            disabled={status !== 'ready'}
            value={filters.level ?? ''}
            onChange={(event) => setFilter('level', event.target.value)}
          >
            <option value="">{t.t('l9.catalogue.any')}</option>
            {(data?.levels ?? []).map((level) => (
              <option key={level} value={level}>
                {t.t(`l9.catalogue.level.${level}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          {t.t('l9.catalogue.language')}
          <select
            className="input ms-2"
            disabled={status !== 'ready'}
            value={filters.language ?? ''}
            onChange={(event) => setFilter('language', event.target.value)}
          >
            <option value="">{t.t('l9.catalogue.any')}</option>
            {(data?.languages ?? []).map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          {t.t('l9.catalogue.hours')}
          <select
            className="input ms-2"
            disabled={status !== 'ready'}
            value={filters.hours ?? ''}
            onChange={(event) => setFilter('hours', event.target.value)}
          >
            <option value="">{t.t('l9.catalogue.any')}</option>
            {(data?.bands ?? []).map((band) => (
              <option key={band.id} value={band.id}>
                {t.t(`l9.catalogue.band.${band.id}`, bandParams(band))}
              </option>
            ))}
          </select>
        </label>
      </div>

      {status === 'loading' ? (
        <p className="text-sm text-tertiary" data-testid="catalogue-loading">
          {t.t('l9.catalogue.loading')}
        </p>
      ) : null}
      {status === 'error' ? (
        <div data-testid="catalogue-error">
          <LoadFailure
            error={failure}
            what={t.t('l9.catalogue.title')}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        </div>
      ) : null}

      {status === 'ready' && data ? (
        data.count === 0 ? (
          <p className="text-sm text-secondary" data-testid="catalogue-empty">
            {emptyMessage()}
          </p>
        ) : (
          <>
            <p className="text-sm text-secondary" data-testid="catalogue-count">
              {t.t('l9.catalogue.count', { count: data.count })}
            </p>
            <ol className="space-y-2" data-testid="catalogue-rows">
              {data.rows.map((row) => (
                <li key={row.id} className="rounded border border-[var(--border-subtle)] p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link
                      prefetch={false}
                      className="text-sm font-medium underline"
                      href={`/courses/course?id=${row.id}`}
                    >
                      {row.title}
                    </Link>
                    <span className="text-xs text-tertiary">
                      {row.level
                        ? t.t(`l9.catalogue.level.${row.level}`)
                        : t.t('l9.catalogue.level.none')}
                      {' · '}
                      {row.languageNotStated ? t.t('l9.catalogue.language.none') : row.language}
                      {' · '}
                      {row.noEstimate || row.estHours == null
                        ? t.t('l9.catalogue.hours.none')
                        : t.t('l9.catalogue.hours.estimate', { hours: row.estHours })}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )
      ) : null}
    </div>
  )
}

export default function CataloguePage() {
  return (
    <Suspense fallback={null}>
      <MotionSurface id="courses.catalogue">
        <Catalogue />
      </MotionSurface>
    </Suspense>
  )
}
