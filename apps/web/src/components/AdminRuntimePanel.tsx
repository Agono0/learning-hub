'use client'

/**
 * Settings > Admin console: the database file's own state and what a seed would do to it
 * (spec 15.09, unit T6). The schema version, the migrations the file has recorded and the
 * registry steps it has not run come from `/api/admin/runtime`, which reads the same rows the
 * migration runner writes; the seed line is the seed guard's own answer for this process's
 * target, so the console cannot claim a seed would run when the seed itself would refuse.
 *
 * A readout that cannot be loaded is shown as unavailable, never as green. Layout uses logical
 * properties only, so it mirrors in Arabic.
 */
import { useQuery } from '@tanstack/react-query'
import { Callout, Panel, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

interface AppliedMigration {
  id: number
  name: string
  appliedAt: string
}

interface RuntimePayload {
  schema: {
    version: number
    registryVersion: number
    applied: AppliedMigration[]
    pending: { id: number; name: string }[]
  }
  seed: {
    allowed: boolean
    refusal: string | null
    override: { name: string; value: string } | null
  }
}

/** The seed guard's own refusal code, worded through the catalog; an unknown one gets the generic line. */
function seedRefusalKey(refusal: string | null): string {
  if (refusal === 'production-environment') return 'admin.runtime.seed.refusedEnvironment'
  if (refusal === 'production-database') return 'admin.runtime.seed.refusedDatabase'
  return 'admin.runtime.seed.refused'
}

export function AdminRuntimePanel({ locale }: { locale: string }) {
  const { t, dir } = useAppTranslator(locale)
  const query = useQuery<RuntimePayload>({
    queryKey: ['admin-console', 'runtime'],
    queryFn: () => apiGet<RuntimePayload>('/api/admin/runtime'),
  })

  return (
    <Panel dir={dir} title={t('admin.runtime.title')}>
      <p className="text-sm text-tertiary">{t('admin.runtime.intro')}</p>
      {query.isPending ? (
        <Skeleton className="mt-3 h-24 w-full" />
      ) : query.isError ? (
        <Callout tone="warning">{t('admin.runtime.unavailable')}</Callout>
      ) : (
        <div className="mt-3 space-y-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-tertiary">{t('admin.runtime.version')}</dt>
            <dd>
              <bdi dir="ltr">
                {query.data.schema.version} / {query.data.schema.registryVersion}
              </bdi>
            </dd>
          </dl>
          <Callout tone={query.data.seed.allowed ? 'success' : 'warning'}>
            {query.data.seed.allowed
              ? t('admin.runtime.seed.allowed')
              : t(seedRefusalKey(query.data.seed.refusal))}
            {!query.data.seed.allowed && query.data.seed.override ? (
              <span className="mt-2 block">
                <span className="block">{t('admin.runtime.seed.override')}</span>
                <bdi dir="ltr" className="mt-1 block font-mono text-xs">
                  {query.data.seed.override.name}={query.data.seed.override.value}
                </bdi>
              </span>
            ) : null}
          </Callout>
          <section className="space-y-2">
            <h3 className="text-sm font-medium">{t('admin.runtime.applied')}</h3>
            <ul className="max-h-64 space-y-1 overflow-auto text-sm">
              {query.data.schema.applied.map((migration) => (
                <li key={migration.id} className="flex justify-between gap-4">
                  <span dir="ltr">
                    {migration.id} {migration.name}
                  </span>
                  <span className="text-tertiary" dir="ltr">
                    {migration.appliedAt.slice(0, 10)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-medium">{t('admin.runtime.pending')}</h3>
            {query.data.schema.pending.length === 0 ? (
              <p className="text-sm text-tertiary">{t('admin.runtime.none')}</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {query.data.schema.pending.map((migration) => (
                  <li key={migration.id} dir="ltr">
                    {migration.id} {migration.name}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Panel>
  )
}
