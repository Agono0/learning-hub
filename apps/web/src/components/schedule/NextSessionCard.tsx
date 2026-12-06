'use client'

/**
 * The next sitting, on `/schedule` (T1: "the next session the scheduler picked, fatigue knee
 * included").
 *
 * The timeline below says what is due on each day; this says what to do in the next 20 minutes.
 * The numbers come from `/api/schedule/next-session`, which runs the learner's own review history
 * through the session-fatigue audit — so the length is measured from their reviews, not assumed.
 *
 * Three states matter and all three are shown rather than hidden:
 *   - evidence: the sitting, its length and the knee, with the caveats one disclosure away;
 *   - not enough history yet: the queue whole, and the headline says why no limit is offered;
 *   - the request failed: the error, with a retry, instead of a blank card that reads as "nothing due".
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Timer } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { Callout, Skeleton } from '@/ui'
import { writeFailureText } from '@/lib/write-failure'

interface NextSessionBody {
  next: {
    cards: number[]
    furtherSessions: number
    perSession: number | null
    minutes: number | null
    breakMinutes: number
    kneeAt: number | null
    headline: string
    why: string
  }
  report: { headline: string; advice: string[]; caveats: string[] }
  dueCount: number
  knee: { verdict: string; at: number | null; drop: number | null }
  usableSessions: number
  reviews: number
  windowDays: number
}

export function NextSessionCard() {
  const { data, isPending, isError, error, refetch } = useQuery<NextSessionBody>({
    queryKey: ['schedule', 'next-session'],
    queryFn: () => apiGet<NextSessionBody>('/api/schedule/next-session'),
  })

  return (
    <section className="panel mb-4 rounded-xl p-3" aria-labelledby="next-session-title">
      <h2
        id="next-session-title"
        className="flex items-center gap-2 text-sm font-semibold text-strong"
      >
        <Timer className="size-4" aria-hidden />
        Next session
      </h2>

      {isPending && <Skeleton className="mt-2 h-10 w-full" />}

      {isError && (
        <Callout tone="danger" className="mt-2">
          Could not work out the next session:{' '}
          <bdi dir="auto">{writeFailureText(error, 'failure.what.change')}</bdi>.{' '}
          <button type="button" className="underline" onClick={() => void refetch()}>
            Try again
          </button>
        </Callout>
      )}

      {data && (
        <>
          <p className="mt-1 text-sm text-strong">{data.next.headline}</p>
          <p className="mt-1 text-xs text-secondary">{data.next.why}</p>

          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-tertiary">
            <div className="flex gap-1">
              <dt>Due now</dt>
              <dd className="text-strong">{data.dueCount}</dd>
            </div>
            {data.next.perSession !== null && (
              <div className="flex gap-1">
                <dt>Per sitting</dt>
                <dd className="text-strong">{data.next.perSession}</dd>
              </div>
            )}
            {data.next.minutes !== null && (
              <div className="flex gap-1">
                <dt>About</dt>
                <dd className="text-strong">{data.next.minutes} min</dd>
              </div>
            )}
            <div className="flex gap-1">
              <dt>Break</dt>
              <dd className="text-strong">{data.next.breakMinutes} min</dd>
            </div>
            {data.next.kneeAt !== null && (
              <div className="flex gap-1">
                <dt>Knee</dt>
                <dd className="text-strong">after {data.next.kneeAt} reviews</dd>
              </div>
            )}
            {data.next.furtherSessions > 0 && (
              <div className="flex gap-1">
                <dt>Then</dt>
                <dd className="text-strong">
                  {data.next.furtherSessions} more sitting
                  {data.next.furtherSessions === 1 ? '' : 's'}
                </dd>
              </div>
            )}
          </dl>

          <details className="mt-2 text-xs text-secondary">
            <summary className="cursor-pointer">
              Where this comes from ({data.usableSessions} usable sessions, {data.reviews} reviews,{' '}
              {data.windowDays} days)
            </summary>
            <ul className="mt-1 list-disc space-y-1 ps-4">
              <li>{data.report.headline}</li>
              {data.report.advice.map((line) => (
                <li key={line}>{line}</li>
              ))}
              {data.report.caveats.map((line) => (
                <li key={line} className="text-tertiary">
                  {line}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  )
}
