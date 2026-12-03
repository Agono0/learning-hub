'use client'

/**
 * The platform edge report on screen (T5, `/diagnostics/platform-edges`).
 *
 * The screen answers one question: what is this device, and which platform edge rules is the app
 * applying to it right now. The verdicts are not written here — they come from
 * `@learning-hub/core/platform-edge-report`, which asks each rule module. This component measures
 * the surface (width, pointer, direction, locale), asks the route for the report, and renders it.
 *
 * Two behaviours make it a working screen rather than a wall of text:
 *
 * - Find, through the same block finder the page reader uses: a query narrows the rows, the count
 *   line says how many matched, and previous/next step through them in reading order.
 * - Rows the reader may not read are dropped before they reach the list, through the search
 *   permission filter: developer-edge rows are for an internal build only.
 */
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { countMessageKey, findInBlocks, nextMatch } from '@learning-hub/core/search/page-find'
import { visibleResults } from '@learning-hub/core/search/visibility'
import type { EdgeReport } from '@learning-hub/core/platform-edge-report'
import { Search } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, TextField } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

interface EdgeResponse {
  report: EdgeReport
}

interface SurfaceFacts {
  width: number
  pointer: 'fine' | 'coarse' | 'none'
  keyboard: boolean
}

interface Row {
  id: string
  sectionId: string
  key: string
  value: string
  text: string
  pageId: string | null
}

/** The device facts only the browser can measure. */
function measureSurface(): SurfaceFacts {
  if (typeof window === 'undefined') return { width: 1280, pointer: 'fine', keyboard: false }
  const fine = window.matchMedia('(any-pointer: fine)').matches
  const coarse = window.matchMedia('(any-pointer: coarse)').matches
  return {
    width: Math.round(window.innerWidth),
    pointer: coarse && !fine ? 'coarse' : fine ? 'fine' : 'none',
    keyboard: fine,
  }
}

/** Developer-edge rows belong to an internal build; every other row is readable. */
const INTERNAL_PAGE = 'internal'

export function PlatformEdgeReport() {
  const locale = useStoredSetting<string>('language.locale')
  const direction = useStoredSetting<string>('language.direction-override')
  const { t } = createTranslator(locale)
  const [surface, setSurface] = useState<SurfaceFacts>(measureSurface)
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState(-1)

  useEffect(() => {
    const onResize = () => setSurface(measureSurface())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const rtl = direction === 'rtl'
  const report = useQuery({
    queryKey: ['diagnostics', 'platform-edges', surface, rtl, locale],
    queryFn: () =>
      apiGet<EdgeResponse>(
        `/api/diagnostics/platform-edges?w=${surface.width}&pointer=${surface.pointer}` +
          `&keyboard=${surface.keyboard ? 1 : 0}&dir=${rtl ? 'rtl' : 'ltr'}` +
          `&lang=${encodeURIComponent(locale)}`,
      ),
  })

  const internalBuild = process.env.NODE_ENV !== 'production'

  const { order, groups } = useMemo(() => {
    const data = report.data?.report
    if (!data) return { order: null, groups: [] as Array<[string, Row[]]> }
    const rows: Row[] = data.sections.flatMap((section) =>
      section.rows.map((row) => ({
        id: `${section.id}:${row.key}`,
        sectionId: section.id,
        key: row.key,
        value: row.value,
        text: `${t(row.key)} ${row.value}`,
        pageId: row.internal ? INTERNAL_PAGE : null,
      })),
    )
    const readable = visibleResults(rows, {
      canReadPage: (pageId: string) => pageId !== INTERNAL_PAGE || internalBuild,
    })
    const found = findInBlocks(
      readable.map((row) => ({ id: row.id, text: row.text })),
      query,
      { ignoreDiacritics: true },
    )
    const keep = query.trim() === '' ? null : new Set(found.matches.map((m) => m.blockId))
    const bySection = new Map<string, Row[]>()
    for (const row of readable) {
      if (keep && !keep.has(row.id)) continue
      const list = bySection.get(row.sectionId) ?? []
      list.push(row)
      bySection.set(row.sectionId, list)
    }
    return { order: found, groups: [...bySection.entries()] as Array<[string, Row[]]> }
  }, [report.data, query, internalBuild, t])

  const activeRowId = order && current >= 0 ? (order.matches[current]?.blockId ?? null) : null

  const step = (delta: 1 | -1) => {
    if (!order) return
    setCurrent(nextMatch(order.total, current, delta))
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<Search className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('t5.edges.title')}
        subtitle={t('t5.edges.subtitle')}
      />

      {report.isError ? <Callout tone="warning">{t('t5.edges.error')}</Callout> : null}

      <div className="flex flex-wrap items-end gap-3">
        <TextField
          label={t('t5.edges.find.label')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setCurrent(-1)
          }}
          placeholder={t('t5.edges.find.placeholder')}
        />
        <Button variant="secondary" onClick={() => step(-1)} disabled={!order || order.total === 0}>
          {t('t5.edges.find.previous')}
        </Button>
        <Button variant="secondary" onClick={() => step(1)} disabled={!order || order.total === 0}>
          {t('t5.edges.find.next')}
        </Button>
        <span className="text-sm text-secondary" role="status" aria-live="polite">
          {order && query.trim() !== ''
            ? t(countMessageKey(order, query), { count: order.total })
            : t('collab.find.idle')}
        </span>
      </div>

      {report.data ? (
        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">{t('t5.edges.fact.os', { value: report.data.report.os })}</Badge>
          <Badge tone="neutral">
            {t('t5.edges.fact.form', { value: report.data.report.formFactor })}
          </Badge>
          <Badge tone="neutral">
            {t('t5.edges.fact.pointer', { value: report.data.report.pointer })}
          </Badge>
          <Badge tone="neutral">
            {t('t5.edges.fact.direction', { value: report.data.report.direction })}
          </Badge>
          <Badge tone="neutral">{t('t5.edges.fact.rows', { count: report.data.report.rowCount })}</Badge>
        </div>
      ) : null}

      {report.isLoading ? <p className="text-sm text-secondary">{t('t5.edges.loading')}</p> : null}

      {!report.isLoading && groups.length === 0 ? (
        <EmptyState title={t('t5.edges.empty.title')} body={t('t5.edges.empty.body')} />
      ) : null}

      <div className="flex flex-col gap-6">
        {groups.map(([sectionId, rows]) => (
          <section key={sectionId} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-strong">{t(`t5.edges.section.${sectionId}`)}</h2>
            <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 dark:divide-(--hub-border) dark:border-(--hub-border)">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className={
                    'flex flex-wrap items-baseline gap-2 px-4 py-2 text-sm ' +
                    (row.id === activeRowId ? 'bg-accent/10' : '')
                  }
                >
                  <span className="text-secondary">{t(row.key)}</span>
                  <code className="ms-auto font-mono text-xs text-strong">{row.value}</code>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
