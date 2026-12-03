'use client'

/**
 * The platform server, on `/diagnostics` (unit C6, spec PLAT-1770 to PLAT-1779).
 *
 * This is the summary: what the server bound to, whether `apps/server/src/routes.ts` is still a pure
 * re-export, whether the route areas shadow each other, whether the hosts agree, and which
 * managed-device policy this install is under. The per-request view - the guard's verdict ladder,
 * the system routes with their auth tiers, the route manifest - is the deeper screen this links to,
 * so the two do not show the same wall twice.
 */
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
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
  areas: {
    sizes: Array<{ area: string; routes: number }>
    shadows: Array<{ key: string; winner: string; shadowed: string[] }>
    empty: string[]
  }
  composition: { pure: boolean; exports: number; violations: number; line: string }
  parity: { atParity: boolean; gaps: number; unique: number; lines: string[] }
  policy: {
    keys: string[]
    managed: { channelPinned: boolean; paused: boolean }
    channel: string
    installAllowed: boolean
  }
  db: { path: string; bootLine: string }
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
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="platform-server-title" className="text-sm font-semibold">
            {t('c6.server.title')}
          </h2>
          <p className="text-xs opacity-70">{t('c6.server.subtitle')}</p>
        </div>
        <Link className="text-xs underline opacity-80" href="/diagnostics/platform-server">
          {t('c6.server.more')}
        </Link>
      </div>

      {surface.isError ? <Callout tone="danger">{t('diagnostics.hub.unmeasured')}</Callout> : null}

      {data ? (
        <div className="mt-3 space-y-2 text-xs">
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
          <p className="opacity-70">
            {t('c6.server.composition', { line: data.composition.line })}
          </p>
          <p className="opacity-70">
            {t('c6.server.areas', {
              areas: data.areas.sizes.length,
              shadows: data.areas.shadows.length,
            })}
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
        </div>
      ) : null}
    </section>
  )
}
