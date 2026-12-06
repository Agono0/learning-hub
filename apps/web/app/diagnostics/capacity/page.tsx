'use client'

/**
 * Capacity — what the app knows about its own size, and what it refuses because of it (22.10).
 *
 * Everything here comes from a written measurement, never from a query run in this request: the
 * measuring job is not reachable from a route. The source badge says whether the numbers came from
 * the database's own statistics or from a fixture, because a console showing fixture numbers without
 * saying so is worse than no console.
 */
import React from 'react'
import { formatAppNumber } from '@/lib/format'
import { useQuery } from '@tanstack/react-query'
import { Database, Gauge, HardDrive } from 'lucide-react'
import { type createTranslator } from '@learning-hub/core/i18n'
import { apiGet } from '@/lib/transport'
import { measuredAtText } from '@/lib/measurement-time'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Callout, EmptyState, PageHeader, Scroller, Skeleton } from '@/ui'
import { CapacityFeatureFlags } from '@/components/CapacityFeatureFlags'
import { useAppTranslator } from '@/lib/use-app-translator'
import { SIZE_FAMILIES, type SizeFamily } from '@learning-hub/core/diagnostics/size'
import '../diagnostics-lane-catalogs'

/**
 * One catalog key per size family, written out rather than built from the id (#2590). The table is
 * `Record<SizeFamily, string>`, so a family added to `SIZE_FAMILIES` in core fails this build until
 * its copy exists, instead of reaching a reader as a raw identifier in the middle of a sentence.
 */
const FAMILY_KEYS: Record<SizeFamily, string> = {
  'review-events': 'diagnostics.space.family.review-events',
  'cards-and-notes': 'diagnostics.space.family.cards-and-notes',
  'sessions-and-focus': 'diagnostics.space.family.sessions-and-focus',
  'social-and-groups': 'diagnostics.space.family.social-and-groups',
  'media-references': 'diagnostics.space.family.media-references',
  'append-only-events': 'diagnostics.space.family.append-only-events',
  'full-text': 'diagnostics.space.family.full-text',
  rest: 'diagnostics.space.family.rest',
}

interface Capacity {
  measuredAt: string
  commit: string
  source: 'database-statistics' | 'fixture'
  measurements: Array<{ table: string; rowEstimate: number; sizeBytes: number }>
  missing: string[]
  flags: Array<{ table: string; share: number; detail: string }>
  budgets: { courseBytes: number; accountBytes: number }
  jobLimits: Array<{ kind: string; concurrency: number; batchSize: number; timeoutMs: number }>
  retentionDays: number
  backlogAlertDepth: number
  space?: {
    families: Array<{ family: string; bytes: number | null; tables: number }>
    unbounded: string[]
    tableBytesAvailable: boolean
    file: { bytes: number; freeBytes: number; grewAndShrank: boolean }
    vacuum: {
      allowed: boolean
      needsBytes: number
      refusal?: 'needs-more-free-space' | 'write-in-progress'
    } | null
    backup: {
      limitBytes: number
      kept: number
      estimatedBytes: number | null
      freeBytesOnDisk: number | null
      decision: {
        verdict: 'write' | 'refuse-too-large' | 'refuse-no-space' | 'refuse-unmeasured'
        shownBytes: number | null
      } | null
    }
  }
  observability: {
    families: Array<{
      key: string
      days: number | null
      source: 'configuration' | 'platform' | 'person-history'
      notAnObservabilityRecord: boolean
    }>
    dimensions: Array<{ key: string; values: number }>
    refusedDimensions: string[]
    notRecorded: Array<{
      key: string
      why: 'privacy' | 'cost' | 'answerable-from-the-person-record'
    }>
  }
}

/** A period's owner, as a catalog key rather than a sentence built here. */
const SOURCE_KEY = {
  configuration: 'diagnostics.capacity.contract.source.configuration',
  platform: 'diagnostics.capacity.contract.source.platform',
  'person-history': 'diagnostics.capacity.contract.source.personHistory',
} as const

/** Why something is absent, as a catalog key. */
const WHY_KEY = {
  privacy: 'diagnostics.capacity.contract.why.privacy',
  cost: 'diagnostics.capacity.contract.why.cost',
  'answerable-from-the-person-record': 'diagnostics.capacity.contract.why.personRecord',
} as const

