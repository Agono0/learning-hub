'use client'

/**
 * Spec honesty — how the specification stands against its own checks (22.22, REL-2401 to REL-2404).
 *
 * The numbers come from an artifact the check writes when it is asked to, so this page reads one
 * file and shows what that check saw: when it measured and at which commit. Three lists follow,
 * each a link to the file and line it names, because a count a maintainer cannot click through is a
 * number they have to go and find by hand.
 *
 * The pin count is shown apart from the other two and marked as a wording check: a file whose pin is
 * written differently counts as unpinned even when its claims are current, so it is not the same
 * kind of number as a dangling citation.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileWarning, ListChecks, ShieldQuestion } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { measuredAtText } from '@/lib/measurement-time'
import { citationHref } from '@/lib/spec-honesty-ref'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../diagnostics-lane-catalogs'

interface SpecHonesty {
  measuredAt: string
  commit: string
  counts: {
    files: number
    pinned: number
    definitions: number
    citations: number
    dangling: number
    duplicates: number
  }
  listsAvailable: boolean
  dangling: Array<{ id: string; path: string; line: number }>
  duplicates: Array<{ id: string; path: string; line: number }>
  unpinned: Array<{ path: string }>
}

/** A body the server did not describe is not a measurement: the report reads `commit`, `counts`
 * and three lists on every row, so an unshaped one shows the same "unmeasured" callout a failed
 * read shows instead of throwing. */
function isSpecHonesty(value: SpecHonesty | undefined): value is SpecHonesty {
  return Boolean(
    value &&
    typeof value.commit === 'string' &&
    value.counts &&
    Array.isArray(value.dangling) &&
    Array.isArray(value.duplicates) &&
    Array.isArray(value.unpinned),
  )
}

/**
 * A citation is a place someone can go to, so every row is a link rather than a label. The link
 * names the commit the check measured, so a line number still points at the line it was taken from.
 * The folder it points into left main in `97ddee9` (`docs/spec-inventory.md` is its record), so the
 * href comes from `citationHref`: that link is built only for a measured sha, and a report with no
 * commit to pin names the record rather than the folder on main, which is a 404.
 */
function CitationLink({
  path,
  line,
  id,
  commit,
}: {
  path: string
  line: number
  id: string
  commit: string
}) {
  return (
    <a
      className="flex min-w-0 flex-wrap items-baseline gap-x-2 rounded-xl px-2 py-1.5 hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
      href={citationHref(commit, path, line)}
      rel="noreferrer"
      target="_blank"
    >
      <span className="font-mono text-xs font-medium text-strong" dir="ltr">
        {id}
      </span>
      <span className="min-w-0 break-all text-xs text-tertiary" dir="ltr">
        {path}:{line}
      </span>
    </a>
  )
}

