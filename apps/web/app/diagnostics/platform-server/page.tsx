'use client'

/**
 * /diagnostics/platform-server — what this server would do, before it does it.
 *
 * A maintainer opening this screen has one question: if a digest goes out tonight, who hears about
 * it, what happens when an endpoint is down, and is anything about this deployment exposed that
 * should not be. Every value below comes from `/api/diagnostics/platform-server`, which computes it
 * from this machine's real environment and the rules in `packages/core/src/platform-server`.
 *
 * What this screen does not claim: it contacts no webhook and sends no digest. The delivery and
 * retry rows say what the policy would do for a given answer, which is the question that policy
 * exists to answer.
 *
 * Copy comes from the S43 lane (`s4.el.platformServer.*`), so the screen reads in the interface
 * language. Strings the server itself reports (guard sample labels, refusal reasons) are mapped when
 * they are known and shown as sent when they are not.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/ui/PageHeader'
import { PlatformProbePanel } from '@/components/PlatformProbePanel'
import { apiGet } from '@/lib/transport'
import { useAppFormatters } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

/**
 * The lanes this page paints, registered in the page's own module graph: the prerender renders the
 * client graph, and a lane the server registered alone never reaches it, so without this the served
 * HTML carries the keys as text. `registerLaneCatalogs` marks each lane loaded, so a later
 * `ensureLanes` for the same lane resolves without fetching a chunk this graph already carries.
 */
registerLaneCatalogs({
  's4-english-leftovers': en_s4_english_leftovers,
})

interface Verdict {
  ok: boolean
  status?: number
  reason?: string
}

interface Report {
  measuredAt: string
  server: {
    name: string
    version: string
    config: {
      host: string
      port: number
      hostSource: string
      portSource: string
      loopback: boolean
      exposed: boolean
      baseUrl: string
      warnings: string[]
    }
    health: { status?: string; dbPath?: string }
    liveness: { ok: true }
  }
  digest: {
    windowMs: number
    window: { since: string; until: string }
    plan: {
      targets: string[]
      skipped: Array<{ id: string; reason: string }>
      fatalOnFailure: boolean
      subscriberCount: number
    }
    subscribers: Array<{ id: string; endpoint: string }>
  }
  delivery: {
    timeoutMs: number
    retryPolicy: {
      maxAttempts: number
      baseDelayMs: number
      maxDelayMs: number
      retryableStatuses: number[]
    }
    retrySchedule: number[]
    totalWaitMs: number
    outcomes: Array<{
      status: number
      decision: { kind: string; delayMs?: number; reason?: string }
    }>
    redirectStatusIsDelivery: boolean
  }
  push: { configured: boolean; subject: string; defaultSubject: string }
  guard: {
    allowedHosts: string[]
    allowedOrigins: string[]
    extensionIds: string[]
    tokenConfigured: boolean
    verdicts: Array<{ label: string; verdict: Verdict }>
  }
  routes: {
    systemRoutes: Array<{ method: string; path: string; auth: string }>
    publicSystemRoutes: string[]
    manifest: {
      entries: Array<{ method: string; path: string | null; unauthenticated: boolean }>
      matcherCount: number
      counts: Record<string, number>
    }
    authenticatedPaths: string[]
    duplicateKeys: string[]
    counts: Record<string, number>
    notFound: string
  }
  http: { maxBodyBytes: number; exampleError: Record<string, unknown> }
  redaction: { rule: string; fragmentsPerSubscriber: number[] }
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)">
      <span className="text-tertiary">{label}</span>
      {/* A machine value can be a webhook URL with no break opportunity inside it, and at 360 the row
          then ran 137px past the viewport. The value shrinks and breaks instead of pushing the page. */}
      <span className="min-w-0 break-words text-start font-medium text-strong">
        <bdi dir="auto">{value}</bdi>
      </span>
    </div>
  )
}

/**
 * One section of this screen, and the boundary that keeps its failure inside it.
 *
 * Every value below comes from the same body, so a Report that is missing one field used to blank the whole screen —
 * and a blank screen is the one answer a diagnostics page cannot give, because it cannot be told apart from "this
 * deployment is broken". A section whose rows throw now costs its own card and says so; the rest still render.
 */
class SectionBoundary extends React.Component<
  { children: React.ReactNode; message: string },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <p className="text-xs text-danger" role="status">
          {this.props.message}
        </p>
      )
    }
    return this.props.children
  }
}

