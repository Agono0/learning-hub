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
 * Copy is plain English on purpose. This is a maintainer screen with no learner-facing surface, and
 * inventing catalog keys for it would put strings in the interface language files that no learner
 * will ever see.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/ui/PageHeader'
import { PlatformProbePanel } from '@/components/PlatformProbePanel'
import { apiGet } from '@/lib/transport'
import { useAppFormatters } from '@/lib/format'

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
      <span className="font-medium text-strong">{value}</span>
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
  when: ReturnType<typeof useAppFormatters>,
  iso: string | undefined,
): string {
  const at = iso ? new Date(iso) : null
  if (!at || Number.isNaN(at.getTime())) return 'at a time the report did not give'
  return when.date(at, { dateStyle: 'medium', timeStyle: 'short' })
}

function Section({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  children: React.ReactNode
}) {
  return (
    <section className="panel space-y-2 p-4">
      <h2 className="text-sm font-semibold text-strong">{title}</h2>
      {note ? <p className="text-xs text-tertiary">{note}</p> : null}
      <SectionBoundary message="This section could not be read from this machine's configuration. The rest of the page still shows what it could read.">
        {children}
      </SectionBoundary>
    </section>
  )
}

export default function PlatformServerDiagnosticsPage() {
  // The screen's copy is English on purpose, but a date is still read by a person: the shared
  // formatter keeps the reader's calendar and numerals here exactly as it does everywhere else.
  const when = useAppFormatters()
  const report = useQuery({
    queryKey: ['diagnostics', 'platform-server'],
    queryFn: () => apiGet<Report>('/api/diagnostics/platform-server'),
  })

  const data = report.data
  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Platform server"
        subtitle="What this server would do with the configuration it actually has: who a digest reaches, what a failed delivery does next, and what the guard refuses."
      />
      {data ? (
        <p className="text-xs text-tertiary">Measured {measuredLine(when, data.measuredAt)}.</p>
      ) : null}
      {report.isPending ? (
        <p className="text-sm text-tertiary">Reading this machine's configuration…</p>
      ) : null}
      {report.isError ? (
        <p className="text-sm text-danger">
          This screen could not read the server's configuration.
        </p>
      ) : null}

      {data ? (
        <SectionBoundary message="The report could not be read far enough to draw its sections. The header above is what this page could confirm.">
          <Sections data={data} when={when} />
        </SectionBoundary>
      ) : null}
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
}: {
  data: Report
  when: ReturnType<typeof useAppFormatters>
}) {
  return (
    <>
          <Section
            title="Server"
            note="Host and port are resolved the way the headless server resolves them, so the source column says which of the three inputs won."
          >
            <Row label="Name and version" value={`${data.server.name} ${data.server.version}`} />
            <Row label="Bind" value={`${data.server.config.host}:${data.server.config.port}`} />
            <Row label="Host source" value={data.server.config.hostSource} />
            <Row label="Port source" value={data.server.config.portSource} />
            <Row label="Base URL" value={data.server.config.baseUrl} />
            <Row
              label="Loopback only"
              value={data.server.config.loopback ? 'yes' : 'no — the bind is widened'}
            />
            <Row label="Database path" value={String(data.server.health.dbPath ?? '(unknown)')} />
            {data.server.config.warnings.length ? (
              <ul className="mt-2 space-y-1 text-xs text-warning">
                {data.server.config.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}
          </Section>

          <Section
            title="Digest"
            note="The plan for the next weekly digest over the subscribers this machine is configured with. No webhook is contacted and no digest is sent by this screen."
          >
            <Row
              label="Window"
              value={`${when.date(new Date(data.digest.window.since), { dateStyle: 'medium' })} → ${when.date(new Date(data.digest.window.until), { dateStyle: 'medium' })}`}
            />
            <Row label="Subscribers" value={data.digest.plan.subscriberCount} />
            <Row label="Targets" value={data.digest.plan.targets.join(', ') || 'none'} />
            <Row
              label="Skipped"
              value={
                data.digest.plan.skipped.length
                  ? data.digest.plan.skipped.map((skip) => `${skip.id} (${skip.reason})`).join(', ')
                  : 'none'
              }
            />
            <Row
              label="Failure is fatal"
              value={
                data.digest.plan.fatalOnFailure
                  ? 'yes — a critical subscriber is a target'
                  : 'no — best effort'
              }
            />
            {data.digest.subscribers.length ? (
              <ul className="mt-2 space-y-1 text-xs text-tertiary">
                {data.digest.subscribers.map((subscriber) => (
                  <li key={subscriber.id}>
                    {subscriber.id}: <span className="font-mono">{subscriber.endpoint}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>

          <Section
            title="Delivery and retry"
            note="What the policy does after one attempt, for a retryable and a non-retryable answer. The server's own delivery is one attempt with a timeout, so these are the rule rather than the behaviour in force."
          >
            <Row label="Timeout" value={`${data.delivery.timeoutMs} ms`} />
            <Row
              label="Policy"
              value={`${data.delivery.retryPolicy.maxAttempts} attempts, ${data.delivery.retryPolicy.baseDelayMs} ms base, ${data.delivery.retryPolicy.maxDelayMs} ms cap`}
            />
            <Row
              label="Schedule"
              value={data.delivery.retrySchedule.map((ms) => `${ms} ms`).join(' → ')}
            />
            <Row label="Total wait" value={`${Math.round(data.delivery.totalWaitMs / 1000)} s`} />
            {data.delivery.outcomes.map((outcome) => (
              <Row
                key={outcome.status}
                label={`Endpoint answers ${outcome.status}`}
                value={
                  outcome.decision.kind === 'delivered'
                    ? 'delivered'
                    : outcome.decision.kind === 'retry'
                      ? `retry after ${outcome.decision.delayMs} ms`
                      : `give up (${outcome.decision.reason ?? outcome.decision.kind})`
                }
              />
            ))}
            <Row
              label="3xx counts as delivered"
              value={
                data.delivery.redirectStatusIsDelivery ? 'yes' : 'no — a redirect is not a delivery'
              }
            />
          </Section>

          <Section
            title="Push"
            note="Whether the optional web-push leg has a VAPID pair on this machine."
          >
            <Row
              label="Configured"
              value={data.push.configured ? 'yes' : 'no — the digest is webhook-only'}
            />
            <Row label="VAPID subject" value={data.push.subject} />
            <Row label="Default subject" value={data.push.defaultSubject} />
          </Section>

          <Section
            title="Guard verdicts"
            note="The verdict ladder applied to three representative requests against this machine's guard configuration, in the order the checks fire."
          >
            <Row label="Token configured" value={data.guard.tokenConfigured ? 'yes' : 'no'} />
            <Row
              label="Allowed hosts"
              value={data.guard.allowedHosts.join(', ') || 'loopback and IP literals only'}
            />
            <Row label="Allowed origins" value={data.guard.allowedOrigins.join(', ') || 'none'} />
            {data.guard.verdicts.map((sample) => (
              <Row
                key={sample.label}
                label={sample.label}
                value={
                  sample.verdict.ok
                    ? 'allowed'
                    : `refused ${sample.verdict.status} (${sample.verdict.reason})`
                }
              />
            ))}
          </Section>

          <Section
            title="Routes"
            note="The system surface as the server declares it, turned into a manifest. Matcher routes are counted rather than listed, so this is a description of the surface and not a complete one."
          >
            <Row
              label="System routes"
              value={data.routes.systemRoutes
                .map((route) => `${route.method} ${route.path} (${route.auth})`)
                .join(', ')}
            />
            <Row label="Public" value={data.routes.publicSystemRoutes.join(', ')} />
            <Row label="Manifest entries" value={data.routes.manifest.entries.length} />
            <Row label="Matcher routes" value={data.routes.manifest.matcherCount} />
            <Row label="Duplicate keys" value={data.routes.duplicateKeys.join(', ') || 'none'} />
            <Row label="Unknown path answers" value={data.routes.notFound} />
          </Section>

          <Section
            title="HTTP envelope"
            note="What a failure looks like on the wire, and the largest body the server accepts."
          >
            <Row label="Max body" value={`${Math.round(data.http.maxBodyBytes / 1024)} KiB`} />
            <Row
              label="Example error"
              value={
                <span className="break-all font-mono text-xs">
                  {JSON.stringify(data.http.exampleError)}
                </span>
              }
            />
          </Section>

          <Section
            title="Secrets"
            note="Webhook URLs can carry a token in the path or the query, so this screen reports the log prefix and never the URL."
          >
            <Row label="Rule" value={data.redaction.rule} />
            <Row
              label="Fragments withheld per subscriber"
              value={
                data.redaction.fragmentsPerSubscriber.join(', ') || 'no subscribers configured'
              }
            />
          </Section>
    </>
  )
}
