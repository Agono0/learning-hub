'use client'

/**
 * The platform server, on `/diagnostics` (unit C6, spec PLAT-1770 to PLAT-1779).
 *
 * Everything here is read from `/api/platform/server-surface`, which computes it with the server's
 * own rule modules: the resolved bind and its warnings, the guard's verdict ladder probed with this
 * build's configuration, the system routes and their auth tiers, the route manifest, whether
 * `apps/server/src/routes.ts` is still a pure re-export, the parity between the app's platform routes
 * and the server's, and the managed-device policy the app would apply. Nothing on this panel is a
 * restatement of a rule; each line is a result.
 */
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout } from '@/ui'

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

interface ServerSurfaceResponse {
  ok: boolean
  config: {
    url: string
    host: string
    port: number
    hostSource: string
    portSource: string
    exposed: boolean
    warnings: string[]
  }
  bindWarning: string | null
  guard: {
    configured: boolean
    exposed: boolean
    probes: Array<{
      name: string
      method: string
      path: string
      verdict: { ok: boolean; status?: number; reason?: string }
    }>
  }
  system: { routes: Array<{ method: string; path: string; auth: string }> }
  routing: { counts: Record<string, number>; duplicates: string[]; missLine: string }
  manifest: { keys: string[]; matcherCount: number }
  composition: { pure: boolean; exports: number; violations: number; line: string }
  parity: { atParity: boolean; gaps: number; unique: number; lines: string[] }
  policy: {
    keys: string[]
    managed: { channelPinned: boolean; paused: boolean }
    channel: string
    installAllowed: boolean
  }
  db: { path: string; bootLine: string }
  health: { livenessShapeOk: boolean }
}

export function PlatformServerPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const surface = useQuery({
    queryKey: ['platform-server-surface'],
    queryFn: () => apiGet<ServerSurfaceResponse>('/api/platform/server-surface'),
  })
  const data = surface.data

  return (
    <section className={`${GLASS} p-4`} aria-labelledby="platform-server-title">
      <h2 id="platform-server-title" className="text-sm font-semibold">
        {t('c6.server.title')}
      </h2>
      <p className="text-xs opacity-70">{t('c6.server.subtitle')}</p>

      {surface.isError ? <Callout tone="danger">{t('diagnostics.hub.unmeasured')}</Callout> : null}

      {data ? (
        <div className="mt-3 space-y-3 text-xs">
          <p className="opacity-80">
            {t('c6.server.config', {
              url: data.config.url,
              hostSource: data.config.hostSource,
              portSource: data.config.portSource,
            })}
          </p>
          <p className="opacity-70">
            {data.config.exposed ? t('c6.server.exposed') : t('c6.server.loopback')}
          </p>
          {data.bindWarning ? <Callout tone="warning">{data.bindWarning}</Callout> : null}
          {data.config.warnings.map((warning) => (
            <p key={warning} className="opacity-70">
              {warning}
            </p>
          ))}

          <div>
            <p className="opacity-60">{t('c6.server.guard')}</p>
            <ul className="space-y-0.5">
              {data.guard.probes.map((probe) => (
                <li key={probe.name} className="flex justify-between gap-2">
                  <code>
                    {probe.method} {probe.path || probe.name}
                  </code>
                  <span className="opacity-70">
                    {probe.verdict.ok
                      ? t('c6.server.guard.allow')
                      : `${probe.verdict.status} ${probe.verdict.reason}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="opacity-60">{t('c6.server.routes')}</p>
            <ul className="space-y-0.5">
              {data.system.routes.map((route) => (
                <li key={`${route.method} ${route.path}`} className="flex justify-between gap-2">
                  <code>
                    {route.method} {route.path}
                  </code>
                  <span className="opacity-70">
                    {t('c6.server.routes.tier')}: {route.auth}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="opacity-70">
            {t('c6.server.manifest', {
              count: data.manifest.keys.length,
              matcher: data.manifest.matcherCount,
            })}
          </p>
          <p className="opacity-70">
            {t('c6.server.duplicates', { count: data.routing.duplicates.length })}
          </p>
          <p className="opacity-70">
            {t('c6.server.composition', { line: data.composition.line })}
          </p>
          <p className="opacity-70">
            {t('c6.server.parity', { gaps: data.parity.gaps, unique: data.parity.unique })}
          </p>
          {data.parity.lines.map((line) => (
            <p key={line} className="opacity-60">
              {line}
            </p>
          ))}
          <p className="opacity-70">
            {t('c6.server.policy', {
              keys: data.policy.keys.length,
              channel: data.policy.channel,
              install: data.policy.installAllowed ? 'yes' : 'no',
            })}
          </p>
          <p className="opacity-70">{t('c6.server.db', { path: data.db.path })}</p>
          <p className="opacity-70">
            {t('c6.server.health', {
              ok: data.health.livenessShapeOk ? '{"ok":true}' : 'not exact',
            })}
          </p>
        </div>
      ) : null}
    </section>
  )
}