type Translate = ReturnType<typeof createTranslator>['t']

/** Sizes are numbers with a translated unit, never a hardcoded suffix. */
function bytes(value: number, t: Translate): string {
  const gb = t('diagnostics.common.bytes.gb')
  const mb = t('diagnostics.common.bytes.mb')
  const kb = t('diagnostics.common.bytes.kb')
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(1)} ${gb}`
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(0)} ${mb}`
  if (value >= 1024) return `${(value / 1024).toFixed(0)} ${kb}`
  return `${value} ${t('diagnostics.common.bytes.bytes')}`
}

export default function CapacityPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // A family the server reports that this build's union does not know (an older or newer server)
  // falls back to its own id: the identifier is the honest answer, not an empty label. Every id the
  // union does know has its key in FAMILY_KEYS, so a family added to core's SIZE_FAMILIES fails this
  // build until its copy exists (#2590).
  const familyName = (family: string) =>
    (SIZE_FAMILIES as readonly string[]).includes(family)
      ? t(FAMILY_KEYS[family as SizeFamily])
      : family
  const { data, isLoading, isError } = useQuery({
    queryKey: ['diagnostics', 'capacity'],
    queryFn: () => apiGet<Capacity>('/api/diagnostics/capacity'),
  })

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<Gauge className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.capacity.title')}
        subtitle={t('diagnostics.capacity.subtitle')}
      />

      {isLoading && <Skeleton className="h-40 w-full" />}
      {isError && <Callout tone="warning">{t('diagnostics.capacity.unmeasured')}</Callout>}

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
            <Badge tone={data.source === 'fixture' ? 'warning' : 'success'}>
              {data.source === 'fixture'
                ? t('diagnostics.capacity.source.fixture')
                : t('diagnostics.capacity.source.statistics')}
            </Badge>
            <Badge tone="neutral">
              {t('diagnostics.common.measured', {
                at: measuredAtText(locale, data.measuredAt),
              })}
            </Badge>
            <Badge tone="neutral">
              {t('diagnostics.common.at', { commit: data.commit.slice(0, 7) })}
            </Badge>
            <span>{t('diagnostics.capacity.retention', { days: data.retentionDays })}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">
                {t('diagnostics.capacity.tablesMeasured')}
              </div>
              <div className="text-2xl font-bold text-strong">{data.measurements.length}</div>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">{t('diagnostics.capacity.growing', { percent: 20 })}</div>
              <div className="text-2xl font-bold text-strong">{data.flags.length}</div>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">{t('diagnostics.capacity.notReported')}</div>
              <div className="text-2xl font-bold text-strong">{data.missing.length}</div>
            </div>
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-strong">
              {t('diagnostics.capacity.contract.title')}
            </h2>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-2xl border border-neutral-200 p-3 dark:border-(--hub-border)">
                <div className="text-xs text-tertiary">
                  {t('diagnostics.capacity.contract.families')}
                </div>
                <ul className="mt-1 flex flex-col gap-1 text-xs text-secondary">
                  {data.observability.families.map((family) => (
                    <li key={family.key} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-mono text-11 text-strong">{family.key}</span>
                      <span>
                        {family.days === null
                          ? t(SOURCE_KEY[family.source])
                          : t('diagnostics.capacity.contract.kept', { days: family.days })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-neutral-200 p-3 dark:border-(--hub-border)">
                <div className="text-xs text-tertiary">
                  {t('diagnostics.capacity.contract.dimensions')}
                </div>
                <ul className="mt-1 flex flex-col gap-1 text-xs text-secondary">
                  {data.observability.dimensions.map((dimension) => (
                    <li key={dimension.key} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-mono text-11 text-strong">{dimension.key}</span>
                      <span>
                        {t('diagnostics.capacity.contract.values', { count: dimension.values })}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 text-xs text-tertiary">
                  {t('diagnostics.capacity.contract.refused')}
                </div>
                <p className="mt-1 font-mono text-11 text-tertiary">
                  {data.observability.refusedDimensions.join(', ')}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 p-3 dark:border-(--hub-border)">
                <div className="text-xs text-tertiary">
                  {t('diagnostics.capacity.contract.notRecorded')}
                </div>
                <ul className="mt-1 flex flex-col gap-1 text-xs text-secondary">
                  {data.observability.notRecorded.map((absence) => (
                    <li key={absence.key} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-mono text-11 text-strong">{absence.key}</span>
                      <span>{t(WHY_KEY[absence.why])}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
              <Database className="h-4 w-4 text-tertiary" aria-hidden />
              {t('diagnostics.capacity.flags.title')}
            </h2>
            {data.flags.length === 0 ? (
              <EmptyState
                icon={<Database className="h-5 w-5" />}
                title={t('diagnostics.capacity.flags.emptyTitle')}
              >
                {t('diagnostics.capacity.flags.emptyBody', { percent: 20 })}
              </EmptyState>
            ) : (
              <ul className="flex flex-col gap-1 rounded-2xl border border-neutral-200 p-2 text-sm dark:border-(--hub-border)">
                {data.flags.map((flag) => (
                  <li key={flag.table} className="px-1 py-1 text-secondary">
                    {t('diagnostics.capacity.flags.row', {
                      table: flag.table,
                      percent: Math.round(flag.share * 100),
                    })}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
              <HardDrive className="h-4 w-4 text-tertiary" aria-hidden />
              {t('diagnostics.capacity.tables.title')}
            </h2>
            <Scroller className="rounded-2xl border border-neutral-200 dark:border-(--hub-border)">
              <table className="w-full min-w-[21rem] text-start text-xs sm:text-sm">
                <thead className="bg-neutral-50 text-xs text-tertiary dark:bg-(--hub-panel-2)">
                  <tr>
                    <th className="px-3 py-2 font-medium">
                      {t('diagnostics.capacity.tables.header.table')}
                    </th>
                    <th className="px-3 py-2 font-medium">
                      {t('diagnostics.capacity.tables.header.rows')}
                    </th>
                    <th className="px-3 py-2 font-medium">
                      {t('diagnostics.capacity.tables.header.size')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.measurements.map((row) => (
                    <tr
                      key={row.table}
                      className="border-t border-neutral-100 dark:border-(--hub-border)"
                    >
                      <td className="px-3 py-2 font-mono text-xs text-strong">{row.table}</td>
                      <td className="px-3 py-2 text-secondary">
                        {formatAppNumber(row.rowEstimate)}
                      </td>
                      <td className="px-3 py-2 text-secondary">{bytes(row.sizeBytes, t)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroller>
            {data.missing.length > 0 && (
              <p className="text-xs text-tertiary">
                {t('diagnostics.capacity.tables.missing', { tables: data.missing.join(', ') })}
              </p>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-strong">
              {t('diagnostics.capacity.limits.title')}
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl border border-neutral-200 p-3 text-xs text-secondary dark:border-(--hub-border)">
                <div className="font-medium text-strong">
                  {t('diagnostics.capacity.budgets.title')}
                </div>
                <div className="mt-1">
                  {t('diagnostics.capacity.budgets.perCourse', {
                    size: bytes(data.budgets.courseBytes, t),
                  })}
                </div>
                <div>
                  {t('diagnostics.capacity.budgets.perAccount', {
                    size: bytes(data.budgets.accountBytes, t),
                  })}
                </div>
              </div>
              <div className="rounded-2xl border border-neutral-200 p-3 text-xs text-secondary dark:border-(--hub-border)">
                <div className="font-medium text-strong">
                  {t('diagnostics.capacity.backlog.title')}
                </div>
                <div className="mt-1">
                  {t('diagnostics.capacity.backlog.over', { depth: data.backlogAlertDepth })}
                </div>
              </div>
            </div>
            <Scroller className="rounded-2xl border border-neutral-200 dark:border-(--hub-border)">
              <table className="w-full min-w-[21rem] text-start text-xs sm:text-sm">
                <thead className="bg-neutral-50 text-xs text-tertiary dark:bg-(--hub-panel-2)">
                  <tr>
                    <th className="px-3 py-2 font-medium">
                      {t('diagnostics.capacity.jobs.header.job')}
                    </th>
                    <th className="px-3 py-2 font-medium">
                      {t('diagnostics.capacity.jobs.header.concurrency')}
                    </th>
                    <th className="px-3 py-2 font-medium">
                      {t('diagnostics.capacity.jobs.header.batch')}
                    </th>
                    <th className="px-3 py-2 font-medium">
                      {t('diagnostics.capacity.jobs.header.timeout')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.jobLimits.map((job) => (
                    <tr
                      key={job.kind}
                      className="border-t border-neutral-100 dark:border-(--hub-border)"
                    >
                      <td className="px-3 py-2 font-mono text-xs text-strong">{job.kind}</td>
                      <td className="px-3 py-2 text-secondary">{job.concurrency}</td>
                      <td className="px-3 py-2 text-secondary">{job.batchSize}</td>
                      <td className="px-3 py-2 text-secondary">
                        {t('diagnostics.capacity.jobs.seconds', {
                          seconds: Math.round(job.timeoutMs / 1000),
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroller>
          </section>
          {/* A missing measurement is said out loud: the space group used to vanish, on the page
              whose job is to say what is missing. */}
          {!data.space && (
            <section className="flex flex-col gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
                <HardDrive className="h-4 w-4 text-tertiary" aria-hidden />
                {t('diagnostics.space.title')}
              </h2>
              <Callout tone="warning">{t('diagnostics.space.unmeasured')}</Callout>
            </section>
          )}
          {data.space && (
            <section className="flex flex-col gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
                <HardDrive className="h-4 w-4 text-tertiary" aria-hidden />
                {t('diagnostics.space.title')}
              </h2>
              <p className="text-xs text-secondary">
                {t('diagnostics.space.file', {
                  size: bytes(data.space.file.bytes, t),
                  free: bytes(data.space.file.freeBytes, t),
                })}{' '}
                {data.space.file.grewAndShrank ? t('diagnostics.space.shrinkNote') : null}
              </p>
              {!data.space.tableBytesAvailable && (
                <Callout tone="warning">{t('diagnostics.space.tablesUnavailable')}</Callout>
              )}
              <ul className="flex flex-col gap-1 rounded-2xl border border-neutral-200 p-2 text-sm dark:border-(--hub-border)">
                {data.space.families.map((row) => (
                  <li key={row.family} className="px-1 py-1 text-secondary">
                    {t('diagnostics.space.family.row', {
                      family: familyName(row.family),
                      size:
                        row.bytes === null
                          ? t('diagnostics.space.unavailable')
                          : bytes(row.bytes, t),
                      tables: formatAppNumber(row.tables),
                    })}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-tertiary">
                {t('diagnostics.space.unbounded', { tables: data.space.unbounded.join(', ') })}
              </p>
              {data.space.vacuum && (
                <p className="text-xs text-secondary">
                  {t('diagnostics.space.vacuum', {
                    needs: bytes(data.space.vacuum.needsBytes, t),
                    verdict: t(
                      data.space.vacuum.refusal === 'write-in-progress'
                        ? 'diagnostics.space.vacuum.writeInProgress'
                        : data.space.vacuum.refusal === 'needs-more-free-space'
                          ? 'diagnostics.space.vacuum.needsMoreFreeSpace'
                          : 'diagnostics.space.vacuum.allowed',
                    ),
                  })}
                </p>
              )}
              <h3 className="text-xs font-semibold text-strong">
                {t('diagnostics.space.backup.title')}
              </h3>
              {data.space.backup.estimatedBytes !== null && (
                <p className="text-xs text-secondary">
                  {t('diagnostics.space.backup.line', {
                    size: bytes(data.space.backup.estimatedBytes, t),
                    limit: bytes(data.space.backup.limitBytes, t),
                    kept: formatAppNumber(data.space.backup.kept),
                  })}
                </p>
              )}
              <p className="text-xs text-secondary">
                {t(
                  data.space.backup.decision === null
                    ? 'diagnostics.space.backup.noDisk'
                    : data.space.backup.decision.verdict === 'write'
                      ? 'diagnostics.space.backup.write'
                      : data.space.backup.decision.verdict === 'refuse-too-large'
                        ? 'diagnostics.space.backup.tooLarge'
                        : data.space.backup.decision.verdict === 'refuse-no-space'
                          ? 'diagnostics.space.backup.noSpace'
                          : 'diagnostics.space.backup.unmeasured',
                )}
              </p>
            </section>
          )}
          <CapacityFeatureFlags />
        </>
      )}
    </div>
  )
}
