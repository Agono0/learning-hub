'use client'

/**
 * Settings > Sub-processors (SUB-001 to SUB-003, spec 15.47). Who else touches the data, what they
 * touch and where, read from the published list.
 *
 * Any member can read this page, not only owners. When no list has been published the page says
 * that plainly rather than showing an empty table, because an empty table reads as "nobody", and
 * "nobody" is a claim this page is not entitled to make.
 */
import { useQuery } from '@tanstack/react-query'
import { Callout, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

interface SubProcessor {
  name: string
  purpose: string
  dataCategories: string[]
  location: string
}

interface SubProcessorsPayload {
  published: boolean
  entries?: SubProcessor[]
  version?: number
  updatedOn?: string
  note: string
  dpaLink: string
  readableBy: string
  noticeDays: number
}

export default function SubProcessorsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const query = useQuery<SubProcessorsPayload>({
    queryKey: ['legal', 'sub-processors'],
    queryFn: () => apiGet<SubProcessorsPayload>('/api/legal/sub-processors'),
  })

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6" dir={dir}>
      <PageHeader title={t('subprocessors.title')} subtitle={t('subprocessors.intro')} />
      {query.isPending ? (
        <Skeleton className="h-24 w-full" />
      ) : query.isError ? (
        <Callout tone="warning">{t('subprocessors.unavailable')}</Callout>
      ) : !query.data.published ? (
        <Callout tone="neutral">
          <p>{t('subprocessors.notPublished')}</p>
          <p className="mt-2 text-sm">{query.data.note}</p>
        </Callout>
      ) : (
        <>
          <p className="text-sm text-secondary">
            {t('subprocessors.versionLine', {
              version: query.data.version ?? 0,
              date: query.data.updatedOn ?? '',
            })}
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-start">{t('subprocessors.name')}</th>
                <th className="text-start">{t('subprocessors.purpose')}</th>
                <th className="text-start">{t('subprocessors.data')}</th>
                <th className="text-start">{t('subprocessors.location')}</th>
              </tr>
            </thead>
            <tbody>
              {(query.data.entries ?? []).map((entry) => (
                <tr key={entry.name}>
                  <td dir="ltr">{entry.name}</td>
                  <td>{entry.purpose}</td>
                  <td>{entry.dataCategories.join(', ')}</td>
                  <td>{entry.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm text-secondary">{query.data.note}</p>
          <a className="text-sm underline" href={query.data.dpaLink}>
            {t('subprocessors.dpaLink')}
          </a>
        </>
      )}
    </main>
  )
}