/** The moment this report was measured, or a sentence that says it did not say — never a thrown Date. */
function measuredLine(
  t: ReturnType<typeof useAppTranslator>['t'],
  when: ReturnType<typeof useAppFormatters>,
  iso: string | undefined,
): string {
  const at = iso ? new Date(iso) : null
  if (!at || Number.isNaN(at.getTime())) return t('s4.el.platformServer.measured.unknown')
  return when.date(at, { dateStyle: 'medium', timeStyle: 'short' })
}

function Section({
  title,
  note,
  locale,
  children,
}: {
  title: string
  note?: string
  locale?: string
  children: React.ReactNode
}) {
  const { t } = useAppTranslator(locale)
  return (
    <section className="panel space-y-2 p-4">
      <h2 className="text-sm font-semibold text-strong">{title}</h2>
      {note ? <p className="text-xs text-tertiary">{note}</p> : null}
      <SectionBoundary message={t('s4.el.platformServer.boundary.section')}>
        {children}
      </SectionBoundary>
    </section>
  )
}

export default function PlatformServerDiagnosticsPage({ locale }: { locale?: string } = {}) {
  // The screen's copy is English on purpose, but a date is still read by a person: the shared
  // formatter keeps the reader's calendar and numerals here exactly as it does everywhere else.
  const when = useAppFormatters()
  const { t } = useAppTranslator(locale)
  const report = useQuery({
    queryKey: ['diagnostics', 'platform-server'],
    queryFn: () => apiGet<Report>('/api/diagnostics/platform-server'),
  })

  const data = report.data
  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title={t('s4.el.platformServer.title')}
        subtitle={t('s4.el.platformServer.subtitle')}
      />
      {data ? (
        <p className="text-xs text-tertiary">
          {t('s4.el.platformServer.measured', { when: measuredLine(t, when, data.measuredAt) })}
        </p>
      ) : null}
      {report.isPending ? (
        <p className="text-sm text-tertiary">{t('s4.el.platformServer.pending')}</p>
      ) : null}
      {report.isError ? (
        <p role="alert" className="text-sm text-danger">
          {t('s4.el.platformServer.error')}
        </p>
      ) : null}

      {data ? (
        <SectionBoundary message={t('s4.el.platformServer.boundary.report')}>
          <Sections data={data} when={when} t={t} locale={locale} />
        </SectionBoundary>
      ) : null}

      {/* The rules answered as questions, with inputs a maintainer chooses. Its own boundary: the
          panel asks a second question of the same endpoint, and a failure there must not cost the
          report above it. */}
      <SectionBoundary message={t('s4.el.platformServer.boundary.probe')}>
        <PlatformProbePanel />
      </SectionBoundary>
    </div>
  )
}

/**
 * The page body, in its own component so a report that throws while the sections are being built costs the sections
 * and not the page. The header above it always paints.
 */