export default function SpecHonestyPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['diagnostics', 'spec-honesty'],
    queryFn: () => apiGet<SpecHonesty>('/api/diagnostics/spec-honesty'),
  })

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<ListChecks className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.spec.title')}
        subtitle={t('diagnostics.spec.subtitle')}
      />

      {isLoading && <Skeleton className="h-40 w-full" />}

      {(isError || (data !== undefined && !isSpecHonesty(data))) && (
        <Callout tone="warning">{t('diagnostics.spec.unmeasured')}</Callout>
      )}

      {isSpecHonesty(data) && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
            <Badge tone="neutral">
              {t('diagnostics.common.measured', {
                at: measuredAtText(locale, data.measuredAt),
              })}
            </Badge>
            <Badge tone="neutral">
              {t('diagnostics.common.at', { commit: data.commit.slice(0, 7) })}
            </Badge>
            <span>
              {t('diagnostics.spec.counts', {
                files: data.counts.files,
                definitions: data.counts.definitions,
                citations: data.counts.citations,
              })}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">{t('diagnostics.spec.dangling.title')}</div>
              <div className="text-2xl font-bold text-strong">{data.counts.dangling}</div>
              <div className="text-xs text-tertiary">{t('diagnostics.spec.dangling.hint')}</div>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">{t('diagnostics.spec.duplicates.title')}</div>
              <div className="text-2xl font-bold text-strong">{data.counts.duplicates}</div>
              <div className="text-xs text-tertiary">{t('diagnostics.spec.duplicates.hint')}</div>
            </div>
            <div className="rounded-2xl border border-dashed border-neutral-300 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">{t('diagnostics.spec.unpinned.title')}</div>
              <div className="text-2xl font-bold text-strong">
                {data.counts.files - data.counts.pinned}
              </div>
              <div className="text-xs text-tertiary">{t('diagnostics.spec.unpinned.hint')}</div>
            </div>
          </div>

          {!data.listsAvailable && (
            <Callout tone="neutral">{t('diagnostics.spec.listsFromCheck')}</Callout>
          )}

          {data.listsAvailable && (
            <>
              <section className="flex flex-col gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
                  <FileWarning className="h-4 w-4 text-status-warning-text" aria-hidden />
                  {t('diagnostics.spec.dangling.title')}
                </h2>
                {data.dangling.length === 0 ? (
                  <EmptyState
                    icon={<FileWarning className="h-5 w-5" />}
                    title={t('diagnostics.spec.dangling.emptyTitle')}
                  >
                    {t('diagnostics.spec.dangling.emptyBody')}
                  </EmptyState>
                ) : (
                  <ul className="max-h-80 overflow-auto rounded-2xl border border-neutral-200 p-1 dark:border-(--hub-border)">
                    {data.dangling.slice(0, 200).map((row) => (
                      <li key={`${row.path}:${row.line}:${row.id}`}>
                        <CitationLink
                          path={row.path}
                          line={row.line}
                          id={row.id}
                          commit={data.commit}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                {data.dangling.length > 200 && (
                  <p className="text-xs text-tertiary">
                    {t('diagnostics.common.showingFirst', {
                      shown: 200,
                      total: data.dangling.length,
                    })}
                  </p>
                )}
              </section>

              <section className="flex flex-col gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
                  <ShieldQuestion className="h-4 w-4 text-tertiary" aria-hidden />
                  {t('diagnostics.spec.duplicates.title')}
                </h2>
                {data.duplicates.length === 0 ? (
                  <EmptyState
                    icon={<ShieldQuestion className="h-5 w-5" />}
                    title={t('diagnostics.spec.duplicates.emptyTitle')}
                  >
                    {t('diagnostics.spec.duplicates.emptyBody')}
                  </EmptyState>
                ) : (
                  <ul className="max-h-80 overflow-auto rounded-2xl border border-neutral-200 p-1 dark:border-(--hub-border)">
                    {data.duplicates.slice(0, 200).map((row) => (
                      <li key={`${row.path}:${row.line}:${row.id}`}>
                        <CitationLink
                          path={row.path}
                          line={row.line}
                          id={row.id}
                          commit={data.commit}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                {data.duplicates.length > 200 && (
                  <p className="text-xs text-tertiary">
                    {t('diagnostics.common.showingFirst', {
                      shown: 200,
                      total: data.duplicates.length,
                    })}
                  </p>
                )}
              </section>

              <section className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold text-strong">
                  {t('diagnostics.spec.unpinned.section')}
                </h2>
                {data.unpinned.length === 0 ? (
                  <EmptyState
                    icon={<ListChecks className="h-5 w-5" />}
                    title={t('diagnostics.spec.unpinned.emptyTitle')}
                  >
                    {t('diagnostics.spec.unpinned.emptyBody')}
                  </EmptyState>
                ) : (
                  <ul className="max-h-64 overflow-auto rounded-2xl border border-neutral-200 p-1 text-xs dark:border-(--hub-border)">
                    {data.unpinned.slice(0, 200).map((row) => (
                      <li
                        key={row.path}
                        className="break-all px-2 py-1 font-mono text-tertiary"
                        dir="ltr"
                      >
                        {row.path}
                      </li>
                    ))}
                  </ul>
                )}
                {data.unpinned.length > 200 && (
                  <p className="text-xs text-tertiary">
                    {t('diagnostics.common.showingFirst', {
                      shown: 200,
                      total: data.unpinned.length,
                    })}
                  </p>
                )}
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}
