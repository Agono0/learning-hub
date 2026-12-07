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
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
// Registers this card's lane in the route's own module graph. The lines below arrive from core
// with a sentence attached, and `lineText` prints that sentence when the translator does not have
// the key, which is what the served HTML did while nothing imported this subset (#5084).
import '../../ui/lane-catalogs/subsets/src-components--t1-schedule-sitting'

/** One sentence core chose: its words, its key, and the numbers it names. */
interface SchedLine {
  text: string
  key: string
  params?: Record<string, string | number>
}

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
    whyKey?: string
    whyParams?: Record<string, string | number>
  }
  report: {
    headline: string
    advice: string[]
    caveats: string[]
    headlineLine: SchedLine
    adviceLines: SchedLine[]
    caveatLines: SchedLine[]
  }
  dueCount: number
  knee: { verdict: string; at: number | null; drop: number | null }
  usableSessions: number
  reviews: number
  windowDays: number
}

/**
 * The sentence for a line core chose, in the reader's language (#4012).
 *
 * `has` first: a host or a lane that does not carry these keys must print the sentence core wrote
 * rather than a raw key, and MCP, the CLI and the headless server carry no catalog at all. The
 * cases stay literal so the keys-used check can see them.
 */
function lineText(
  line: SchedLine,
  t: (key: string, params?: Record<string, string | number>) => string,
  has: (key: string) => boolean,
): string {
  if (!has(line.key)) return line.text
  switch (line.key) {
    case 'sched.fatigue.caveat.pattern':
      return t('sched.fatigue.caveat.pattern')
    case 'sched.fatigue.caveat.corrected':
      return t('sched.fatigue.caveat.corrected')
    case 'sched.fatigue.caveat.heldout':
      return t('sched.fatigue.caveat.heldout')
    case 'sched.fatigue.caveat.truncated':
      return t('sched.fatigue.caveat.truncated')
    case 'sched.fatigue.caveat.skipped':
      return t('sched.fatigue.caveat.skipped', line.params)
    case 'sched.fatigue.headline.tooFew':
      return t('sched.fatigue.headline.tooFew', line.params)
    case 'sched.fatigue.headline.fatigue':
      return t('sched.fatigue.headline.fatigue', line.params)
    case 'sched.fatigue.headline.steady':
      return t('sched.fatigue.headline.steady')
    case 'sched.fatigue.headline.chance':
      return t('sched.fatigue.headline.chance', line.params)
    case 'sched.fatigue.advice.minutes':
      return t('sched.fatigue.advice.minutes', line.params)
    case 'sched.fatigue.advice.warmup':
      return t('sched.fatigue.advice.warmup')
    case 'sched.fatigue.why.fatigue':
      return t('sched.fatigue.why.fatigue', line.params)
    case 'sched.fatigue.why.steady':
      return t('sched.fatigue.why.steady')
    case 'sched.fatigue.why.insufficient':
      return t('sched.fatigue.why.insufficient')
    case 'sched.fatigue.why.unclear':
      return t('sched.fatigue.why.unclear')
    default:
      return line.text
  }
}

export function NextSessionCard() {
  const { data, isPending, isError, error, refetch } = useQuery<NextSessionBody>({
    queryKey: ['schedule', 'next-session'],
    queryFn: () => apiGet<NextSessionBody>('/api/schedule/next-session'),
  })
  const tr = useAppTranslator()

  // An unshaped 200 is an error, not an empty day: the card cannot say what the next sitting is,
  // which is exactly what the callout below is for. It is a read that did not land, so it takes the
  // load wording rather than the save wording.
  const unshaped = !isPending && data !== undefined && !(data.next && data.report)
  const failed = isError || unshaped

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

      {failed &&
        (unshaped ? (
          // A 200 with no next session is not a failed read: the answer arrived and could not be
          // read, and asking again will probably give the same answer. The sentence says that, and
          // the offer is to look again rather than to retry a load that already succeeded.
          <Callout tone="danger" className="mt-2">
            The next-session answer came back and could not be read, so this card cannot say what
            your next sitting is. Nothing on your side needs changing; looking again will ask the
            same question.{' '}
            <button type="button" className="underline" onClick={() => void refetch()}>
              Look again
            </button>
          </Callout>
        ) : (
          <LoadFailure
            error={error}
            what="the next session"
            onRetry={() => void refetch()}
          />
        ))}

      {data?.next && data?.report && (
        <>
          <p className="mt-1 text-sm text-strong">{data.next.headline}</p>
          <p className="mt-1 text-xs text-secondary">
            {data.next.whyKey
              ? lineText(
                  { text: data.next.why, key: data.next.whyKey, params: data.next.whyParams },
                  tr.t,
                  tr.has,
                )
              : data.next.why}
          </p>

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
              <li>{lineText(data.report.headlineLine, tr.t, tr.has)}</li>
              {data.report.adviceLines.map((line) => (
                <li key={line.key}>{lineText(line, tr.t, tr.has)}</li>
              ))}
              {data.report.caveatLines.map((line) => (
                <li key={line.key} className="text-tertiary">
                  {lineText(line, tr.t, tr.has)}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  )
}