function Sections({
  data,
  when,
  t,
  locale,
}: {
  data: Report
  when: ReturnType<typeof useAppFormatters>
  t: ReturnType<typeof useAppTranslator>['t']
  locale?: string
}) {
  // The server reports a few labels and reasons as English text or codes. A known one is shown in
  // the person's language; an unknown one is shown as the server sent it.
  const SAMPLE_LABELS: Record<string, string> = {
    'a same-origin GET from the app': 's4.el.platformServer.sample.sameOrigin',
    'a cross-site POST with a token': 's4.el.platformServer.sample.crossSite',
    'a JSON POST with the wrong content type': 's4.el.platformServer.sample.wrongType',
  }
  const sampleLabel = (raw: string) => (SAMPLE_LABELS[raw] ? t(SAMPLE_LABELS[raw]) : raw)
  const REASONS = new Set([
    'not-retryable',
    'attempts-exhausted',
    'host-not-allowed',
    'token-not-configured',
    'token-required',
    'json-required',
    'cross-site-write',
    'origin-null',
    'cross-origin-write',
    'type-mismatch',
    'rejected-by-filter',
  ])
  const reasonText = (raw: string) =>
    REASONS.has(raw) ? t(`s4.el.platformServer.reason.${raw}`) : raw
  const REDACTION_PREFIX = 'every fragment secretFragments() names is replaced with '
  const redactionRule = (raw: string) =>
    raw.startsWith(REDACTION_PREFIX)
      ? t('s4.el.platformServer.redactionRule', { token: raw.slice(REDACTION_PREFIX.length) })
      : raw
  return (
    <>
      <Section
        locale={locale}
        title={t('s4.el.platformServer.server.title')}
        note={t('s4.el.platformServer.server.note')}
      >
        <Row
          label={t('s4.el.platformServer.server.nameVersion')}
          value={`${data.server?.name ?? ''} ${data.server?.version ?? ''}`}
        />
        <Row
          label={t('s4.el.platformServer.server.bind')}
          value={`${data.server?.config?.host ?? ''}:${data.server?.config?.port ?? ''}`}
        />
        <Row
          label={t('s4.el.platformServer.server.hostSource')}
          value={data.server?.config?.hostSource ?? ''}
        />
        <Row
          label={t('s4.el.platformServer.server.portSource')}
          value={data.server?.config?.portSource ?? ''}
        />
        <Row
          label={t('s4.el.platformServer.server.baseUrl')}
          value={data.server?.config?.baseUrl ?? ''}
        />
        <Row
          label={t('s4.el.platformServer.server.loopback')}
          value={
            data.server?.config?.loopback
              ? t('s4.el.platformServer.server.loopback.yes')
              : t('s4.el.platformServer.server.loopback.no')
          }
        />
        <Row
          label={t('s4.el.platformServer.server.dbPath')}
          value={String(
            data.server?.health?.dbPath ?? t('s4.el.platformServer.server.dbPath.unknown'),
          )}
        />
        {(data.server?.config?.warnings?.length ?? 0) ? (
          <ul className="mt-2 space-y-1 text-xs text-warning">
            {(data.server?.config?.warnings ?? []).map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        ) : null}
      </Section>

      <Section
        locale={locale}
        title={t('s4.el.platformServer.digest.title')}
        note={t('s4.el.platformServer.digest.note')}
      >
        <Row
          label={t('s4.el.platformServer.digest.window')}
          value={`${when.date(new Date(data.digest.window.since), { dateStyle: 'medium' })} → ${when.date(new Date(data.digest.window.until), { dateStyle: 'medium' })}`}
        />
        <Row
          label={t('s4.el.platformServer.digest.subscribers')}
          value={data.digest.plan.subscriberCount}
        />
        <Row
          label={t('s4.el.platformServer.digest.targets')}
          value={data.digest.plan.targets.join(', ') || t('s4.el.platformServer.digest.none')}
        />
        <Row
          label={t('s4.el.platformServer.digest.skipped')}
          value={
            data.digest.plan.skipped.length
              ? data.digest.plan.skipped
                  .map((skip) => `${skip.id} (${reasonText(skip.reason)})`)
                  .join(', ')
              : t('s4.el.platformServer.digest.none')
          }
        />
        <Row
          label={t('s4.el.platformServer.digest.fatal')}
          value={
            data.digest.plan.fatalOnFailure
              ? t('s4.el.platformServer.digest.fatal.yes')
              : t('s4.el.platformServer.digest.fatal.no')
          }
        />
        {data.digest.subscribers.length ? (
          <ul className="mt-2 space-y-1 text-xs text-tertiary">
            {data.digest.subscribers.map((subscriber) => (
              <li key={subscriber.id} className="break-words">
                {subscriber.id}: <span className="break-all font-mono">{subscriber.endpoint}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </Section>

      <Section
        locale={locale}
        title={t('s4.el.platformServer.delivery.title')}
        note={t('s4.el.platformServer.delivery.note')}
      >
        <Row
          label={t('s4.el.platformServer.delivery.timeout')}
          value={t('s4.el.platformServer.delivery.timeout.value', { ms: data.delivery.timeoutMs })}
        />
        <Row
          label={t('s4.el.platformServer.delivery.policy')}
          value={t('s4.el.platformServer.delivery.policy.value', {
            attempts: data.delivery.retryPolicy.maxAttempts ?? 0,
            baseMs: data.delivery.retryPolicy.baseDelayMs,
            maxMs: data.delivery.retryPolicy.maxDelayMs,
          })}
        />
        <Row
          label={t('s4.el.platformServer.delivery.schedule')}
          value={data.delivery.retrySchedule
            .map((ms) => t('s4.el.platformServer.unit.ms', { ms }))
            .join(' → ')}
        />
        <Row
          label={t('s4.el.platformServer.delivery.totalWait')}
          value={t('s4.el.platformServer.delivery.totalWait.value', {
            s: Math.round(data.delivery.totalWaitMs / 1000),
          })}
        />
        {data.delivery.outcomes.map((outcome) => (
          <Row
            key={outcome.status}
            label={t('s4.el.platformServer.delivery.endpoint', { status: outcome.status })}
            value={
              outcome.decision.kind === 'delivered'
                ? t('s4.el.platformServer.delivery.delivered')
                : outcome.decision.kind === 'retry'
                  ? t('s4.el.platformServer.delivery.retry', { ms: outcome.decision.delayMs ?? 0 })
                  : t('s4.el.platformServer.delivery.giveUp', {
                      reason: reasonText(outcome.decision.reason ?? outcome.decision.kind),
                    })
            }
          />
        ))}
        <Row
          label={t('s4.el.platformServer.delivery.redirect')}
          value={
            data.delivery.redirectStatusIsDelivery
              ? t('s4.el.platformServer.delivery.redirect.yes')
              : t('s4.el.platformServer.delivery.redirect.no')
          }
        />
      </Section>

      <Section
        locale={locale}
        title={t('s4.el.platformServer.push.title')}
        note={t('s4.el.platformServer.push.note')}
      >
        <Row
          label={t('s4.el.platformServer.push.configured')}
          value={
            data.push.configured
              ? t('s4.el.platformServer.push.configured.yes')
              : t('s4.el.platformServer.push.configured.no')
          }
        />
        <Row label={t('s4.el.platformServer.push.subject')} value={data.push.subject} />
        <Row
          label={t('s4.el.platformServer.push.defaultSubject')}
          value={data.push.defaultSubject}
        />
      </Section>

      <Section
        locale={locale}
        title={t('s4.el.platformServer.guard.title')}
        note={t('s4.el.platformServer.guard.note')}
      >
        <Row
          label={t('s4.el.platformServer.guard.token')}
          value={
            data.guard.tokenConfigured
              ? t('s4.el.platformServer.guard.yes')
              : t('s4.el.platformServer.guard.no')
          }
        />
        <Row
          label={t('s4.el.platformServer.guard.allowedHosts')}
          value={
            data.guard.allowedHosts.join(', ') ||
            t('s4.el.platformServer.guard.allowedHosts.default')
          }
        />
        <Row
          label={t('s4.el.platformServer.guard.allowedOrigins')}
          value={
            data.guard.allowedOrigins.join(', ') ||
            t('s4.el.platformServer.guard.allowedOrigins.none')
          }
        />
        {data.guard.verdicts.map((sample) => (
          <Row
            key={sample.label}
            label={sampleLabel(sample.label)}
            value={
              sample.verdict.ok
                ? t('s4.el.platformServer.guard.allowed')
                : t('s4.el.platformServer.guard.refused', {
                    status: sample.verdict.status ?? '',
                    reason: reasonText(sample.verdict.reason ?? ''),
                  })
            }
          />
        ))}
      </Section>

      <Section
        locale={locale}
        title={t('s4.el.platformServer.routes.title')}
        note={t('s4.el.platformServer.routes.note')}
      >
        <Row
          label={t('s4.el.platformServer.routes.system')}
          value={data.routes.systemRoutes
            .map((route) => `${route.method} ${route.path} (${route.auth})`)
            .join(', ')}
        />
        <Row
          label={t('s4.el.platformServer.routes.public')}
          value={data.routes.publicSystemRoutes.join(', ')}
        />
        <Row
          label={t('s4.el.platformServer.routes.entries')}
          value={data.routes.manifest.entries.length}
        />
        <Row
          label={t('s4.el.platformServer.routes.matcher')}
          value={data.routes.manifest.matcherCount}
        />
        <Row
          label={t('s4.el.platformServer.routes.duplicates')}
          value={
            data.routes.duplicateKeys.join(', ') || t('s4.el.platformServer.routes.duplicates.none')
          }
        />
        <Row label={t('s4.el.platformServer.routes.notFound')} value={data.routes.notFound} />
      </Section>

      <Section
        locale={locale}
        title={t('s4.el.platformServer.http.title')}
        note={t('s4.el.platformServer.http.note')}
      >
        <Row
          label={t('s4.el.platformServer.http.maxBody')}
          value={t('s4.el.platformServer.http.maxBody.value', {
            kib: Math.round(data.http.maxBodyBytes / 1024),
          })}
        />
        <Row
          label={t('s4.el.platformServer.http.exampleError')}
          value={
            <span className="break-all font-mono text-xs">
              {JSON.stringify(data.http.exampleError)}
            </span>
          }
        />
      </Section>

      <Section
        locale={locale}
        title={t('s4.el.platformServer.secrets.title')}
        note={t('s4.el.platformServer.secrets.note')}
      >
        <Row
          label={t('s4.el.platformServer.secrets.rule')}
          value={redactionRule(data.redaction.rule)}
        />
        <Row
          label={t('s4.el.platformServer.secrets.fragments')}
          value={
            data.redaction.fragmentsPerSubscriber.join(', ') ||
            t('s4.el.platformServer.secrets.fragments.none')
          }
        />
      </Section>
    </>
  )
}
