'use client'

/**
 * Diagnostics — one entry point for the screens that describe the app to itself.
 *
 * The spec-honesty panel and the capacity console each answer a question a maintainer asks about the
 * whole system, and both were reachable only by typing a URL. This page is the place they hang off,
 * and it is what the navigation entry points at. Each card says what the screen answers and when it
 * was last measured, so nobody opens a screen to find out whether it has data.
 *
 * Copy is catalog keys in both interface languages, and the measurement line is assembled from the
 * numbers the screen's own route returns rather than restated here.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { type createTranslator } from '@learning-hub/core/i18n'
import Link from 'next/link'
import {
  ArrowRight,
  Activity,
  Copy,
  FileWarning,
  Flag,
  Gauge,
  HardDriveDownload,
  Languages,
  Link2Off,
  ListChecks,
  MonitorSmartphone,
  Server,
  ShieldAlert,
} from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { PageHeader } from '@/ui'
import { PlatformServerPanel } from '@/components/PlatformServerPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import './diagnostics-lane-catalogs'

interface HonestySummary {
  measuredAt: string
  commit: string
  counts: { files: number; dangling: number; duplicates: number; pinned: number }
}

interface CapacitySummary {
  measuredAt: string
  source: 'database-statistics' | 'fixture'
  measurements: Array<{ table: string; rowEstimate: number; sizeBytes: number }>
  flags: Array<{ table: string }>
}

interface LinkSummary {
  summary: { cards: number; bullets: number; total: number; reachedLimit: boolean }
}

type Translate = ReturnType<typeof createTranslator>['t']

/** How long ago a measurement was written, in the reader's words. */
function ago(iso: string, t: Translate): string {
  const at = Date.parse(iso)
  if (Number.isNaN(at)) return t('diagnostics.hub.when.never')
  const minutes = Math.round((Date.now() - at) / 60_000)
  if (minutes < 1) return t('diagnostics.hub.when.justNow')
  if (minutes < 60) return t('diagnostics.hub.when.minutes', { count: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('diagnostics.hub.when.hours', { count: hours })
  return t('diagnostics.hub.when.days', { count: Math.round(hours / 24) })
}

export default function DiagnosticsPage() {
  const { t } = useAppTranslator()
  const honesty = useQuery({
    queryKey: ['diagnostics', 'spec-honesty'],
    queryFn: () => apiGet<HonestySummary>('/api/diagnostics/spec-honesty'),
  })
  const capacity = useQuery({
    queryKey: ['diagnostics', 'capacity'],
    queryFn: () => apiGet<CapacitySummary>('/api/diagnostics/capacity'),
  })
  const links = useQuery({
    queryKey: ['diagnostics', 'note-card-links'],
    queryFn: () => apiGet<LinkSummary>('/api/diagnostics/note-card-links'),
  })
  // The integrity card does not read on mount: its check is a full scan of the database, so opening
  // the hub must not start one. The card says so until its own screen runs the check.
  const integrityLine = t('diagnostics.hub.unmeasured')

  // A 200 is not a payload: each card prints fields off its own read, so a body without them (a
  // proxy, a partial deploy, a handler answering `{}`) is read as unmeasured rather than thrown on.
  const honestyPayload =
    honesty.data && honesty.data.counts && typeof honesty.data.commit === 'string'
      ? honesty.data
      : undefined
  const capacityPayload =
    capacity.data &&
    Array.isArray(capacity.data.measurements) &&
    Array.isArray(capacity.data.flags)
      ? capacity.data
      : undefined
  const linksPayload = links.data?.summary ? links.data : undefined

  const honestyLine = honestyPayload
    ? t('diagnostics.hub.summary.specHonesty', {
        dangling: honestyPayload.counts.dangling,
        duplicates: honestyPayload.counts.duplicates,
        when: ago(honestyPayload.measuredAt, t),
        commit: honestyPayload.commit.slice(0, 7),
      })
    : honesty.isError || honesty.data
      ? t('diagnostics.hub.unmeasured')
      : t('diagnostics.hub.reading')

  const capacityLine = capacityPayload
    ? t('diagnostics.hub.summary.capacity', {
        tables: capacityPayload.measurements.length,
        growing: capacityPayload.flags.length,
        when: ago(capacityPayload.measuredAt, t),
      }) + (capacityPayload.source === 'fixture' ? t('diagnostics.hub.summary.fixture') : '')
    : capacity.isError || capacity.data
      ? t('diagnostics.hub.unmeasured')
      : t('diagnostics.hub.reading')

  const linksLine = linksPayload
    ? t('diagnostics.hub.summary.links', {
        cards: linksPayload.summary.cards,
        bullets: linksPayload.summary.bullets,
      })
    : links.isError || links.data
      ? t('diagnostics.hub.unmeasured')
      : t('diagnostics.hub.reading')

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<ListChecks className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.hub.title')}
        subtitle={t('diagnostics.hub.subtitle')}
      />

      <ul className="grid gap-3 sm:grid-cols-2">
        <li>
          <Link
            className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
            href="/diagnostics/spec-honesty"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-strong">
              <FileWarning className="h-4 w-4 text-status-warning-text" aria-hidden />
              {t('diagnostics.hub.specHonesty.title')}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </span>
            <span className="text-sm text-secondary">{t('diagnostics.hub.specHonesty.body')}</span>
            <span className="text-xs text-tertiary">{honestyLine}</span>
          </Link>
        </li>
        <li>
          <Link
            className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
            href="/diagnostics/note-card-links"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-strong">
              <Link2Off className="h-4 w-4 text-status-warning-text" aria-hidden />
              {t('diagnostics.hub.links.title')}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </span>
            <span className="text-sm text-secondary">{t('diagnostics.hub.links.body')}</span>
            <span className="text-xs text-tertiary">{linksLine}</span>
          </Link>
        </li>
        <li>
          <Link
            className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
            href="/diagnostics/data-integrity"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-strong">
              <HardDriveDownload className="h-4 w-4 text-status-warning-text" aria-hidden />
              {t('diagnostics.hub.integrity.title')}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </span>
            <span className="text-sm text-secondary">{t('diagnostics.hub.integrity.body')}</span>
            <span className="text-xs text-tertiary">{integrityLine}</span>
          </Link>
        </li>
        <li>
          <Link
            className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
            href="/diagnostics/duplicates"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-strong">
              <Copy className="h-4 w-4 text-status-warning-text" aria-hidden />
              {t('diagnostics.hub.duplicates.title')}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </span>
            <span className="text-sm text-secondary">{t('diagnostics.hub.duplicates.body')}</span>
          </Link>
        </li>
        <li>
          <Link
            className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
            href="/diagnostics/capacity"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-strong">
              <Gauge className="h-4 w-4 text-ac-text" aria-hidden />
              {t('diagnostics.hub.capacity.title')}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </span>
            <span className="text-sm text-secondary">{t('diagnostics.hub.capacity.body')}</span>
            <span className="text-xs text-tertiary">{capacityLine}</span>
          </Link>
        </li>
        <li>
          <Link
            className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
            href="/diagnostics/outbound"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-strong">
              <ShieldAlert className="h-4 w-4 text-ac-text" aria-hidden />
              {t('diagnostics.hub.outbound.title')}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </span>
            <span className="text-sm text-secondary">{t('diagnostics.hub.outbound.body')}</span>
          </Link>
        </li>
        <li>
          <Link
            className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
            href="/diagnostics/platform-edges"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-strong">
              <MonitorSmartphone className="h-4 w-4 text-ac-text" aria-hidden />
              {t('diagnostics.hub.platformEdges.title')}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </span>
            <span className="text-sm text-secondary">
              {t('diagnostics.hub.platformEdges.body')}
            </span>
            <span className="text-xs text-tertiary">{t('diagnostics.hub.platformEdges.line')}</span>
          </Link>
        </li>
        <li>
          <Link
            className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
            href="/diagnostics/verify"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-strong">
              <ListChecks className="h-4 w-4 text-ac-text" aria-hidden />
              {t('diagnostics.verify.title')}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </span>
            <span className="text-sm text-secondary">{t('diagnostics.verify.subtitle')}</span>
          </Link>
        </li>
      </ul>

      {/* The six screens below were reachable only by typing their URL; each group says what they answer. */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-strong">
          {t('diagnostics.hub.group.interface')}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          <li>
            <Link
              className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
              href="/diagnostics/direction"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-strong">
                <Languages className="h-4 w-4 text-ac-text" aria-hidden />
                {t('diagnostics.hub.direction.title')}
                <ArrowRight
                  className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100"
                  aria-hidden
                />
              </span>
              <span className="text-sm text-secondary">{t('diagnostics.hub.direction.body')}</span>
            </Link>
          </li>
          <li>
            <Link
              className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
              href="/diagnostics/quality"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-strong">
                <ListChecks className="h-4 w-4 text-ac-text" aria-hidden />
                {t('diagnostics.hub.quality.title')}
                <ArrowRight
                  className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100"
                  aria-hidden
                />
              </span>
              <span className="text-sm text-secondary">{t('diagnostics.hub.quality.body')}</span>
            </Link>
          </li>
          <li>
            <Link
              className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
              href="/diagnostics/translations"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-strong">
                <Languages className="h-4 w-4 text-ac-text" aria-hidden />
                {t('diagnostics.hub.translations.title')}
                <ArrowRight
                  className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100"
                  aria-hidden
                />
              </span>
              <span className="text-sm text-secondary">
                {t('diagnostics.hub.translations.body')}
              </span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-strong">{t('diagnostics.hub.group.service')}</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          <li>
            <Link
              className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
              href="/diagnostics/flags"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-strong">
                <Flag className="h-4 w-4 text-ac-text" aria-hidden />
                {t('diagnostics.hub.flags.title')}
                <ArrowRight
                  className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100"
                  aria-hidden
                />
              </span>
              <span className="text-sm text-secondary">{t('diagnostics.hub.flags.body')}</span>
            </Link>
          </li>
          <li>
            <Link
              className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
              href="/diagnostics/reliability"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-strong">
                <Activity className="h-4 w-4 text-ac-text" aria-hidden />
                {t('diagnostics.hub.reliability.title')}
                <ArrowRight
                  className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100"
                  aria-hidden
                />
              </span>
              <span className="text-sm text-secondary">
                {t('diagnostics.hub.reliability.body')}
              </span>
            </Link>
          </li>
          <li>
            <Link
              className="flex h-full flex-col gap-2 rounded-2xl border border-neutral-200 p-4 hover:border-neutral-300 dark:border-(--hub-border)"
              href="/diagnostics/platform-server"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-strong">
                <Server className="h-4 w-4 text-ac-text" aria-hidden />
                {t('diagnostics.hub.platformServer.title')}
                <ArrowRight
                  className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100"
                  aria-hidden
                />
              </span>
              <span className="text-sm text-secondary">
                {t('diagnostics.hub.platformServer.body')}
              </span>
            </Link>
          </li>
        </ul>
      </section>

      <p className="text-xs text-tertiary">{t('diagnostics.hub.note')}</p>

      {/* The headless server behind the app: bind, guard, routes, policy (unit C6). */}
      <PlatformServerPanel />
    </div>
  )
}
