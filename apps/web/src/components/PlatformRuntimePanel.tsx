/**
 * Settings > Platform runtime: what the headless server serves, and how it is
 * configured.
 *
 * Two questions an operator could not answer from inside the app before this
 * page: which routes does the server actually expose (and which of them need a
 * token), and is it bound to loopback or to every interface. Both come from the
 * server itself (`GET /platform/manifest`, `GET /platform/runtime`), which
 * builds them from the same platform rules it enforces — the page renders what
 * the process reports, and invents nothing.
 *
 * This is a server component: the headless server has no CORS headers, so a
 * browser fetch from the app origin would be blocked. The fetch happens here, on
 * the Next server, and the page renders the result. When the server is not
 * running — the common case for someone who only uses the web app — the page
 * says so in the server's own error envelope shape rather than showing an empty
 * table that could be mistaken for "no routes".
 */
'use client'

import { useQuery } from '@tanstack/react-query'
import { RefreshCw, ServerCog } from 'lucide-react'
import { GlassPanel } from '@/components/ui/glass-panel'
import { apiGet } from '@/lib/transport'
import { LoadFailure } from '@/ui/LoadFailure'
import type {
  FetchResult,
  ManifestEntry,
  ManifestResponse,
  RuntimeResponse,
} from '@/server/platform-runtime'

function secondsToUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m`
  return `${seconds}s`
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="panel-inset p-3">
      <p className="text-xs font-medium uppercase tracking-wider text-tertiary">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
      {hint ? <p className="mt-1 text-xs text-tertiary">{hint}</p> : null}
    </div>
  )
}

const AUTH_STYLES: Record<ManifestEntry['auth'], string> = {
  public: 'bg-(--ac-soft) text-(--ac-strong)',
  token: 'bg-(--warn-soft,var(--ac-soft)) text-(--warn-strong,var(--ac-strong))',
  open: 'bg-(--ac-soft) text-tertiary',
}

const AUTH_LABEL: Record<ManifestEntry['auth'], string> = {
  public: 'public',
  token: 'needs token',
  open: 'open',
}

interface PlatformRuntimeEnvelope {
  ok: boolean
  base: string
  runtime: FetchResult<RuntimeResponse>
  manifest: FetchResult<ManifestResponse>
}

/**
 * The panel's heading, rendered once. Each of the three branches used to carry its own copy of this
 * markup, so the panel had three headings where the page is supposed to have one, and only the loaded
 * branch's copy was wired to `aria-labelledby` (#6510).
 */
function PanelHeading() {
  return (
    <h1 id="platform-runtime-heading" className="flex items-center gap-2 text-xl font-semibold">
      <ServerCog aria-hidden className="size-5 text-tertiary" />
      Platform runtime
    </h1>
  )
}

export function PlatformRuntimePanel() {
  const query = useQuery({
    queryKey: ['platform-runtime'],
    queryFn: () => apiGet<PlatformRuntimeEnvelope>('/api/platform/runtime'),
    staleTime: 0,
  })

  // A read that failed is not a read still in flight: without this the page said "Reading the
  // headless server..." for good, and a server that was down read as a hang (#5663).
  if (query.isError && !query.data) {
    return (
      <section className="space-y-4" aria-labelledby="platform-runtime-heading">
        <PanelHeading />
        <LoadFailure
          error={query.error}
          what="failure.what.this"
          onRetry={() => void query.refetch()}
        />
      </section>
    )
  }

  if (query.isLoading || !query.data) {
    return (
      <section className="space-y-4" aria-labelledby="platform-runtime-heading" aria-busy>
        <PanelHeading />
        <p className="text-sm text-tertiary">Reading the headless server…</p>
      </section>
    )
  }

  const { base, runtime, manifest } = query.data

  const unreachable = runtime.kind === 'error' && manifest.kind === 'error'
  const entries = manifest.kind === 'ok' ? manifest.data.entries : []
  const shownEntries = entries.slice(0, 60)
  const getCount = manifest.kind === 'ok' ? (manifest.data.counts.GET ?? 0) : 0
  const postCount = manifest.kind === 'ok' ? (manifest.data.counts.POST ?? 0) : 0

  return (
    <section className="space-y-4" aria-labelledby="platform-runtime-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <PanelHeading />
          <p className="mt-1 max-w-2xl text-sm text-tertiary">
            What the headless server exposes and how this process is bound. Read from{' '}
            <code className="inline-block whitespace-nowrap rounded bg-(--ac-soft) px-1 py-0.5 text-xs">
              {base}
            </code>{' '}
            at page load; nothing here is cached.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="inline-flex items-center gap-2 rounded-lg border border-(--ac-soft) px-3 py-2 text-sm hover:bg-(--ac-soft) [@media(pointer:coarse)]:min-h-11"
        >
          <RefreshCw aria-hidden className="size-4" />
          Refresh
        </button>
      </div>

      {unreachable ? (
        <GlassPanel
          radius={18}
          className="space-y-2 border-s-4 border-l-(--warn-strong,var(--ac-strong)) p-4"
        >
          <p className="font-semibold">The headless server is not answering</p>
          <p className="text-sm text-tertiary">
            The web app runs without it; this page is the only place that needs it. Start it with{' '}
            <code className="inline-block whitespace-nowrap rounded bg-(--ac-soft) px-1 py-0.5 text-xs">
              npm run serve
            </code>
            , or point this page at another instance with{' '}
            <code className="inline-block whitespace-nowrap rounded bg-(--ac-soft) px-1 py-0.5 text-xs">
              LEARNING_HUB_SERVER_URL
            </code>
            .
          </p>
          <dl className="mt-2 space-y-2 text-sm">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
              <dt className="shrink-0 text-tertiary sm:w-16">error</dt>
              <dd className="break-words font-mono text-xs">{runtime.message}</dd>
            </div>
            {runtime.detail ? (
              <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
                <dt className="shrink-0 text-tertiary sm:w-16">detail</dt>
                <dd className="break-words font-mono text-xs text-tertiary">{runtime.detail}</dd>
              </div>
            ) : null}
          </dl>
        </GlassPanel>
      ) : null}

      {runtime.kind === 'ok' ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Server"
              value={`${runtime.data.name} ${runtime.data.version}`}
              hint={`up ${secondsToUptime(runtime.data.uptimeSeconds)}`}
            />
            <Stat
              label="Bound to"
              value={`${runtime.data.bind.host}:${runtime.data.bind.port}`}
              hint={`host from ${runtime.data.bind.hostSource}, port from ${runtime.data.bind.portSource}`}
            />
            <Stat
              label="Reachable from"
              value={runtime.data.bind.exposed ? 'other machines' : 'this machine only'}
              hint={runtime.data.bind.exposed ? 'no authentication on this port' : 'loopback bind'}
            />
            <Stat
              label="Token"
              value={runtime.data.guard.tokenConfigured ? 'configured' : 'not set'}
              hint={
                runtime.data.guard.tokenConfigured
                  ? 'every request needs it except /healthz'
                  : 'requests are accepted from the served hosts only'
              }
            />
          </div>

          {runtime.data.bind.exposed ? (
            <GlassPanel
              radius={18}
              className="border-s-4 border-l-(--warn-strong,var(--ac-strong)) p-4"
            >
              <p className="font-semibold">This server listens beyond loopback</p>
              {runtime.data.bind.warnings.map((warning) => (
                <p key={warning} className="mt-1 text-sm text-tertiary">
                  {warning}
                </p>
              ))}
            </GlassPanel>
          ) : null}

          <div className="panel p-4">
            <h2 className="text-sm font-semibold">Database</h2>
            <p className="mt-1 break-all font-mono text-xs text-tertiary">{runtime.data.db}</p>
          </div>
        </>
      ) : null}

      <div className="panel p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold">Route surface</h2>
          {manifest.kind === 'ok' ? (
            <p className="text-xs text-tertiary">
              {manifest.data.total} routes: {getCount} GET, {postCount} POST
              {manifest.data.matcherCount > 0
                ? `, ${manifest.data.matcherCount} matcher routes not listed`
                : ''}
            </p>
          ) : null}
        </div>

        {manifest.kind === 'ok' ? (
          <p className="mt-2 text-xs text-tertiary">
            <span className="font-medium">public</span> is the liveness probe, served without a
            token; <span className="font-medium">open</span> means no token is configured, so every
            route is served; with a token set, every route except the probe reads{' '}
            <span className="font-medium">needs token</span>.
          </p>
        ) : null}

        {manifest.kind === 'error' ? (
          unreachable ? (
            <p className="mt-3 text-sm text-tertiary">
              Not available while the server is not answering. The error is shown above.
            </p>
          ) : (
            <div className="mt-3 space-y-1 text-sm">
              <p className="font-mono text-xs">{manifest.message}</p>
              {manifest.detail ? (
                <p className="font-mono text-xs text-tertiary">{manifest.detail}</p>
              ) : null}
            </div>
          )
        ) : entries.length === 0 ? (
          <p className="mt-3 text-sm text-tertiary">
            The server reports no routes. That is unusual: a server with an empty table answers 404
            to everything.
          </p>
        ) : (
          <>
            <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-(--ac-soft)/60">
              <table className="w-auto min-w-[420px] border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-(--ac-soft)">
                    <th
                      scope="col"
                      className="py-2 pe-3 text-xs font-medium uppercase tracking-wider text-tertiary"
                    >
                      Method
                    </th>
                    <th
                      scope="col"
                      className="py-2 pe-3 text-xs font-medium uppercase tracking-wider text-tertiary"
                    >
                      Path
                    </th>
                    <th
                      scope="col"
                      className="py-2 text-xs font-medium uppercase tracking-wider text-tertiary"
                    >
                      Access
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shownEntries.map((entry) => (
                    <tr key={entry.key} className="border-b border-(--ac-soft)/60 last:border-0">
                      <td className="py-2 pe-3 font-mono text-xs">{entry.method}</td>
                      <td className="py-2 pe-3 font-mono text-xs">{entry.path ?? '(matcher)'}</td>
                      <td className="py-2 pe-3 text-end">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-xs ${AUTH_STYLES[entry.auth]}`}
                        >
                          {AUTH_LABEL[entry.auth]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-tertiary">
              Showing {shownEntries.length} of {entries.length} routes
              {entries.length > shownEntries.length ? '; the full list is at ' : ''}
              <code className="inline-block whitespace-nowrap rounded bg-(--ac-soft) px-1 py-0.5">
                /platform/manifest
              </code>
              .
            </p>
          </>
        )}
      </div>
    </section>
  )
}
