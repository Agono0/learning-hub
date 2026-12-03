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
import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { Callout } from '@/ui/Feedback'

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
  origin: { origin: string; host: string; sameOrigin: boolean; reason: string }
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
    <pre className="mt-1 overflow-x-auto rounded-lg bg-neutral-100/70 p-2 font-mono text-[11px] leading-4 text-strong dark:bg-(--hub-panel)/70">
      {text}
    </pre>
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
  const [path, setPath] = useState('/api/platform/server-surface')
  const [method, setMethod] = useState('GET')
  const [status, setStatus] = useState('503')
  const [origin, setOrigin] = useState('')

  const report = useQuery({
    queryKey: ['diagnostics', 'platform-server', 'probe', path, method, status, origin],
    queryFn: () =>
      apiGet<ReportWithProbes>('/api/diagnostics/platform-server', {
        path,
        method,
        status,
        origin,
      }),
  })

  const probes = report.data?.probes

  return (
    // The copy here is English, like the page it sits on, so the panel is laid out left to right
    // even in an Arabic interface: an English question mark in a right-to-left line lands at the
    // visual start of the sentence, which reads as a typo rather than as a question.
    <section className="panel space-y-3 p-4" dir="ltr">
      <div>
        <h2 className="text-sm font-semibold text-strong">Ask the rules</h2>
        <p className="text-xs text-tertiary">
          These inputs are a table lookup, not a request. Nothing is called and nothing is sent: the
          path is compared against the route files this build ships, and the status and origin are
          run through the same rules the server decides with.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Path" value={path} onChange={setPath} placeholder="/api/cards/123" />
        <Field label="Method" value={method} onChange={setMethod} placeholder="GET" />
        <Field
          label="A webhook answers with status"
          value={status}
          onChange={setStatus}
          placeholder="503"
        />
        <Field
          label="Origin to compare"
          value={origin}
          onChange={setOrigin}
          placeholder="http://localhost:3000"
        />
      </div>

      {report.isError ? <Callout tone="danger">The probe could not be answered.</Callout> : null}

      {probes ? (
        <div className="space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-strong">
              Is this server reachable from outside this machine?
            </h3>
            {probes.exposure.exposed ? (
              <>
                <Row
                  label={`Bound to ${probes.exposure.host}:${probes.exposure.port}`}
                  value="beyond loopback, so another machine can reach this port"
                />
                <div className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)">
                  <span className="text-tertiary">
                    {probes.exposure.warning
                      ? 'The warning this bind prints'
                      : 'No warning: a token is set, so every request must carry it'}
                  </span>
                  {probes.exposure.warning ? <Body text={probes.exposure.warning} /> : null}
                </div>
              </>
            ) : (
              <Row
                label={`Bound to ${probes.exposure.host}:${probes.exposure.port}`}
                value="loopback only, so the exposed-bind warning cannot fire here"
              />
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">Which database did it open?</h3>
            <div className="py-1.5 text-sm">
              <span className="text-tertiary">The line this process prints at boot</span>
              <Body text={probes.boot.line} />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">
              Which route would answer this path?
            </h3>
            {probes.route === null ? (
              <p className="text-xs text-tertiary">
                This build has no route files to read, so the question cannot be answered here.
              </p>
            ) : probes.route.kind === 'match' ? (
              <>
                <Row
                  label={`${probes.asked.method} ${probes.asked.path}`}
                  value={
                    probes.route.pattern
                      ? `a pattern route at position ${probes.route.index}`
                      : `${probes.route.path} at position ${probes.route.index}`
                  }
                />
                <Row
                  label="Why this one"
                  value="the first entry whose method matches, which is the order the dispatcher scans"
                />
                <Row
                  label="Is it one of the server's system routes?"
                  value={
                    probes.systemRoute.isSystem
                      ? probes.systemRoute.publicWithoutToken
                        ? 'yes, and it answers without a token'
                        : 'yes, and it needs one'
                      : 'no, so it goes through the normal guard'
                  }
                />
                {probes.routeTable ? (
                  <Row
                    label="Table"
                    value={`${probes.routeTable.entries} entries from ${probes.routeTable.files} route files, ${probes.routeTable.dynamic} of them dynamic`}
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
            <h3 className="text-xs font-semibold text-strong">
              Does this request answer without a token?
            </h3>
            {probes.liveness.rows.map((row) => (
              <Row key={row.request} label={row.request} value={row.answers} />
            ))}
            {probes.liveness.bodyChecks.map((check) => (
              <div
                key={check.body}
                className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-tertiary">A body the probe could return</span>
                  <span className="font-medium text-strong">
                    {check.exact
                      ? 'the exact probe answer'
                      : 'more than the probe answers, so not it'}
                  </span>
                </div>
                <Body text={check.body} />
              </div>
            ))}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">
              Why was this origin refused, or not?
            </h3>
            <Row
              label={probes.origin.origin}
              value={probes.origin.sameOrigin ? 'same origin as this host' : 'not the same origin'}
            />
            <Row label="Why" value={probes.origin.reason} />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">
              Is this failure retried, and when is the next attempt?
            </h3>
            <Row
              label={`An endpoint that answers ${probes.retry.status}`}
              value={probes.retry.retryable ? 'yes, retried' : 'no, not retried'}
            />
            <Row
              label="After the first attempt"
              value={
                probes.retry.decision.kind === 'retry'
                  ? `retry after ${probes.retry.decision.delayMs} ms`
                  : `give up (${probes.retry.decision.reason ?? probes.retry.decision.kind})`
              }
            />
            <Row
              label="The delays, attempt by attempt"
              value={probes.retry.timeline.map((step) => `${step.delayMs} ms`).join(' → ')}
            />
            <Row label="Total wait" value={`${Math.round(probes.retry.totalWaitMs / 1000)} s`} />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">
              What does a refused request get back?
            </h3>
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
            <h3 className="text-xs font-semibold text-strong">
              Is this failed push subscription deleted or kept?
            </h3>
            {probes.push.rows.map((row) => (
              <Row
                key={row.status}
                label={`The push service answers ${row.status}`}
                value={`${row.action} — ${row.reason}`}
              />
            ))}
            <div className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)">
              <span className="text-tertiary">The payload a push carries</span>
              <Body text={JSON.stringify(probes.push.payload)} />
            </div>
            <Row
              label="A run of three: one sent, one pruned, one that failed"
              value={`${probes.push.mixedRun.sent} sent, ${probes.push.mixedRun.pruned} pruned, ${probes.push.mixedRun.kept} kept after a failure`}
            />
            <div className="border-b border-neutral-200 py-1.5 text-sm last:border-0 dark:border-(--hub-border)">
              <span className="text-tertiary">The line that run writes to the log</span>
              <Body text={probes.push.logLine} />
            </div>
            <Row
              label="A run with no VAPID pair"
              value={`${probes.push.unconfigured.sent} sent, ${probes.push.unconfigured.pruned} pruned — nothing attempted`}
            />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">
              Why would a subscriber be left out of a digest?
            </h3>
            <Row label="The event type is not the one it wants" value="skipped as type-mismatch" />
            <Row
              label={probes.digest.filter.subscriber ?? 'A subscriber with its own field filter'}
              value={
                probes.digest.filter.reason === 'rejected-by-filter'
                  ? `skipped as ${probes.digest.filter.reason}: its own filter said no to this event`
                  : 'would hear this event'
              }
            />
          </div>

          <div>
            <h3 className="text-xs font-semibold text-strong">
              What does this managed-policy payload resolve to?
            </h3>
            <Row
              label="Values it sets"
              value={
                Object.entries(probes.policy.accepted)
                  .map(([key, value]) => `${key}=${String(value)}`)
                  .join(', ') || 'none'
              }
            />
            <Row
              label="Values it got wrong, so the last good one stays"
              value={probes.policy.rejected.join(', ') || 'none'}
            />
            <Row label="Keys an install may set" value={probes.policy.knownKeys.join(', ')} />
            <Row
              label="A device saying no and the cloud saying yes"
              value={`resolves to ${String(probes.policy.conflict.value)}${probes.policy.conflict.conflict ? ', conflict reported' : ''} — ${probes.policy.conflict.rule}`}
            />
            <Row
              label="Data created while a feature was on"
              value={probes.policy.existingDataReadable ? 'stays readable' : 'unreadable'}
            />
            <Row
              label="Organization-bound network calls"
              value={probes.policy.organizationEndpointAllowed ? 'allowed' : 'none exist in v1'}
            />
            <Row label="What a policy event may log" value={probes.policy.eventFields.join(', ')} />
          </div>
        </div>
      ) : null}
    </section>
  )
}
