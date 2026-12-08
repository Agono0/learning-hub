'use client'

/**
 * The probe section on `/diagnostics/platform-server` (unit C6).
 *
 * Every rule module in `packages/core/src/platform-server` answers a question, and this section asks
 * it the way a person would: which route would answer this path, is this request the one that
 * answers without a token, why was this origin refused, is this failure retried and when, what does
 * a refused request get back, which push subscriptions are pruned, and what does a managed-policy
 * payload resolve to.
 *
 * The inputs are a table lookup, not a request. Nothing here is sent anywhere: the path is compared
 * against the route files this build ships, and the status and origin are run through the same pure
 * rules the server decides with. The line under the heading says so, because a diagnostics screen
 * that looks like it can issue requests will eventually be believed to have issued one.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { Scroller } from '@/ui/Scroller'
import { useAppTranslator } from '@/lib/use-app-translator'

interface RouteProbe {
  kind: 'match' | 'miss'
  index?: number
  method?: string
  path?: string | null
  pattern?: boolean
  line?: string
}

interface ProbePayload {
  exposure: {
    exposed: boolean
    host: string
    port: number
    hasToken: boolean
    allowUnauthenticated: boolean
    warning: string | null
  }
  boot: { dbPath: string; line: string }
  asked: { path: string; method: string; status: number; origin: string }
  route: RouteProbe | null
  routeTable: { files: number; entries: number; dynamic: number } | null
  liveness: {
    rows: Array<{ request: string; isProbe: boolean; answers: string }>
    bodyChecks: Array<{ body: string; exact: boolean }>
  }
  origin: {
    origin: string
    host: string
    sameOrigin: boolean
    why:
      | { code: 'same' }
      | { code: 'notUrl' }
      | { code: 'scheme'; protocol: string }
      | { code: 'userinfo' }
      | { code: 'path' }
      | { code: 'query' }
      | { code: 'host'; originHost: string; host: string }
      | { code: 'port'; originPort: string; hostPort: string }
  }
  retry: {
    status: number
    retryable: boolean
    decision: { kind: string; delayMs?: number; reason?: string; status?: number }
    timeline: Array<{ attempt: number; delayMs: number }>
    totalWaitMs: number
  }
  refusals: Array<{
    case: string
    status: number
    envelope: Record<string, unknown>
    overLimit: boolean
  }>
  systemRoute: { method: string; path: string; isSystem: boolean; publicWithoutToken: boolean }
  push: {
    logLine: string
    rows: Array<{ status: number; action: string; reason: string }>
    payload: Record<string, string>
    mixedRun: { sent: number; pruned: number; kept: number; attempted: number }
    unconfigured: { sent: number; pruned: number }
  }
  digest: {
    filter: { subscriber: string | null; reason: string | null; matched: number }
  }
  policy: {
    accepted: Record<string, boolean | string>
    rejected: string[]
    knownKeys: string[]
    conflict: {
      first: boolean
      second: boolean
      value: boolean | undefined
      conflict: boolean
      rule: string
    }
    existingDataReadable: boolean
    organizationEndpointAllowed: boolean
    eventFields: string[]
  }
}

interface ReportWithProbes {
  probes: ProbePayload
}

/**
 * A response body, exactly as it comes back.
 *
 * In its own block and its own line, because a documented body is read character by character: a
 * body folded into a label loses its braces in a proportional font, and a reader who cannot see
 * `{"ok":true}` cannot tell it from prose.
 */
function Body({ text }: { text: string }) {
  return (
    <Scroller
      as="pre"
      className="mt-1 rounded-lg bg-neutral-100/70 p-2 font-mono text-11 leading-4 text-strong dark:bg-(--hub-panel)/70"
    >
      {text}
    </Scroller>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)">
      <span className="text-tertiary">{label}</span>
      <span className="font-medium text-strong">{value}</span>
    </div>
  )
}

/**
 * A value that follows the input only after it has stopped changing for `delayMs`.
 *
 * The probe is a query, so every keystroke that reached the query key was a request to the full
 * report endpoint. Holding the value back until typing pauses sends one request per pause.
 */
function useSettled(value: string, delayMs: number): string {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delayMs)
    return () => window.clearTimeout(timer)
  }, [value, delayMs])
  return settled
}

