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
import { AlertTriangle, FileWarning, ListChecks, ShieldQuestion } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { Badge, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'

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
  dangling: Array<{ id: string; path: string; line: number }>
  duplicates: Array<{ id: string; path: string; line: number }>
  unpinned: Array<{ path: string }>
}

const GITHUB = 'https://github.com/Agono0/learning-hub/blob'

/** A citation is a place someone can go to, so every row is a link rather than a label. */
function CitationLink({ path, line, id }: { path: string; line: number; id: string }) {
  return (
    <a
      className="flex min-w-0 flex-wrap items-baseline gap-x-2 rounded-xl px-2 py-1.5 hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
      href={`${GITHUB}/docs/product-spec/${path}#L${line}`}
      rel="noreferrer"
      target="_blank"
    >
      <span className="font-mono text-xs font-medium text-strong">{id}</span>
      <span className="min-w-0 break-all text-xs text-tertiary">
        {path}:{line}
      </span>
    </a>
  )
}

export default function SpecHonestyPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['diagnostics', 'spec-honesty'],
    queryFn: () => apiGet<SpecHonesty>('/api/diagnostics/spec-honesty'),
  })

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<ListChecks className="h-6 w-6 text-ac-text" aria-hidden />}
        title="Spec honesty"
        subtitle="What the specification cites, what it defines, and where the two disagree."
      />

      {isLoading && <Skeleton className="h-40 w-full" />}

      {isError && (
        <Callout tone="warning" icon={<AlertTriangle className="h-4 w-4" />}>
          The check has not written its result yet. Run it with UPDATE_SPEC_HONESTY=1 and reload.
        </Callout>
      )}

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
            <Badge tone="neutral">
              measured {new Date(data.measuredAt).toISOString().slice(0, 16).replace('T', ' ')} UTC
            </Badge>
            <Badge tone="neutral">at {data.commit.slice(0, 7)}</Badge>
            <span>
              {data.counts.files} files, {data.counts.definitions} ids defined,{' '}
              {data.counts.citations} citations
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">Dangling citations</div>
              <div className="text-2xl font-bold text-strong">{data.counts.dangling}</div>
              <div className="text-xs text-tertiary">
                cited, never defined. Growth fails the check.
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">Ids defined twice</div>
              <div className="text-2xl font-bold text-strong">{data.counts.duplicates}</div>
              <div className="text-xs text-tertiary">
                a duplicate fails even when the texts agree.
              </div>
            </div>
            <div className="rounded-2xl border border-dashed border-neutral-300 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">Headers without a pin</div>
              <div className="text-2xl font-bold text-strong">
                {data.counts.files - data.counts.pinned}
              </div>
              <div className="text-xs text-tertiary">
                a wording check, not an integrity one: a pin written differently counts here.
              </div>
            </div>
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
              <FileWarning className="h-4 w-4 text-status-warning-text" aria-hidden />
              Dangling citations
            </h2>
            {data.dangling.length === 0 ? (
              <EmptyState icon={<FileWarning className="h-5 w-5" />} title="No dangling citations">
                Every id this tree cites is defined in it. Nothing to fix here.
              </EmptyState>
            ) : (
              <ul className="max-h-80 overflow-auto rounded-2xl border border-neutral-200 p-1 dark:border-(--hub-border)">
                {data.dangling.slice(0, 200).map((row) => (
                  <li key={`${row.path}:${row.line}:${row.id}`}>
                    <CitationLink path={row.path} line={row.line} id={row.id} />
                  </li>
                ))}
              </ul>
            )}
            {data.dangling.length > 200 && (
              <p className="text-xs text-tertiary">
                Showing the first 200 of {data.dangling.length}.
              </p>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
              <ShieldQuestion className="h-4 w-4 text-tertiary" aria-hidden />
              Ids defined twice
            </h2>
            {data.duplicates.length === 0 ? (
              <EmptyState
                icon={<ShieldQuestion className="h-5 w-5" />}
                title="No id is defined twice"
              >
                Every id in this tree has exactly one definition.
              </EmptyState>
            ) : (
              <ul className="rounded-2xl border border-neutral-200 p-1 dark:border-(--hub-border)">
                {data.duplicates.map((row) => (
                  <li key={`${row.path}:${row.line}:${row.id}`}>
                    <CitationLink path={row.path} line={row.line} id={row.id} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-strong">
              Headers without a pin in the stated wording
            </h2>
            {data.unpinned.length === 0 ? (
              <EmptyState
                icon={<ListChecks className="h-5 w-5" />}
                title="Every header carries its pin"
              >
                Each file states the commit its claims were checked against.
              </EmptyState>
            ) : (
              <ul className="max-h-64 overflow-auto rounded-2xl border border-neutral-200 p-1 text-xs dark:border-(--hub-border)">
                {data.unpinned.slice(0, 200).map((row) => (
                  <li key={row.path} className="break-all px-2 py-1 font-mono text-tertiary">
                    {row.path}
                  </li>
                ))}
              </ul>
            )}
            {data.unpinned.length > 200 && (
              <p className="text-xs text-tertiary">
                Showing the first 200 of {data.unpinned.length}.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
