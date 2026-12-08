'use client'

/**
 * Capacity > feature flags: what each flag evaluates to for this workspace, read from
 * /api/admin/flags (spec FFL-001 / FFL-002, unit T6). The evaluation is the route's, which is
 * `evaluateFlag`'s; this section only renders it.
 *
 * The store's own state is shown before the flags: when the store cannot be read the section says
 * so, because a list of flags all reading "off" looks the same as a working store with everything
 * off, and only one of those is true.
 */
import { useQuery } from '@tanstack/react-query'
import { Badge, Callout, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useConsoleWorkspace } from '@/lib/console-workspace'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { FlagGateReason } from '@learning-hub/core/flags/evaluate'
import type { Translator } from '@learning-hub/core/i18n'
import '@/ui/lane-catalogs/subsets/src-components--a16-shared-device'

interface FlagRow {
  name: string
  surfaces: string[]
  rolloutPercent: number
  enabled: boolean
  reason: FlagGateReason
  source: 'snapshot' | 'last_good' | 'missing'
}

interface FlagsPayload {
  reachable: boolean
  workspaceId: string
  flags: FlagRow[]
}

/**
 * The gate's answer as one line. The route names the code and, for a rollout, the two numbers the
 * answer is about; this panel is the only place that words it, so the line follows the reader.
 *
 * Every branch is a literal `t()` call rather than a key built from the code at render: a key
 * assembled that way is invisible to the surface-catalog generator, and the panel would paint the
 * dotted key name instead of a sentence.
 */
function reasonText(reason: FlagGateReason, t: Translator['t']): string {
  switch (reason.code) {
    case 'noSnapshot':
      return t('capacity.featureFlags.reason.noSnapshot')
    case 'notInSnapshot':
      return t('capacity.featureFlags.reason.notInSnapshot')
    case 'offForEveryone':
      return t('capacity.featureFlags.reason.offForEveryone')
    case 'onForEveryone':
      return t('capacity.featureFlags.reason.onForEveryone')
    case 'rollout':
      return t('capacity.featureFlags.reason.rollout', {
        bucket: reason.bucket,
        percent: reason.percent,
      })
  }
}

export function CapacityFeatureFlags() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  // The flags are one workspace's (#6956), so the panel reads the workspace the rest of the console
  // acts on instead of a fixed `default`: a fixed id would show an empty list on every install whose
  // workspace is not called that, and the copy promises a per-workspace answer.
  const { workspaceId } = useConsoleWorkspace()
  const query = useQuery<FlagsPayload>({
    queryKey: ['capacity', 'feature-flags', workspaceId],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<FlagsPayload>(`/api/admin/flags?workspaceId=${encodeURIComponent(workspaceId!)}`),
  })

  return (
    <section className="space-y-3" dir={dir} aria-labelledby="capacity-flags-h">
      <div>
        <h2 id="capacity-flags-h" className="text-lg font-semibold text-strong">
          {t('capacity.featureFlags.heading')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('capacity.featureFlags.intro')}</p>
      </div>
      {query.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : query.isError ? (
        <Callout tone="warning">{t('capacity.featureFlags.unavailable')}</Callout>
      ) : !query.data.reachable ? (
        <Callout tone="warning">{t('capacity.featureFlags.storeUnreachable')}</Callout>
      ) : query.data.flags.length === 0 ? (
        <p className="text-sm text-secondary">{t('capacity.featureFlags.empty')}</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {query.data.flags.map((flag) => (
            <li key={flag.name} className="flex items-center justify-between gap-3">
              <span dir="ltr">{flag.name}</span>
              <span className="flex items-center gap-2">
                <Badge tone={flag.enabled ? 'success' : 'neutral'}>
                  {flag.enabled ? t('capacity.featureFlags.on') : t('capacity.featureFlags.off')}
                </Badge>
                <span className="text-secondary">{reasonText(flag.reason, t)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