const PROBE_SETTLE_MS = 400

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-tertiary">
      {label}
      <input
        className="w-full rounded-lg border border-neutral-200 bg-white/60 px-2 py-1 font-mono text-xs text-strong dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function PlatformProbePanel() {
  const { t } = useAppTranslator()
  // Two literal calls on purpose (#3454). `keyMapKeys` in `scripts/gen-surface-catalogs.mjs` reads a
  // map only when the binding name contains KEY and every entry is a bare identifier; these codes
  // carry a hyphen, so a map here would be invisible to the generator, the surface subset would miss
  // both words, and the row would paint the dotted key in both locales.
  // `scripts/check-i18n-dynamic-keys.mjs` ratchets that class, so it is not one to add to either.
  const giveUpReason = (raw: string): string =>
    raw === 'not-retryable'
      ? t('s4.el.platformServer.reason.not-retryable')
      : raw === 'attempts-exhausted'
        ? t('s4.el.platformServer.reason.attempts-exhausted')
        : raw
  const [path, setPath] = useState('/api/platform/server-surface')
  const [method, setMethod] = useState('GET')
  const [status, setStatus] = useState('503')
  const [origin, setOrigin] = useState('')

  const askedPath = useSettled(path, PROBE_SETTLE_MS)
  const askedMethod = useSettled(method, PROBE_SETTLE_MS)
  const askedStatus = useSettled(status, PROBE_SETTLE_MS)
  const askedOrigin = useSettled(origin, PROBE_SETTLE_MS)

  const report = useQuery({
    queryKey: [
      'diagnostics',
      'platform-server',
      'probe',
      askedPath,
      askedMethod,
      askedStatus,
      askedOrigin,
    ],
    queryFn: () =>
      apiGet<ReportWithProbes>('/api/diagnostics/platform-server', {
        path: askedPath,
        method: askedMethod,
        status: askedStatus,
        origin: askedOrigin,
      }),
  })

  const probes = report.data?.probes
  // The probe answers with a code and its facts, never a sentence (#7903): the words are composed
  // here, in the reader's language.
  const originWhyText = (why: ProbePayload['origin']['why']): string => {
    switch (why.code) {
      case 'same':
        return t('s4.el.probe.origin.why.same')
      case 'notUrl':
        return t('s4.el.probe.origin.why.notUrl')
      case 'scheme':
        return t('s4.el.probe.origin.why.scheme', { protocol: why.protocol })
      case 'userinfo':
        return t('s4.el.probe.origin.why.userinfo')
      case 'path':
        return t('s4.el.probe.origin.why.path')
      case 'query':
        return t('s4.el.probe.origin.why.query')
      case 'host':
        return t('s4.el.probe.origin.why.host', { originHost: why.originHost, host: why.host })
      case 'port':
        return t('s4.el.probe.origin.why.port', {
          originPort: why.originPort,
          hostPort: why.hostPort,
        })
    }
  }

  return (
    // Machine values (paths, statuses, bodies) stay Latin inside their own <pre>/input boxes;
    // the prose around them is catalog copy, so the panel follows the interface direction.
    <section className="panel space-y-3 p-4">
      <div>
        <h2 className="text-sm font-semibold text-strong">{t('s4.el.probe.title')}</h2>
        <p className="text-xs text-tertiary">{t('s4.el.probe.intro')}</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Field
          label={t('s4.el.probe.field.path')}
          value={path}
          onChange={setPath}
          placeholder="/api/cards/123"
        />
        <Field
          label={t('s4.el.probe.field.method')}
          value={method}
          onChange={setMethod}
          placeholder="GET"
        />
        <Field
          label={t('s4.el.probe.field.status')}
          value={status}
          onChange={setStatus}
          placeholder="503"
        />
        <Field
          label={t('s4.el.probe.field.origin')}
          value={origin}
          onChange={setOrigin}
          placeholder="http://localhost:3000"
        />
      </div>

      {report.isError ? (
        <LocalizedLoadFailure
          error={report.error}
          what={t('failure.what.probeResult')}
          onRetry={() => void report.refetch()}
        />
      ) : null}

      {probes ? (
        <div className="space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.exposure.q')}</h3>
            {probes.exposure.exposed ? (
              <>
                <Row
                  label={t('s4.el.probe.exposure.bound', {
                    host: probes.exposure.host,
                    port: probes.exposure.port,
                  })}
                  value={t('s4.el.probe.exposure.exposed')}
                />
                <div className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)">
                  <span className="text-tertiary">
                    {probes.exposure.warning
                      ? t('s4.el.probe.exposure.warning')
                      : t('s4.el.probe.exposure.noWarning')}
                  </span>
                  {probes.exposure.warning ? <Body text={probes.exposure.warning} /> : null}
                </div>
              </>
            ) : (
              <Row
                label={t('s4.el.probe.exposure.bound', {
                  host: probes.exposure.host,
                  port: probes.exposure.port,
                })}
                value={t('s4.el.probe.exposure.loopback')}
              />
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.boot.q')}</h3>
            <div className="py-1.5 text-sm">
              <span className="text-tertiary">{t('s4.el.probe.boot.line')}</span>
              <Body text={probes.boot.line} />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.route.q')}</h3>
            {probes.route === null ? (
              <p className="text-xs text-tertiary">{t('s4.el.probe.route.noTable')}</p>
            ) : probes.route.kind === 'match' ? (
              <>
                <Row
                  label={`${probes.asked.method} ${probes.asked.path}`}
                  value={
                    probes.route.pattern
                      ? t('s4.el.probe.route.pattern', { index: probes.route.index ?? 0 })
                      : t('s4.el.probe.route.plain', {
                          path: probes.route.path ?? '',
                          index: probes.route.index ?? 0,
                        })
                  }
                />
                <Row label={t('s4.el.probe.route.why')} value={t('s4.el.probe.route.why.value')} />
                <Row
                  label={t('s4.el.probe.route.system')}
                  value={
                    probes.systemRoute.isSystem
                      ? probes.systemRoute.publicWithoutToken
                        ? t('s4.el.probe.route.system.public')
                        : t('s4.el.probe.route.system.token')
                      : t('s4.el.probe.route.system.no')
                  }
                />
                {probes.routeTable ? (
                  <Row
                    label={t('s4.el.probe.route.table')}
                    value={t('s4.el.probe.route.table.value', {
                      entries: probes.routeTable.entries ?? 0,
                      files: probes.routeTable.files ?? 0,
                      dynamic: probes.routeTable.dynamic,
                    })}
                  />
                ) : null}
              </>
            ) : (
              <Row
                label={`${probes.asked.method} ${probes.asked.path}`}
                value={probes.route.line ?? ''}
              />
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.token.q')}</h3>
            {probes.liveness.rows.map((row) => (
              <Row key={row.request} label={row.request} value={row.answers} />
            ))}
            {probes.liveness.bodyChecks.map((check) => (
              <div
                key={check.body}
                className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-tertiary">{t('s4.el.probe.token.body')}</span>
                  <span className="font-medium text-strong">
                    {check.exact
                      ? t('s4.el.probe.token.body.exact')
                      : t('s4.el.probe.token.body.more')}
                  </span>
                </div>
                <Body text={check.body} />
              </div>
            ))}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.origin.q')}</h3>
            <Row
              label={probes.origin.origin}
              value={
                probes.origin.sameOrigin
                  ? t('s4.el.probe.origin.same')
                  : t('s4.el.probe.origin.different')
              }
            />
            <Row label={t('s4.el.probe.origin.why')} value={originWhyText(probes.origin.why)} />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.retry.q')}</h3>
            <Row
              label={t('s4.el.probe.retry.endpoint', { status: probes.retry.status })}
              value={
                probes.retry.retryable ? t('s4.el.probe.retry.yes') : t('s4.el.probe.retry.no')
              }
            />
            <Row
              label={t('s4.el.probe.retry.afterFirst')}
              value={
                probes.retry.decision.kind === 'retry'
                  ? t('s4.el.probe.retry.retry', { ms: probes.retry.decision.delayMs ?? 0 })
                  : probes.retry.decision.kind === 'delivered'
                    ? t('s4.el.platformServer.delivery.delivered')
                    : t('s4.el.probe.retry.giveUp', {
                        reason: probes.retry.decision.reason
                          ? giveUpReason(probes.retry.decision.reason)
                          : probes.retry.decision.kind,
                      })
              }
            />
            <Row
              label={t('s4.el.probe.retry.timeline')}
              value={probes.retry.timeline.map((step) => `${step.delayMs} ms`).join(' → ')}
            />
            <Row
              label={t('s4.el.probe.retry.totalWait')}
              value={t('s4.el.probe.retry.totalWait.value', {
                s: Math.round(probes.retry.totalWaitMs / 1000),
              })}
            />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.refusals.q')}</h3>
            {probes.refusals.map((refusal) => (
              <div
                key={refusal.case}
                className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-tertiary">{refusal.case}</span>
                  <span className="font-medium text-strong">{refusal.status}</span>
                </div>
                <Body text={JSON.stringify(refusal.envelope)} />
              </div>
            ))}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.push.q')}</h3>
            {probes.push.rows.map((row) => (
              <Row
                key={row.status}
                label={t('s4.el.probe.push.answers', { status: row.status })}
                value={`${row.action} — ${t(row.action === 'prune' ? 's4.el.probe.push.reason.prune' : 's4.el.probe.push.reason.keep')}`}
              />
            ))}
            <div className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)">
              <span className="text-tertiary">{t('s4.el.probe.push.payload')}</span>
              <Body text={JSON.stringify(probes.push.payload)} />
            </div>
            <Row
              label={t('s4.el.probe.push.mixed')}
              value={t('s4.el.probe.push.mixed.value', {
                sent: probes.push.mixedRun.sent,
                pruned: probes.push.mixedRun.pruned,
                kept: probes.push.mixedRun.kept,
              })}
            />
            <div className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)">
              <span className="text-tertiary">{t('s4.el.probe.push.logLine')}</span>
              <Body text={probes.push.logLine} />
            </div>
            <Row
              label={t('s4.el.probe.push.unconfigured')}
              value={t('s4.el.probe.push.unconfigured.value', {
                sent: probes.push.unconfigured.sent,
                pruned: probes.push.unconfigured.pruned,
              })}
            />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.digest.q')}</h3>
            <Row
              label={t('s4.el.probe.digest.typeMismatch.label')}
              value={t('s4.el.probe.digest.typeMismatch.value')}
            />
            <Row
              label={probes.digest.filter.subscriber ?? t('s4.el.probe.digest.filterFallback')}
              value={
                probes.digest.filter.reason === 'rejected-by-filter'
                  ? t('s4.el.probe.digest.rejected', { reason: probes.digest.filter.reason })
                  : t('s4.el.probe.digest.hears')
              }
            />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">{t('s4.el.probe.policy.q')}</h3>
            <Row
              label={t('s4.el.probe.policy.accepted')}
              value={
                Object.entries(probes.policy.accepted)
                  .map(([key, value]) => `${key}=${String(value)}`)
                  .join(', ') || t('s4.el.probe.policy.none')
              }
            />
            <Row
              label={t('s4.el.probe.policy.rejected')}
              value={probes.policy.rejected.join(', ') || t('s4.el.probe.policy.none')}
            />
            <Row
              label={t('s4.el.probe.policy.knownKeys')}
              value={probes.policy.knownKeys.join(', ')}
            />
            <Row
              label={t('s4.el.probe.policy.conflict')}
              value={t('s4.el.probe.policy.conflict.value', {
                value: String(probes.policy.conflict.value),
                conflictSuffix: probes.policy.conflict.conflict
                  ? t('s4.el.probe.policy.conflict.suffix')
                  : '',
                rule: probes.policy.conflict.rule,
              })}
            />
            <Row
              label={t('s4.el.probe.policy.existingData')}
              value={
                probes.policy.existingDataReadable
                  ? t('s4.el.probe.policy.existingData.readable')
                  : t('s4.el.probe.policy.existingData.unreadable')
              }
            />
            <Row
              label={t('s4.el.probe.policy.orgCalls')}
              value={
                probes.policy.organizationEndpointAllowed
                  ? t('s4.el.probe.policy.orgCalls.allowed')
                  : t('s4.el.probe.policy.orgCalls.none')
              }
            />
            <Row
              label={t('s4.el.probe.policy.eventFields')}
              value={probes.policy.eventFields.join(', ')}
            />
          </div>
        </div>
      ) : null}
    </section>
  )
}
