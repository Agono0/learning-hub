'use client'

/**
 * The deep view of the device report (`/diagnostics/platform-edges`, T5).
 *
 * One engine, two screens: `@learning-hub/core/platform-report` computes every row from the
 * platform rule module that owns the behaviour, and `/settings/device` shows the same rows as what
 * a person needs to know about their own device. This screen is the other audience — someone
 * debugging — so it shows the same sections with the row ids and each row's tone, and it adds the
 * find box over exactly the rows it draws.
 *
 * Nothing here restates a rule, and no rule is computed twice: the snapshot comes from the same
 * reader `/settings/device` uses, and the sections come from the same builder.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  buildDeviceReport,
  deviceReportRowCount,
  findInReport,
  nextReportMatch,
  type DeviceSection,
  type DeviceSnapshot,
} from '@learning-hub/core/platform-edge-report'
import { Search } from 'lucide-react'
import { Badge, Button, EmptyState, PageHeader, TextField } from '@/ui'
import { readDevice } from '@/components/PlatformDevicePanel'
import { useStoredSetting } from '@/lib/settings-store'
import { tKnown } from '@/lib/t-known'
import { useAppTranslator } from '@/lib/use-app-translator'
import './diagnostics-lane-catalogs'

/** Every tone the report can carry. An unknown tone falls back to `note`, never to a raw token. */
const TONE_KEY = {
  ok: 't5.edges.tone.ok',
  note: 't5.edges.tone.note',
  limit: 't5.edges.tone.limit',
} as const

export function PlatformEdgeReport() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [snapshot, setSnapshot] = useState<DeviceSnapshot | null>(null)
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState(-1)

  useEffect(() => {
    let cancelled = false
    void readDevice(locale).then((next) => {
      if (!cancelled) setSnapshot(next)
    })
    return () => {
      cancelled = true
    }
  }, [locale])

  const sections = useMemo<DeviceSection[]>(
    () => (snapshot ? buildDeviceReport(snapshot) : []),
    [snapshot],
  )

  const found = useMemo(() => findInReport(sections, query), [sections, query])
  const keep = query.trim() === '' ? null : new Set(found.matches.map((match) => match.blockId))
  const shown = useMemo(
    () =>
      keep === null
        ? sections
        : sections
            .map((section) => ({
              ...section,
              rows: section.rows.filter((row) => keep.has(`${section.id}.${row.id}`)),
            }))
            .filter((section) => section.rows.length > 0),
    [sections, keep],
  )

  const activeId = current >= 0 ? (found.matches[current]?.blockId ?? null) : null
  const reportRef = useRef<HTMLDivElement>(null)
  // Next and Previous move the highlight; scroll the active row into view so it is not off-screen.
  useEffect(() => {
    if (!activeId) return
    reportRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView?.({ block: 'center' })
  }, [activeId])
  const rows = deviceReportRowCount(sections)

  const step = (delta: 1 | -1) => setCurrent(nextReportMatch(found.total, current, delta))

  return (
    <div ref={reportRef} className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<Search className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('t5.edges.title')}
        subtitle={t('t5.edges.subtitle')}
      />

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
        <Button variant="secondary" onClick={() => step(-1)} disabled={found.total === 0}>
          {t('t5.edges.find.previous')}
        </Button>
        <Button variant="secondary" onClick={() => step(1)} disabled={found.total === 0}>
          {t('t5.edges.find.next')}
        </Button>
        <span className="text-sm text-secondary" role="status" aria-live="polite">
          {query.trim() !== ''
            ? t('t5.edges.find.count', { count: found.total })
            : t('t5.edges.find.idle', { count: rows })}
        </span>
      </div>

      {snapshot ? (
        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">{t('t5.edges.fact.shell', { value: snapshot.shell })}</Badge>
          <Badge tone="neutral">
            {t('t5.edges.fact.form', { value: String(snapshot.viewportWidthPx) })}
          </Badge>
          <Badge tone="neutral">
            {t('t5.edges.fact.direction', { value: snapshot.rtl ? 'rtl' : 'ltr' })}
          </Badge>
          <Badge tone="neutral">{t('t5.edges.fact.rows', { count: rows })}</Badge>
        </div>
      ) : (
        <p className="text-sm text-secondary">{t('t5.edges.loading')}</p>
      )}

      {snapshot && shown.length === 0 ? (
        <EmptyState title={t('t5.edges.empty.title')} body={t('t5.edges.empty.body')} />
      ) : null}

      <div className="flex flex-col gap-6">
        {shown.map((section) => (
          <section key={section.id} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-strong">{t(section.titleKey)}</h2>
            <p className="text-xs text-tertiary">{t(section.subtitleKey)}</p>
            <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 dark:divide-(--hub-border) dark:border-(--hub-border)">
              {section.rows.map((row) => {
                const id = `${section.id}.${row.id}`
                return (
                  <li
                    key={id}
                    aria-current={id === activeId ? 'true' : undefined}
                    className={
                      'flex flex-wrap items-baseline gap-2 px-4 py-2 text-sm ' +
                      (id === activeId ? 'bg-hub-accent-soft' : '')
                    }
                  >
                    <span className="text-secondary">{t(row.labelKey)}</span>
                    <code className="ms-auto font-mono text-xs text-strong">{row.value}</code>
                    <span className="text-10 text-tertiary">
                      {tKnown(t, TONE_KEY, row.tone, 't5.edges.tone.note')}
                    </span>
                    <span className="font-mono text-10 text-tertiary">{id}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
