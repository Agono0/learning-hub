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
import { useAppFormatters } from '@/lib/format'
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
  noticeDays: number
}

/**
 * The published date as a reader sees dates. The stored value is an ISO day, and printing it raw put
 * `2026-11-01` into a sentence that formats every other date through the reader's calendar and
 * numerals. A value that does not parse falls back to the raw text rather than to "Invalid Date".
 */
function publishedDate(raw: string | undefined, format: (date: Date) => string): string {
  if (!raw) return ''
  const at = new Date(raw)
  return Number.isNaN(at.getTime()) ? raw : format(at)
}

/**
 * The data processing agreement link goes into `href` only when its scheme is safe. A stored
 * `javascript:` or `data:` value would otherwise become a live link on a compliance page. A root
 * path on this site and an https address pass; anything else is shown as plain text, not as a link.
 */
function safeDpaHref(raw: string | undefined): string | null {
  if (!raw) return null
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

export default function SubProcessorsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const format = useAppFormatters()
  /**
   * A location is a region code, not a word: printing `eu` and `mena` at a reader made a compliance
   * page read like a config file. The label comes from the residency catalog, and a code that
   * catalog does not know is shown uppercased rather than as a raw key, so an unknown code is still
   * readable and still visibly unformatted.
   */
  const regionLabel = (code: string): string => {
    const key = `residency.region.${code}`
    const label = t(key)
    return label === key ? code.toUpperCase() : label
  }
  const query = useQuery<SubProcessorsPayload>({
    queryKey: ['legal', 'sub-processors'],
    queryFn: () => apiGet<SubProcessorsPayload>('/api/legal/sub-processors'),
  })
  const dpaHref = query.data ? safeDpaHref(query.data.dpaLink) : null

  return (
    <div className="flex w-full flex-col gap-6" dir={dir}>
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
              date: publishedDate(query.data.updatedOn, format.date),
            })}
          </p>
          {/* Under `sm` a four-column table of vendor prose cannot show its rows: at 390 the columns
              crush until words break mid-line, and a horizontal scroll there is invisible until the
              reader happens to drag the table sideways. Each entry becomes a labelled block instead,
              and the table is what `sm` and up get. */}
          <ul className="flex flex-col gap-3 sm:hidden">
            {(query.data.entries ?? []).map((entry) => (
              <li
                key={entry.name}
                className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
              >
                <p className="font-medium" dir="ltr">
                  {entry.name}
                </p>
                <dl className="mt-2 flex flex-col gap-1.5 text-sm">
                  <div>
                    <dt className="text-xs text-tertiary">{t('subprocessors.purpose')}</dt>
                    <dd>{entry.purpose}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-tertiary">{t('subprocessors.data')}</dt>
                    <dd>{entry.dataCategories.join(', ')}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-tertiary">{t('subprocessors.location')}</dt>
                    <dd>{regionLabel(entry.location)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="pe-3 pb-2 text-start">{t('subprocessors.name')}</th>
                  <th className="pe-3 pb-2 text-start">{t('subprocessors.purpose')}</th>
                  <th className="pe-3 pb-2 text-start">{t('subprocessors.data')}</th>
                  <th className="pb-2 text-start">{t('subprocessors.location')}</th>
                </tr>
              </thead>
              <tbody>
                {(query.data.entries ?? []).map((entry) => (
                  <tr key={entry.name} className="align-top">
                    <td className="pe-3" dir="ltr">
                      {entry.name}
                    </td>
                    <td className="pe-3">{entry.purpose}</td>
                    <td className="pe-3">{entry.dataCategories.join(', ')}</td>
                    <td>{regionLabel(entry.location)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-secondary">{query.data.note}</p>
          <p className="text-sm text-secondary">
            {t('subprocessors.noticeDays', { days: query.data.noticeDays })}
          </p>
          {dpaHref !== null ? (
            <a className="text-sm underline" href={dpaHref}>
              {t('subprocessors.dpaLink')}
            </a>
          ) : (
            <p className="text-sm text-secondary">{t('subprocessors.dpaLink')}</p>
          )}
        </>
      )}
    </div>
  )
}
