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
 * A citation row is text, not a link. It used to open the file at the commit the check measured, and
 * that worked while the spec folder was in the tree; the folder left main in `97ddee9`, so a report
 * measured after it points into a tree that does not have it and every click was a 404. A link that
 * cannot open is worse than a label: it invites a click and answers with nothing.
 *
 * The row still says everything a reader needs to find the line by hand - the id the report gave it,
 * the path and the line - and the measured commit stays on the page header, once, so a line number
 * still says which tree it was taken from. The ref helper in `lib` stays in the tree: its exports
 * have no reader on this page now, and removing them is a separate call.
 */
function CitationRow({ path, line, id }: { path: string; line: number; id: string }) {
  return (
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 rounded-xl px-2 py-1.5">
      <span className="font-mono text-xs font-medium text-strong" dir="ltr">
        {id}
      </span>
      <span className="min-w-0 break-all text-xs text-tertiary" dir="ltr">
        {path}:{line}
      </span>
    </div>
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
                        <CitationRow path={row.path} line={row.line} id={row.id} />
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
                        <CitationRow path={row.path} line={row.line} id={row.id} />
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
